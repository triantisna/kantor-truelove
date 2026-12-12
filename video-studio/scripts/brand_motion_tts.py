#!/usr/bin/env python3
"""Generator Voiceover AI per-segmen (.mp3) + WordBoundary Timing (.json) berbasis `edge_tts`.

Menghasilkan file MP3 per babak (mis. `pov-wa-act1.mp3` s.d. `pov-wa-act4.mp3`) serta file
pendamping timing per-kata (`pov-wa-act1.json` s.d. `pov-wa-act4.json`) ke
`video-studio/public/audio/vo/` memakai suara native Bahasa Indonesia (`id-ID-GadisNeural`
atau `id-ID-ArdiNeural`) serta peta pelafalan Indonesia dari `clone_voice.py`.

Aturan ketat output:
- SELURUH log/progres/warning dicetak ke `sys.stderr`.
- `sys.stdout` HANYA mencetak tepat 1 baris JSON valid di akhir eksekusi.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from clone_voice import (  # noqa: E402
    log_err,
    normalize_indonesian_pronunciation,
    resolve_ffmpeg_cmd,
    run_ffmpeg,
)

ALLOWED_VOICES = {
    "id-ID-GadisNeural",
    "id-ID-ArdiNeural",
}
SAFE_KEY_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,31}$", re.IGNORECASE)
SAFE_RATE_RE = re.compile(r"^[+-]\d{1,2}%$")
SAFE_PITCH_RE = re.compile(r"^[+-]\d{1,2}Hz$")
DURATION_RE = re.compile(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)")
SILENCE_START_RE = re.compile(r"silence_start:\s*(\d+(?:\.\d+)?)")
SILENCE_END_RE = re.compile(r"silence_end:\s*(\d+(?:\.\d+)?)")
NON_DISPLAY_RE = re.compile(r"[\*`~#<>|\[\]{}]+")


def sanitize_voice(raw: Any) -> str:
    candidate = str(raw or "").strip()
    return candidate if candidate in ALLOWED_VOICES else "id-ID-GadisNeural"


def sanitize_rate(raw: Any) -> str:
    candidate = str(raw or "").strip()
    if not candidate:
        return "-7%"
    if candidate == "0%":
        return "+0%"
    if SAFE_RATE_RE.match(candidate):
        val = int(candidate[:-1])
        val = max(-40, min(40, val))
        return f"{val:+d}%"
    return "-7%"


def sanitize_pitch(raw: Any) -> str:
    candidate = str(raw or "").strip()
    if not candidate:
        return "-4Hz"
    if candidate.lower() == "0hz":
        return "+0Hz"
    m = re.match(r"^([+-]?\d{1,2})\s*hz$", candidate, re.IGNORECASE)
    if m:
        val = int(m.group(1))
        val = max(-30, min(30, val))
        return f"{val:+d}Hz"
    if SAFE_PITCH_RE.match(candidate):
        val = int(candidate[:-2])
        val = max(-30, min(30, val))
        return f"{val:+d}Hz"
    return "-4Hz"


def sanitize_slug(raw: Any, fallback: str) -> str:
    cleaned = re.sub(r"[^a-z0-9_-]+", "-", str(raw or "").strip().lower()).strip("-_")
    return cleaned[:32] if cleaned else fallback


def probe_mp3_duration_sec(
    ffmpeg_cmd: List[str], mp3_path: Path, studio_root: Path
) -> Optional[float]:
    """Ekstrak durasi MP3 (detik) menggunakan `ffmpeg -i <file>` tanpa butuh ffprobe terpisah."""
    try:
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
            ffmpeg_cmd + ["-hide_banner", "-i", str(mp3_path.resolve())],
            cwd=str(run_cwd),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=15,
        )
        m = DURATION_RE.search(proc.stderr or "")
        if not m:
            return None
        hh, mm, ss = int(m.group(1)), int(m.group(2)), float(m.group(3))
        total = hh * 3600 + mm * 60 + ss
        return round(total, 3) if total > 0 else None
    except Exception:
        return None


def trim_edge_silence_inplace(
    ffmpeg_cmd: List[str], mp3_path: Path, studio_root: Path
) -> float:
    """Pangkas hening kosong di awal & akhir MP3 via silencedetect + lossless stream copy (-c copy).

    Mengembalikan jumlah milidetik yang dipangkas di awal (`trim_start_ms`) agar seluruh timestamp
    WordBoundary dapat dikompensasi secara eksak terhadap file MP3 final.
    """
    tmp_out = mp3_path.with_suffix(".trimmed.mp3")
    try:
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

        probe = subprocess.run(
            ffmpeg_cmd
            + [
                "-hide_banner",
                "-i",
                str(mp3_path.resolve()),
                "-af",
                "silencedetect=n=-38dB:d=0.18",
                "-f",
                "null",
                "-",
            ],
            cwd=str(run_cwd),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=15,
        )
        stderr_txt = probe.stderr or ""
        m_dur = DURATION_RE.search(stderr_txt)
        if not m_dur:
            return 0.0
        total_dur = int(m_dur.group(1)) * 3600 + int(m_dur.group(2)) * 60 + float(m_dur.group(3))
        if total_dur <= 0.6:
            return 0.0

        starts = [float(x) for x in SILENCE_START_RE.findall(stderr_txt)]
        ends = [float(x) for x in SILENCE_END_RE.findall(stderr_txt)]

        trim_start = 0.0
        if starts and ends and starts[0] <= 0.05 and ends[0] < total_dur - 0.4:
            trim_start = max(0.0, ends[0] - 0.04)

        trim_end = total_dur
        if starts and ends:
            last_start = starts[-1]
            last_end = ends[-1]
            if last_end >= total_dur - 0.08 and last_start > trim_start + 0.4:
                trim_end = min(total_dur, last_start + 0.08)

        if trim_start <= 0.05 and trim_end >= total_dur - 0.12:
            return 0.0

        run_ffmpeg(
            ffmpeg_cmd,
            [
                "-y",
                "-ss",
                f"{trim_start:.3f}",
                "-to",
                f"{trim_end:.3f}",
                "-i",
                str(mp3_path.resolve()),
                "-c",
                "copy",
                str(tmp_out.resolve()),
            ],
            studio_root=studio_root,
        )
        if tmp_out.is_file() and tmp_out.stat().st_size > 256:
            tmp_out.replace(mp3_path)
            return round(trim_start * 1000.0, 2)
        return 0.0
    except Exception as exc:
        log_err(f"Trim hening awal/akhir dilewati untuk {mp3_path.name}: {exc}")
        return 0.0
    finally:
        if tmp_out.exists():
            try:
                tmp_out.unlink()
            except OSError:
                pass


def tokenize_display_words(raw_text: str) -> List[str]:
    """Pecah teks asli menjadi token tampilan bersih (mempertahankan TRUELOVE, link-nya, foto-foto, tanda baca)."""
    cleaned = NON_DISPLAY_RE.sub(" ", str(raw_text or ""))
    # Sisipkan spasi sekitar em-dash agar "biasa—tapi" tidak menyatu jadi 1 token panjang
    cleaned = re.sub(r"\s*—\s*", " — ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not cleaned:
        return []
    tokens = [tok for tok in cleaned.split(" ") if tok and tok not in {"—", "–", "-"}]
    return tokens


def word_pause_weight(word: str) -> float:
    """Bobot waktu baca kata berdasarkan jumlah karakter + jeda tanda baca (`,`, `.`, `...`, `!`, `?`)."""
    base = max(2.2, float(len(re.sub(r"[^a-zA-Z0-9]+", "", word))) + 1.4)
    if word.endswith("..."):
        return base + 4.2
    if word.endswith((".", "!", "?")):
        return base + 3.4
    if word.endswith((",", ";", ":", "—")):
        return base + 2.0
    return base


def distribute_words_in_span(
    words: List[str], start_ms: int, end_ms: int
) -> List[Dict[str, Any]]:
    """Bagi rentang [start_ms, end_ms] secara proporsional menurut bobot karakter + tanda baca."""
    if not words:
        return []
    span = max(len(words) * 60, end_ms - start_ms)
    weights = [word_pause_weight(w) for w in words]
    total_w = sum(weights) or 1.0

    result: List[Dict[str, Any]] = []
    cursor = float(start_ms)
    for idx, w in enumerate(words):
        dur = (weights[idx] / total_w) * span
        w_start = int(round(cursor))
        w_end = int(round(end_ms if idx == len(words) - 1 else cursor + dur))
        if w_end <= w_start:
            w_end = w_start + 50
        result.append({"text": w, "startMs": w_start, "endMs": w_end})
        cursor += dur
    return result


def build_word_timings(
    raw_text: str,
    word_events: List[Dict[str, Any]],
    sentence_events: List[Dict[str, Any]],
    trim_start_ms: float,
    duration_ms: int,
) -> Dict[str, Any]:
    """Konversi WordBoundary (atau fallback SentenceBoundary) ke `{ durationMs, words }` dengan ejaan bersih."""
    display_words = tokenize_display_words(raw_text)

    def shift_event(ev: Dict[str, Any]) -> Tuple[int, int]:
        s = max(0, int(round(ev["startMs"] - trim_start_ms)))
        e = max(s + 40, int(round(ev["endMs"] - trim_start_ms)))
        if duration_ms > 0:
            s = min(s, max(0, duration_ms - 40))
            e = min(e, duration_ms)
            if e <= s:
                e = min(duration_ms, s + 40)
        return s, e

    # Kasus 1: Event WordBoundary tersedia langsung dari edge_tts
    if word_events:
        shifted_spoken: List[Dict[str, Any]] = []
        for ev in word_events:
            s, e = shift_event(ev)
            shifted_spoken.append({"text": ev["text"], "startMs": s, "endMs": e})

        if not display_words:
            mapped = shifted_spoken
        elif len(display_words) == len(shifted_spoken):
            # 1-to-1 eksak: pertahankan timestamp edge-tts 100%, gunakan ejaan tampilan asli
            mapped = [
                {
                    "text": display_words[i],
                    "startMs": shifted_spoken[i]["startMs"],
                    "endMs": shifted_spoken[i]["endMs"],
                }
                for i in range(len(display_words))
            ]
        else:
            # Jika jumlah token sedikit berbeda (mis. "link-nya" / "foto-foto" / "truelove.id" -> 2 token spoken),
            # petakan token tampilan ke indeks spoken secara proporsional namun mengunci startMs/endMs ke boundary aktual!
            mapped = []
            n_disp = len(display_words)
            n_spok = len(shifted_spoken)
            for i in range(n_disp):
                idx_start = min(n_spok - 1, int((i * n_spok) // n_disp))
                idx_end = min(n_spok - 1, max(idx_start, int(((i + 1) * n_spok - 1) // n_disp)))
                s_ms = shifted_spoken[idx_start]["startMs"]
                e_ms = shifted_spoken[idx_end]["endMs"]
                if i > 0 and s_ms < mapped[-1]["endMs"]:
                    s_ms = mapped[-1]["endMs"]
                if e_ms <= s_ms:
                    e_ms = min(duration_ms, s_ms + 70) if duration_ms > 0 else s_ms + 70
                mapped.append({"text": display_words[i], "startMs": s_ms, "endMs": e_ms})

        final_dur = duration_ms if duration_ms > 0 else (mapped[-1]["endMs"] if mapped else 0)
        return {"durationMs": int(final_dur), "words": mapped}

    # Kasus 2: Fallback SentenceBoundary (pecah rentang [cueStartMs, cueEndMs] per kalimat secara proporsional)
    if sentence_events and display_words:
        shifted_sents = [shift_event(ev) for ev in sentence_events]
        if len(shifted_sents) == 1:
            s_ms, e_ms = shifted_sents[0]
            mapped = distribute_words_in_span(display_words, s_ms, e_ms)
        else:
            # Distribusikan kata ke tiap cue kalimat sesuai proporsi panjang teks cue
            sent_weights = [
                max(4, len(str(ev.get("text") or ""))) for ev in sentence_events
            ]
            total_sw = sum(sent_weights) or 1
            mapped = []
            cursor = 0
            for idx, (s_ms, e_ms) in enumerate(shifted_sents):
                if idx == len(shifted_sents) - 1:
                    chunk_words = display_words[cursor:]
                else:
                    count = max(1, int(round((sent_weights[idx] / total_sw) * len(display_words))))
                    remaining_sents = len(shifted_sents) - idx - 1
                    max_take = max(1, len(display_words) - cursor - remaining_sents)
                    chunk_words = display_words[cursor : cursor + min(count, max_take)]
                    cursor += len(chunk_words)
                mapped.extend(distribute_words_in_span(chunk_words, s_ms, e_ms))
        final_dur = duration_ms if duration_ms > 0 else (mapped[-1]["endMs"] if mapped else 0)
        return {"durationMs": int(final_dur), "words": mapped}

    # Kasus 3: Fallback terakhir jika tidak ada event boundary sama sekali
    mapped = distribute_words_in_span(display_words, 0, max(500, duration_ms))
    return {"durationMs": int(max(0, duration_ms)), "words": mapped}


async def synthesize_one_mp3_with_boundaries(
    text: str, voice: str, rate: str, pitch: str, mp3_path: Path
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Stream MP3 dari edge_tts sekaligus menangkap event WordBoundary / SentenceBoundary."""
    import edge_tts

    last_err: Optional[Exception] = None
    for attempt in range(2):
        try:
            try:
                communicate = edge_tts.Communicate(
                    text, voice, rate=rate, pitch=pitch, boundary="WordBoundary"
                )
            except TypeError:
                # Kompatibilitas versi edge_tts lebih lama tanpa parameter boundary
                communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)

            word_events: List[Dict[str, Any]] = []
            sentence_events: List[Dict[str, Any]] = []
            audio_chunks = bytearray()

            async for chunk in communicate.stream():
                ctype = chunk.get("type")
                if ctype == "audio":
                    data = chunk.get("data")
                    if data:
                        audio_chunks.extend(data)
                elif ctype == "WordBoundary":
                    offset_ticks = int(chunk.get("offset", 0))
                    dur_ticks = int(chunk.get("duration", 0))
                    start_ms = offset_ticks / 10_000.0
                    end_ms = (offset_ticks + dur_ticks) / 10_000.0
                    tok = str(chunk.get("text") or "").strip()
                    if tok:
                        word_events.append(
                            {"text": tok, "startMs": start_ms, "endMs": end_ms}
                        )
                elif ctype == "SentenceBoundary":
                    offset_ticks = int(chunk.get("offset", 0))
                    dur_ticks = int(chunk.get("duration", 0))
                    start_ms = offset_ticks / 10_000.0
                    end_ms = (offset_ticks + dur_ticks) / 10_000.0
                    tok = str(chunk.get("text") or "").strip()
                    if tok:
                        sentence_events.append(
                            {"text": tok, "startMs": start_ms, "endMs": end_ms}
                        )

            if len(audio_chunks) > 128:
                mp3_path.write_bytes(bytes(audio_chunks))
                return word_events, sentence_events

            last_err = RuntimeError("Stream audio hasil edge_tts kosong.")
        except Exception as exc:
            last_err = exc
            if attempt == 0:
                log_err(f"Percobaan 1 gagal ({exc}), mencoba ulang...")
                await asyncio.sleep(0.8)
    raise RuntimeError(f"edge_tts gagal menyimpan {mp3_path.name}: {last_err}")


