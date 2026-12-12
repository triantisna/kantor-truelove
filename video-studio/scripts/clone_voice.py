#!/usr/bin/env python3
"""Generator suara narasi native Bahasa Indonesia berbasis modul Python `edge_tts`.

Menggunakan `asyncio` + `edge_tts.Communicate` (`id-ID-ArdiNeural` & `id-ID-GadisNeural`)
tanpa beban RAM GPU / MLX, lalu mengonversi & menggabungkan 4 segmen audio dengan jeda
hening 0.35 detik memakai biner FFmpeg bawaan Remotion ke `vn-active.wav` (24kHz mono PCM).

Aturan ketat output:
- SELURUH log/progres/warning dicetak ke `sys.stderr`.
- `sys.stdout` HANYA mencetak tepat 1 baris JSON valid di akhir eksekusi.
"""

from __future__ import annotations

import argparse
import asyncio
import contextlib
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SAMPLE_RATE = 24_000
DEFAULT_PAUSE_SEC = 0.35
SEGMENT_ORDER: Tuple[str, ...] = ("hook", "demo", "highlights", "cta")

VOICE_PROFILES: Dict[str, Dict[str, str]] = {
    "pria-intim": {
        "voice": "id-ID-ArdiNeural",
        "rate": "-6%",
        "pitch": "-2Hz",
        "label": "Pria Hangat & Intim (Ardi)",
    },
    "pria-antusias": {
        "voice": "id-ID-ArdiNeural",
        "rate": "+6%",
        "pitch": "+2Hz",
        "label": "Pria Antusias & Ceria (Ardi)",
    },
    "wanita-intim": {
        "voice": "id-ID-GadisNeural",
        "rate": "-5%",
        "pitch": "-2Hz",
        "label": "Wanita Lembut & Intim (Gadis)",
    },
    "wanita-antusias": {
        "voice": "id-ID-GadisNeural",
        "rate": "+6%",
        "pitch": "+2Hz",
        "label": "Wanita Antusias & Ceria (Gadis)",
    },
}

LEGACY_PROFILE_ALIASES: Dict[str, str] = {
    "intim": "pria-intim",
    "antusias": "pria-antusias",
}

# Peta Normalisasi Pelafalan Indonesia (hanya diterapkan ke input TTS, bukan teks subtitle)
PRONUNCIATION_MAP: List[Tuple[str, str]] = [
    (r"\btruelove\.id\b", "Trulaf ai di"),
    (r"\btruelove\b", "Trulaf"),
    (r"\banniversary\b", "aniverseri"),
    (r"\btemplate(?:s)?\b", "templet"),
    (r"\blink(?:-nya|nya)\b", "lingnya"),
    (r"\blink\b", "ling"),
    (r"\bplaylist\b", "pleilis"),
    (r"\bshowcase\b", "syokes"),
    (r"\bcta\b", "si ti ei"),
    (r"\bbirthday\b", "berthdei"),
    (r"\bwebsite\b", "websait"),
    (r"\bsurprise\b", "serprais"),
    (r"\bcheckout\b", "cek aut"),
    (r"\bdashboard\b", "desbord"),
    (r"\bcustom\b", "kastem"),
    (r"\bpremium\b", "premiem"),
    (r"\brsvp\b", "ar es vi pi"),
    (r"\bqr\b", "kiu ar"),
    (r"\bbio\b", "baio"),
    (r"\bhp\b", "ha pe"),
    (r"\bwa\b", "we a"),
    (r"\bvn\b", "vi en"),
]

NON_SPOKEN_RE = re.compile(
    r"[\U00010000-\U0010FFFF\u2600-\u27BF\uFE0F\u200D\*_`~#<>|\[\]{}]+"
)


def log_err(msg: str) -> None:
    print(f"[edge_tts] {msg}", file=sys.stderr, flush=True)