async def generate_brand_motion_vo_async(
    payload: Dict[str, Any], studio_root: Path
) -> Dict[str, Any]:
    raw_segments = payload.get("segments")
    if not isinstance(raw_segments, list) or len(raw_segments) == 0:
        raise ValueError("Payload segments harus berupa array non-kosong.")

    voice = sanitize_voice(payload.get("voice"))
    rate = sanitize_rate(payload.get("rate"))
    pitch = sanitize_pitch(payload.get("pitch"))
    prefix = sanitize_slug(payload.get("prefix"), "pov-wa")
    output_dir = Path(
        str(payload.get("outputDir") or (studio_root / "public" / "audio" / "vo"))
    ).expanduser().resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    ffmpeg_cmd = resolve_ffmpeg_cmd(
        studio_root, preferred_path=payload.get("ffmpegPath")
    )
    log_err(
        f"Generating {len(raw_segments)} segmen Brand Motion VO + WordBoundary "
        f"(voice={voice}, pitch={pitch}, rate={rate}, out={output_dir})"
    )

    files: Dict[str, Dict[str, Any]] = {}
    timings: Dict[str, Dict[str, Any]] = {}

    for idx, seg in enumerate(raw_segments):
        if not isinstance(seg, dict):
            continue
        raw_key = str(seg.get("key") or f"act{idx + 1}").strip()
        key = raw_key if SAFE_KEY_RE.match(raw_key) else f"act{idx + 1}"
        raw_text = str(seg.get("text") or "").strip()
        spoken_text = normalize_indonesian_pronunciation(raw_text)

        raw_fn = str(seg.get("filename") or "").strip()
        if raw_fn and re.match(r"^[a-z0-9][a-z0-9._-]{1,80}\.mp3$", raw_fn, re.IGNORECASE):
            filename = raw_fn
        else:
            filename = f"{prefix}-{key}.mp3"

        mp3_path = (output_dir / filename).resolve()
        if output_dir not in mp3_path.parents:
            raise ValueError(f"Nama file tidak aman: {filename}")
        timing_filename = f"{mp3_path.stem}.json"
        timing_path = (output_dir / timing_filename).resolve()

        if not spoken_text:
            log_err(f"Segmen '{key}' kosong, dilewati.")
            empty_timing = {"durationMs": 0, "words": []}
            timing_path.write_text(
                json.dumps(empty_timing, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
            timings[key] = empty_timing
            files[key] = {
                "key": key,
                "filename": "",
                "relativePath": "",
                "timingFilename": timing_filename,
                "timingRelativePath": f"audio/vo/{timing_filename}",
                "sizeBytes": 0,
                "durationSec": 0,
                "durationMs": 0,
                "spokenText": "",
                "timing": empty_timing,
            }
            continue

        log_err(f"-> [{key}] {filename}: {spoken_text}")
        word_events, sentence_events = await synthesize_one_mp3_with_boundaries(
            text=spoken_text, voice=voice, rate=rate, pitch=pitch, mp3_path=mp3_path
        )
        trim_start_ms = trim_edge_silence_inplace(ffmpeg_cmd, mp3_path, studio_root)
        size_bytes = mp3_path.stat().st_size
        dur_sec = probe_mp3_duration_sec(ffmpeg_cmd, mp3_path, studio_root)
        duration_ms = int(round((dur_sec or 0.0) * 1000.0))

        segment_timing = build_word_timings(
            raw_text=raw_text,
            word_events=word_events,
            sentence_events=sentence_events,
            trim_start_ms=trim_start_ms,
            duration_ms=duration_ms,
        )
        if duration_ms <= 0 and segment_timing["durationMs"] > 0:
            duration_ms = segment_timing["durationMs"]
            dur_sec = round(duration_ms / 1000.0, 2)

        timing_path.write_text(
            json.dumps(segment_timing, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        timings[key] = segment_timing

        files[key] = {
            "key": key,
            "filename": filename,
            "relativePath": f"audio/vo/{filename}",
            "timingFilename": timing_filename,
            "timingRelativePath": f"audio/vo/{timing_filename}",
            "sizeBytes": size_bytes,
            "durationSec": round(dur_sec, 2) if dur_sec is not None else None,
            "durationMs": segment_timing["durationMs"],
            "wordBoundaryCount": len(word_events),
            "spokenText": spoken_text,
            "timing": segment_timing,
        }
        log_err(
            f"✓ [{key}] {filename} ({size_bytes} bytes, {segment_timing['durationMs']}ms, "
            f"{len(segment_timing['words'])} kata, trimStart={trim_start_ms:.0f}ms, wb={len(word_events)})"
        )

    return {
        "ok": True,
        "engine": "edge-tts",
        "voice": voice,
        "pitch": pitch,
        "rate": rate,
        "files": files,
        "timings": timings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Generate per-act MP3 voiceover + WordBoundary JSON via edge_tts."
    )
    parser.add_argument(
        "--input-json",
        required=True,
        help="Path ke file JSON berisi segments, voice, pitch, rate, dan outputDir.",
    )
    args = parser.parse_args()

    try:
        studio_root = Path(__file__).resolve().parent.parent
        input_path = Path(args.input_json).expanduser().resolve()
        if not input_path.is_file():
            raise FileNotFoundError(f"File input JSON tidak ditemukan: {input_path}")

        payload = json.loads(input_path.read_text(encoding="utf-8"))
        result = asyncio.run(generate_brand_motion_vo_async(payload, studio_root))
        print(json.dumps(result, ensure_ascii=False), flush=True)
        return 0
    except Exception as exc:
        log_err(f"ERROR: {exc}")
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False), flush=True)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