def normalize_indonesian_pronunciation(text: str) -> str:
    """Normalisasi istilah Inggris/brand ke pelafalan natural Bahasa Indonesia untuk TTS."""
    cleaned = str(text or "").strip()
    if not cleaned:
        return ""
    cleaned = NON_SPOKEN_RE.sub(" ", cleaned)
    cleaned = re.sub(
        r"\bRp\.?\s*(\d{1,3})\.000\b",
        lambda m: f"{m.group(1)} ribu rupiah",
        cleaned,
        flags=re.IGNORECASE,
    )
    for pattern, replacement in PRONUNCIATION_MAP:
        cleaned = re.sub(pattern, replacement, cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+([.,!?;:])", r"\1", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if cleaned and cleaned[-1] not in ".!?":
        cleaned += "."
    return cleaned


def resolve_voice_profile(raw_profile: str) -> Tuple[str, Dict[str, str]]:
    key = str(raw_profile or "").strip().lower()
    key = LEGACY_PROFILE_ALIASES.get(key, key)
    if key not in VOICE_PROFILES:
        key = "pria-antusias"
    return key, VOICE_PROFILES[key]


def resolve_ffmpeg_cmd(studio_root: Path, preferred_path: Optional[str] = None) -> List[str]:
    # 1. Prioritas utama: ffmpegPath yang dikirim dari local-api.mjs via --input-json
    if preferred_path and str(preferred_path).strip():
        cand = Path(str(preferred_path).strip()).expanduser()
        if cand.is_file():
            return [str(cand.resolve())]

    # 2. Cari otomatis relatif terhadap direktori skrip: ../node_modules/@remotion/compositor-*/ffmpeg
    script_studio_root = Path(__file__).resolve().parent.parent
    for base in (script_studio_root, studio_root):
        arm64_bin = base / "node_modules" / "@remotion" / "compositor-darwin-arm64" / "ffmpeg"
        if arm64_bin.is_file():
            return [str(arm64_bin.resolve())]
        remotion_bins = sorted(
            glob.glob(str(base / "node_modules" / "@remotion" / "compositor-*" / "ffmpeg"))
        )
        for candidate in remotion_bins:
            cand_path = Path(candidate)
            if cand_path.is_file():
                return [str(cand_path.resolve())]

    # 3. Fallback ke ffmpeg sistem di PATH atau npx remotion ffmpeg
    sys_ffmpeg = shutil.which("ffmpeg")
    if sys_ffmpeg:
        return [sys_ffmpeg]
    return ["npx", "remotion", "ffmpeg"]


def run_ffmpeg(ffmpeg_cmd: List[str], args: List[str], studio_root: Path) -> None:
    """Jalankan FFmpeg Remotion dengan cwd & DYLD_LIBRARY_PATH ke folder compositor agar libavdevice.dylib selalu ditemukan."""
    env = os.environ.copy()
    run_cwd = studio_root
    first_bin = Path(ffmpeg_cmd[0])
    if len(ffmpeg_cmd) == 1 and first_bin.is_file():
        bin_dir = str(first_bin.resolve().parent)
        run_cwd = first_bin.resolve().parent
        prev_dyld = env.get("DYLD_LIBRARY_PATH", "")
        env["DYLD_LIBRARY_PATH"] = f"{bin_dir}:{prev_dyld}" if prev_dyld else bin_dir
        prev_ld = env.get("LD_LIBRARY_PATH", "")
        env["LD_LIBRARY_PATH"] = f"{bin_dir}:{prev_ld}" if prev_ld else bin_dir

    proc = subprocess.run(
        ffmpeg_cmd + args,
        cwd=str(run_cwd),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if proc.returncode != 0:
        err_tail = (proc.stderr or proc.stdout or "").strip()[-500:]
        raise RuntimeError(f"FFmpeg gagal (exit {proc.returncode}): {ffmpeg_cmd[0]} -> {err_tail}")


def write_silence_wav(wav_path: Path, duration_sec: float, sample_rate: int = SAMPLE_RATE) -> None:
    num_frames = max(1, int(round(duration_sec * sample_rate)))
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)  # 16-bit PCM
        wf.setframerate(sample_rate)
        wf.writeframes(b"\x00\x00" * num_frames)


def read_wav_duration_sec(wav_path: Path) -> float:
    with wave.open(str(wav_path), "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate() or SAMPLE_RATE
        return round(float(frames) / float(rate), 3)


async def generate_mp3_with_edge_tts(
    text: str, voice: str, rate: str, pitch: str, mp3_path: Path
) -> None:
    import edge_tts

    communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    await communicate.save(str(mp3_path.resolve()))


async def synthesize_segments_async(
    payload: Dict[str, Any], studio_root: Path
) -> Dict[str, Any]:
    segments_in = payload.get("segments") or {}
    profile_key, profile_cfg = resolve_voice_profile(
        str(payload.get("voiceProfile") or "pria-antusias")
    )
    output_dir = Path(
        str(payload.get("outputDir") or (studio_root / "public/assets/voice-tmp"))
    ).expanduser().resolve()
    final_output_path = Path(
        str(payload.get("finalOutputPath") or (studio_root / "public/assets/vn-active.wav"))
    ).expanduser().resolve()

    pause_sec = float(payload.get("pauseSec", DEFAULT_PAUSE_SEC))
    pause_sec = max(0.0, min(1.5, pause_sec))

    ffmpeg_cmd = resolve_ffmpeg_cmd(studio_root, preferred_path=payload.get("ffmpegPath"))

    output_dir.mkdir(parents=True, exist_ok=True)
    final_output_path.parent.mkdir(parents=True, exist_ok=True)

    segment_wav_paths: List[Path] = []
    segment_durations: Dict[str, float] = {}
    normalized_texts: Dict[str, str] = {}

    log_err(
        f"Memakai profil '{profile_key}' -> {profile_cfg['voice']} "
        f"(rate={profile_cfg['rate']}, pitch={profile_cfg['pitch']}, ffmpeg={ffmpeg_cmd[0]})"
    )

    for seg_key in SEGMENT_ORDER:
        raw_text = str(segments_in.get(seg_key) or "").strip()
        spoken_text = normalize_indonesian_pronunciation(raw_text)
        normalized_texts[seg_key] = spoken_text
        seg_wav = output_dir / f"seg_{seg_key}.wav"

        if not spoken_text:
            log_err(f"Segmen '{seg_key}' kosong; menyisipkan hening 0.50s.")
            write_silence_wav(seg_wav, 0.5)
        else:
            raw_mp3 = output_dir / f"seg_{seg_key}.mp3"
            log_err(f"Generating '{seg_key}': {spoken_text}")
            await generate_mp3_with_edge_tts(
                text=spoken_text,
                voice=profile_cfg["voice"],
                rate=profile_cfg["rate"],
                pitch=profile_cfg["pitch"],
                mp3_path=raw_mp3,
            )

            if not raw_mp3.is_file() or raw_mp3.stat().st_size == 0:
                raise RuntimeError(f"edge_tts tidak menghasilkan audio untuk segmen '{seg_key}'.")

            # Konversi ke 24000Hz mono 16-bit PCM WAV dengan FFmpeg bawaan Remotion
            run_ffmpeg(
                ffmpeg_cmd,
                [
                    "-y",
                    "-i",
                    str(raw_mp3.resolve()),
                    "-ar",
                    str(SAMPLE_RATE),
                    "-ac",
                    "1",
                    "-c:a",
                    "pcm_s16le",
                    str(seg_wav.resolve()),
                ],
                studio_root=studio_root,
            )

        dur_sec = read_wav_duration_sec(seg_wav)
        segment_durations[seg_key] = dur_sec
        segment_wav_paths.append(seg_wav)
        log_err(f"Selesai seg_{seg_key}.wav ({dur_sec:.2f}s)")

    # Gabungkan 4 segmen berurutan dengan jeda hening 0.35 detik via FFmpeg ke vn-active.wav
    silence_wav = output_dir / "silence_pause.wav"
    if pause_sec > 0.0:
        write_silence_wav(silence_wav, pause_sec)

    concat_inputs: List[str] = []
    stream_count = 0
    for idx, wav_p in enumerate(segment_wav_paths):
        if idx > 0 and pause_sec > 0.0:
            concat_inputs.extend(["-i", str(silence_wav.resolve())])
            stream_count += 1
        concat_inputs.extend(["-i", str(wav_p.resolve())])
        stream_count += 1

    filter_in = "".join(f"[{i}:a]" for i in range(stream_count))
    merge_args = (
        ["-y"]
        + concat_inputs
        + [
            "-filter_complex",
            f"{filter_in}concat=n={stream_count}:v=0:a=1[out]",
            "-map",
            "[out]",
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(final_output_path.resolve()),
        ]
    )
    run_ffmpeg(ffmpeg_cmd, merge_args, studio_root=studio_root)

    total_dur = read_wav_duration_sec(final_output_path)

    public_dir = (studio_root / "public").resolve()
    try:
        rel_out = final_output_path.relative_to(public_dir).as_posix()
    except ValueError:
        rel_out = "assets/vn-active.wav"

    return {
        "ok": True,
        "engine": "edge-tts",
        "voiceProfile": profile_key,
        "voiceName": profile_cfg["voice"],
        "outputFile": rel_out,
        "pauseSec": pause_sec,
        "totalDurationSec": total_dur,
        "segmentDurations": segment_durations,
        "normalizedTexts": normalized_texts,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Generator suara narasi Bahasa Indonesia berbasis modul edge_tts untuk TRUELOVE Studio Video"
    )
    parser.add_argument(
        "--input-json",
        type=str,
        required=True,
        help="Path JSON input berisi segments, voiceProfile, outputDir, dan ffmpegPath",
    )
    parser.add_argument(
        "--dry-run-normalize",
        action="store_true",
        help="Hanya uji normalisasi pelafalan Indonesia tanpa memanggil edge_tts.",
    )
    args = parser.parse_args()

    input_path = Path(args.input_json).expanduser().resolve()
    if not input_path.is_file():
        raise FileNotFoundError(f"File input JSON tidak ditemukan: {input_path}")

    with input_path.open("r", encoding="utf-8") as f:
        payload = json.load(f)

    if args.dry_run_normalize:
        segs = payload.get("segments") or {}
        profile_key, profile_cfg = resolve_voice_profile(
            str(payload.get("voiceProfile") or "pria-antusias")
        )
        out = {
            "ok": True,
            "dryRun": True,
            "voiceProfile": profile_key,
            "voiceName": profile_cfg["voice"],
            "rate": profile_cfg["rate"],
            "pitch": profile_cfg["pitch"],
            "normalizedTexts": {
                k: normalize_indonesian_pronunciation(str(segs.get(k) or ""))
                for k in SEGMENT_ORDER
            },
        }
        print(json.dumps(out, ensure_ascii=False), flush=True)
        return 0

    studio_root = Path(__file__).resolve().parent.parent
    # Arahkan segala stdout tak terduga dari library ke stderr agar stdout 100% hanya 1 baris JSON
    with contextlib.redirect_stdout(sys.stderr):
        result = asyncio.run(synthesize_segments_async(payload, studio_root=studio_root))
    print(json.dumps(result, ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        log_err(f"ERROR: {exc}")
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False), flush=True)
        sys.exit(1)
