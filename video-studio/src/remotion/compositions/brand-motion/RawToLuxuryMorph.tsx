import React, { useEffect, useMemo, useRef } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  getRemotionEnvironment,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import defaultTransformAct1Timing from "../../../../public/audio/vo/transform-act1.json";
import defaultTransformAct2Timing from "../../../../public/audio/vo/transform-act2.json";
import defaultTransformAct3Timing from "../../../../public/audio/vo/transform-act3.json";
import defaultTransformAct4Timing from "../../../../public/audio/vo/transform-act4.json";
import { hexToRgba } from "../../../truelove/types";
import {
  computeSequentialVoSchedule,
  deriveVisualActBounds,
  EditorialCaptionBar,
  KineticHeadline,
  LuxuryAmbientBackdrop,
  LuxuryMusicPill,
  PhoneStage25D,
  SfxCue,
  TapRippleCursor,
  TRUELOVE_LUXURY_TOKENS,
  type SequentialVoScheduleResult,
  type VoSegmentTiming,
} from "../../motion";
import type { BrandVoVoiceId } from "./MidnightVowPov";

const HQ_BRAND_PROPS_URL =
  "http://localhost:5173/api/local/video/brand-motion-props";

export type RawToLuxuryMorphProps = {
  hookHeadline: string;
  rawNoteSnippet: string;
  customSlug: string;
  websiteTitle: string;
  milestoneBadge: string;
  letterQuote: string;
  songTitle: string;
  photo1: string;
  photo2: string;
  photo3: string;
  ctaHeadline: string;
  ctaSubtext: string;
  audioUrl: string;
  sfxVolume?: number;
  showCaptions?: boolean;
  voVoice?: BrandVoVoiceId;
  voPitch?: string;
  voRate?: string;
  voAct1Text?: string;
  voAct2Text?: string;
  voAct3Text?: string;
  voAct4Text?: string;
  voAct1Url?: string;
  voAct2Url?: string;
  voAct3Url?: string;
  voAct4Url?: string;
  voAct1DurationSec?: number;
  voAct2DurationSec?: number;
  voAct3DurationSec?: number;
  voAct4DurationSec?: number;
  voAct1Timing?: VoSegmentTiming;
  voAct2Timing?: VoSegmentTiming;
  voAct3Timing?: VoSegmentTiming;
  voAct4Timing?: VoSegmentTiming;
};

export const DEFAULT_RAW_TO_LUXURY_PROPS: RawToLuxuryMorphProps = {
  hookHeadline: "Nggak bisa koding? Tetap bisa kasih hadiah mewah.",
  rawNoteSnippet: "Ketemu pertama kali di kopi sudut kota, 2 tahun lalu...",
  customSlug: "truelove.id/w/nadia-2tahun",
  websiteTitle: "Dua Tahun Bersamamu",
  milestoneBadge: "730 Hari Bersama",
  letterQuote:
    "Terima kasih sudah selalu ada di setiap tawa dan lelahku. Semoga halaman kecil ini selalu mengingatkan betapa berharganya kamu.",
  songTitle: "Nadhif Basalamah - Penjaga Hati",
  photo1: "",
  photo2: "",
  photo3: "",
  ctaHeadline: "Kirim foto & ceritamu hari ini, jadi dalam hitungan jam.",
  ctaSubtext: "Pesan sekarang via WhatsApp • truelove.id",
  audioUrl: "",
  sfxVolume: 0.45,
  showCaptions: true,
  voVoice: "id-ID-GadisNeural",
  voPitch: "-1Hz",
  voRate: "+0%",
  voAct1Text:
    "Mau kasih hadiah yang beda, tapi nggak jago desain atau koding? Tenang... kamu nggak perlu bikin dari nol.",
  voAct2Text:
    "Kamu cukup kirim foto dari galeri, catatan cerita singkat, sama judul lagu favorit kalian.",
  voAct3Text:
    "Dalam hitungan jam, semuanya kami rakit jadi website interaktif eksklusif... lengkap dengan musik dan link khusus nama kalian.",
  voAct4Text:
    "Nggak perlu ribet, tinggal kirim bahannya dan biarkan dia terharu. Yuk, pesan sekarang di TRUELOVE.",
  voAct1Url: "audio/vo/transform-act1.mp3",
  voAct2Url: "audio/vo/transform-act2.mp3",
  voAct3Url: "audio/vo/transform-act3.mp3",
  voAct4Url: "audio/vo/transform-act4.mp3",
  voAct1DurationSec: Number(((defaultTransformAct1Timing.durationMs || 5500) / 1000).toFixed(2)),
  voAct2DurationSec: Number(((defaultTransformAct2Timing.durationMs || 5600) / 1000).toFixed(2)),
  voAct3DurationSec: Number(((defaultTransformAct3Timing.durationMs || 7600) / 1000).toFixed(2)),
  voAct4DurationSec: Number(((defaultTransformAct4Timing.durationMs || 5800) / 1000).toFixed(2)),
  voAct1Timing: defaultTransformAct1Timing as VoSegmentTiming,
  voAct2Timing: defaultTransformAct2Timing as VoSegmentTiming,
  voAct3Timing: defaultTransformAct3Timing as VoSegmentTiming,
  voAct4Timing: defaultTransformAct4Timing as VoSegmentTiming,
};

/** Jadwal VO berurutan anti-tabrakan (dipakai bersama oleh komponen & Root calculateMetadata) */
export function computeRawToLuxuryVoSchedule(
  props: Partial<RawToLuxuryMorphProps>,
  fps = 30
): SequentialVoScheduleResult {
  const merged = { ...DEFAULT_RAW_TO_LUXURY_PROPS, ...props };
  return computeSequentialVoSchedule(
    [
      {
        idealFromFrame: 12,
        timing: merged.voAct1Timing,
        fallbackDurationFrames: Math.round((merged.voAct1DurationSec ?? 5.5) * fps),
        hasAudio: Boolean((merged.voAct1Url ?? "").trim()),
      },
      {
        idealFromFrame: 195,
        timing: merged.voAct2Timing,
        fallbackDurationFrames: Math.round((merged.voAct2DurationSec ?? 5.6) * fps),
        hasAudio: Boolean((merged.voAct2Url ?? "").trim()),
      },
      {
        idealFromFrame: 390,
        timing: merged.voAct3Timing,
        fallbackDurationFrames: Math.round((merged.voAct3DurationSec ?? 7.6) * fps),
        hasAudio: Boolean((merged.voAct3Url ?? "").trim()),
      },
      {
        idealFromFrame: 645,
        timing: merged.voAct4Timing,
        fallbackDurationFrames: Math.round((merged.voAct4DurationSec ?? 5.8) * fps),
        hasAudio: Boolean((merged.voAct4Url ?? "").trim()),
      },
    ],
    fps,
    15
  );
}

/** Resolve URL HTTP(S) atau path lokal di public/ via staticFile() aman terhadap cache-buster ?t=... */
function resolveMediaSrc(rawUrl?: string): string {
  const clean = String(rawUrl ?? "").trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean) || clean.startsWith("data:")) {
    return clean;
  }
  const qIdx = clean.indexOf("?");
  const basePath = (qIdx >= 0 ? clean.slice(0, qIdx) : clean).replace(/^\/+/, "");
  const query = qIdx >= 0 ? clean.slice(qIdx + 1) : "";
  if (!basePath) return "";
  const resolved = staticFile(basePath);
  if (!query || getRemotionEnvironment().isRendering) {
    return resolved;
  }
  return `${resolved}?${query}`;
}

/** Hitung amplop ducking halus [0..1] saat klip voiceover aktif */
function computeVoDuckEnvelope(
  frame: number,
  startFrame: number,
  durationFrames: number
): number {
  const endFrame = startFrame + Math.max(15, durationFrames);
  const rampIn = interpolate(frame, [startFrame - 8, startFrame + 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });
  const rampOut = interpolate(frame, [endFrame - 2, endFrame + 14], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });
  return rampIn * rampOut;
}

/** Pecah judul editorial panjang menjadi 2-3 baris seimbang */
function splitEditorialLines(text: string, maxChars = 24): string[] {
  const clean = String(text ?? "").trim();
  if (!clean) return [];
  if (clean.includes("\n")) {
    return clean
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  }
  const words = clean.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let buf = "";
  for (const w of words) {
    if (buf && buf.length + 1 + w.length > maxChars) {
      lines.push(buf);
      buf = w;
    } else {
      buf = buf ? `${buf} ${w}` : w;
    }
  }
  if (buf) lines.push(buf);
  return lines;
}

/** Fallback ilustrasi gradien emas-mawar elegan jika URL photo1/2/3 kosong */
const LuxuryPhotoArt: React.FC<{ variant: 0 | 1 | 2 }> = ({ variant }) => {
  if (variant === 0) {
    return (
      <svg viewBox="0 0 360 270" width="100%" height="100%" style={{ display: "block" }}>
        <defs>
          <linearGradient id="rlm-art0" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1A0E1B" />
            <stop offset="46%" stopColor="#5D2439" />
            <stop offset="82%" stopColor="#C59B48" />
            <stop offset="100%" stopColor="#F7EAEB" />
          </linearGradient>
          <radialGradient id="rlm-glow0" cx="56%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#FFF3D4" stopOpacity="0.92" />
            <stop offset="52%" stopColor="#E6C78B" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#09070C" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="270" fill="url(#rlm-art0)" />
        <rect width="360" height="270" fill="url(#rlm-glow0)" />
        <circle cx="94" cy="70" r="24" fill="#F7EAEB" opacity="0.2" />
        <circle cx="276" cy="84" r="18" fill="#E6C78B" opacity="0.25" />
        <path
          d="M0 270 L0 198 Q104 166 190 186 T360 172 L360 270 Z"
          fill="#110814"
          opacity="0.9"
        />
        <circle cx="166" cy="172" r="12" fill="#0B070E" />
        <circle cx="192" cy="176" r="11" fill="#0B070E" />
        <path
          d="M146 270 C148 206 156 192 168 192 C176 192 182 197 192 194 C204 192 212 208 214 270 Z"
          fill="#0B070E"
        />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg viewBox="0 0 360 270" width="100%" height="100%" style={{ display: "block" }}>
        <defs>
          <linearGradient id="rlm-art1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#140A18" />
            <stop offset="50%" stopColor="#3D1A2E" />
            <stop offset="100%" stopColor="#9A6842" />
          </linearGradient>
          <radialGradient id="rlm-glow1" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#F7EAEB" stopOpacity="0.56" />
            <stop offset="55%" stopColor="#E6C78B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#09070C" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="270" fill="url(#rlm-art1)" />
        <rect width="360" height="270" fill="url(#rlm-glow1)" />
        {/* Dua cangkir kopi hangat di kafe sudut kota */}
        <rect x="82" y="168" width="196" height="12" rx="6" fill="#E6C78B" opacity="0.45" />
        <rect x="112" y="114" width="52" height="54" rx="10" fill="#F7EAEB" opacity="0.92" />
        <rect x="196" y="120" width="52" height="48" rx="10" fill="#E6C78B" opacity="0.92" />
        <path
          d="M134 102 Q130 88 138 78 M220 108 Q216 94 224 84"
          stroke="#F7EAEB"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />
        <path
          d="M180 86 C180 86 164 74 164 64 C164 58 169 54 174 54 C177 54 179 56 180 59 C181 56 183 54 186 54 C191 54 196 58 196 64 C196 74 180 86 180 86 Z"
          fill="#E6C78B"
          opacity="0.9"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 360 270" width="100%" height="100%" style={{ display: "block" }}>
      <defs>
        <linearGradient id="rlm-art2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0E0815" />
          <stop offset="52%" stopColor="#4F2136" />
          <stop offset="86%" stopColor="#C59B48" />
          <stop offset="100%" stopColor="#140B14" />
        </linearGradient>
        <radialGradient id="rlm-glow2" cx="50%" cy="50%" r="48%">
          <stop offset="0%" stopColor="#F7EAEB" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#E6C78B" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#09070C" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="270" fill="url(#rlm-art2)" />
      <rect width="360" height="270" fill="url(#rlm-glow2)" />
      <circle cx="162" cy="126" r="36" fill="none" stroke="#F7EAEB" strokeWidth="4" opacity="0.9" />
      <circle cx="198" cy="126" r="36" fill="none" stroke="#E6C78B" strokeWidth="4" opacity="0.95" />
      <path
        d="M180 54 L183 66 L195 69 L183 72 L180 84 L177 72 L165 69 L177 66 Z"
        fill="#F7EAEB"
        opacity="0.94"
      />
      <line x1="112" y1="208" x2="248" y2="208" stroke="#E6C78B" strokeWidth="2" opacity="0.58" />
    </svg>
  );
};

/** Grid arsitektural berperspektif tipis di latar belakang (100% deterministik) */
const PerspectiveGoldGrid: React.FC<{ frame: number }> = ({ frame }) => {
  const { colors } = TRUELOVE_LUXURY_TOKENS;
  const gridDrift = (frame * 0.45) % 80;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: -180,
          right: -180,
          bottom: -220,
          height: 1120,
          transform: "perspective(860px) rotateX(62deg)",
          transformOrigin: "center bottom",
          backgroundImage: `linear-gradient(${hexToRgba(colors.champagneGold, 0.12)} 1px, transparent 1px), linear-gradient(90deg, ${hexToRgba(colors.champagneGold, 0.12)} 1px, transparent 1px)`,
          backgroundSize: "80px 80px",
          backgroundPosition: `0px ${gridDrift.toFixed(1)}px`,
          maskImage:
            "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.45) 38%, rgba(0,0,0,0.85) 100%)",
          WebkitMaskImage:
            "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.45) 38%, rgba(0,0,0,0.85) 100%)",
          opacity: 0.72,
        }}
      />
    </AbsoluteFill>
  );
};

const FEATURE_PILLS = [
  "Tanpa Koding",
  "Terima Beres",
  "Link Custom Selamanya",
] as const;

export const RawToLuxuryMorph: React.FC<Partial<RawToLuxuryMorphProps>> = (
  props
) => {
  const {
    hookHeadline,
    rawNoteSnippet,
    customSlug,
    websiteTitle,
    milestoneBadge,
    letterQuote,
    songTitle,
    photo1,
    photo2,
    photo3,
    ctaHeadline,
    ctaSubtext,
    audioUrl,
    sfxVolume,
    showCaptions,
    voVoice,
    voPitch,
    voRate,
    voAct1Text,
    voAct2Text,
    voAct3Text,
    voAct4Text,
    voAct1Url,
    voAct2Url,
    voAct3Url,
    voAct4Url,
    voAct1DurationSec,
    voAct2DurationSec,
    voAct3DurationSec,
    voAct4DurationSec,
    voAct1Timing,
    voAct2Timing,
    voAct3Timing,
    voAct4Timing,
  } = { ...DEFAULT_RAW_TO_LUXURY_PROPS, ...props };

  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { colors, fonts } = TRUELOVE_LUXURY_TOKENS;

  // Sinkronisasi 2 arah opsional dengan HQ Workspace saat edit props di Remotion Studio (!isRendering)
  const syncablePayload = useMemo(
    () =>
      JSON.stringify({
        compositionId: "brand-motion-transform",
        hookHeadline,
        rawNoteSnippet,
        customSlug,
        websiteTitle,
        milestoneBadge,
        letterQuote,
        songTitle,
        photo1,
        photo2,
        photo3,
        ctaHeadline,
        ctaSubtext,
        audioUrl,
        sfxVolume,
        showCaptions,
        voVoice,
        voPitch,
        voRate,
        voAct1Text,
        voAct2Text,
        voAct3Text,
        voAct4Text,
        voAct1Url,
        voAct2Url,
        voAct3Url,
        voAct4Url,
        voAct1DurationSec,
        voAct2DurationSec,
        voAct3DurationSec,
        voAct4DurationSec,
        voAct1Timing,
        voAct2Timing,
        voAct3Timing,
        voAct4Timing,
      }),
    [
      hookHeadline,
      rawNoteSnippet,
      customSlug,
      websiteTitle,
      milestoneBadge,
      letterQuote,
      songTitle,
      photo1,
      photo2,
      photo3,
      ctaHeadline,
      ctaSubtext,
      audioUrl,
      sfxVolume,
      showCaptions,
      voVoice,
      voPitch,
      voRate,
      voAct1Text,
      voAct2Text,
      voAct3Text,
      voAct4Text,
      voAct1Url,
      voAct2Url,
      voAct3Url,
      voAct4Url,
      voAct1DurationSec,
      voAct2DurationSec,
      voAct3DurationSec,
      voAct4DurationSec,
      voAct1Timing,
      voAct2Timing,
      voAct3Timing,
      voAct4Timing,
    ]
  );

  const initialPayloadRef = useRef<string | null>(null);
  const lastSyncedRef = useRef<string | null>(null);

  useEffect(() => {
    const env = getRemotionEnvironment();
    if (env.isRendering) return;
    if (initialPayloadRef.current === null) {
      initialPayloadRef.current = syncablePayload;
      lastSyncedRef.current = syncablePayload;
      return;
    }
    if (syncablePayload === lastSyncedRef.current) return;

    const timer = setTimeout(() => {
      lastSyncedRef.current = syncablePayload;
      fetch(HQ_BRAND_PROPS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: syncablePayload,
      }).catch(() => {
        /* abaikan bila HQ Workspace sedang tidak menyala */
      });
    }, 900);

    return () => clearTimeout(timer);
  }, [syncablePayload]);

  // Pisahkan artis & judul lagu bila memakai "-" atau "—"
  const [parsedSongTitle, parsedSongArtist] = useMemo(() => {
    const parts = songTitle.split(/\s*[—–-]\s*/);
    if (parts.length >= 2) {
      return [parts[1].trim() || parts[0].trim(), parts[0].trim()];
    }
    return [songTitle.trim() || "Penjaga Hati", "Lagu Favorit Kalian"];
  }, [songTitle]);

  const hookLines = useMemo(() => splitEditorialLines(hookHeadline, 23), [hookHeadline]);
  const ctaLines = useMemo(() => splitEditorialLines(ctaHeadline, 25), [ctaHeadline]);

  const photo1Src = resolveMediaSrc(photo1);
  const photo2Src = resolveMediaSrc(photo2);
  const photo3Src = resolveMediaSrc(photo3);

  // ==================== AUDIO VO 4 BABAK + JADWAL VISUAL DINAMIS ====================
  const trimmedAudioUrl = (audioUrl ?? "").trim();
  const voAct1Src = resolveMediaSrc(voAct1Url);
  const voAct2Src = resolveMediaSrc(voAct2Url);
  const voAct3Src = resolveMediaSrc(voAct3Url);
  const voAct4Src = resolveMediaSrc(voAct4Url);
  const hasAnyVo = Boolean(voAct1Src || voAct2Src || voAct3Src || voAct4Src);

  // Jadwal VO berurutan anti-tabrakan (patokan tunggal Audio, Visual Babak 1-4, Caption, & SFX)
  const voSchedule = useMemo(
    () =>
      computeRawToLuxuryVoSchedule(
        {
          voAct1Url,
          voAct2Url,
          voAct3Url,
          voAct4Url,
          voAct1DurationSec,
          voAct2DurationSec,
          voAct3DurationSec,
          voAct4DurationSec,
          voAct1Timing,
          voAct2Timing,
          voAct3Timing,
          voAct4Timing,
        },
        fps
      ),
    [
      voAct1Url,
      voAct2Url,
      voAct3Url,
      voAct4Url,
      voAct1DurationSec,
      voAct2DurationSec,
      voAct3DurationSec,
      voAct4DurationSec,
      voAct1Timing,
      voAct2Timing,
      voAct3Timing,
      voAct4Timing,
      fps,
    ]
  );
  const [vo1Sched, vo2Sched, vo3Sched, vo4Sched] = voSchedule.segments;

  // Rentang visual tiap babak mengikuti schedule VO aktual (tidak pernah mendahului suara AI)
  const {
    act2Start,
    act2End,
    act2Duration,
    act3Start,
    act3End,
    act3Duration,
    act4Start,
    act4End,
    act4Duration,
  } = deriveVisualActBounds(voSchedule, durationInFrames);

  // ==================== BABAK 1 & 2 (0 .. act2End): RAW CARDS -> GOLDEN PORTAL MORPH ====================
  // Kemunculan 4 kartu mentah secara bertahap di awal Babak 1
  const card1Frame = 22;
  const card2Frame = 34;
  const card3Frame = 46;
  const card4Frame = 58;

  const card1In = spring({
    frame: Math.max(0, frame - card1Frame),
    fps,
    config: { damping: 14, stiffness: 150 },
  });
  const card2In = spring({
    frame: Math.max(0, frame - card2Frame),
    fps,
    config: { damping: 14, stiffness: 150 },
  });
  const card3In = spring({
    frame: Math.max(0, frame - card3Frame),
    fps,
    config: { damping: 14, stiffness: 150 },
  });
  const card4In = spring({
    frame: Math.max(0, frame - card4Frame),
    fps,
    config: { damping: 14, stiffness: 150 },
  });

  // Kunci waktu Babak 2 relatif terhadap [act2Start .. act2End]
  const sendBtnStart = Math.max(76, act2Start - 12);
  const sendTapFrame =
    act2Start + Math.min(28, Math.max(14, Math.round(act2Duration * 0.16)));
  const sendCursorMoveStart = Math.max(sendBtnStart, sendTapFrame - 14);
  const morphStart = sendTapFrame + 14;
  const morphEnd = Math.max(
    morphStart + 44,
    act2End - Math.min(34, Math.max(18, Math.round(act2Duration * 0.2)))
  );
  const bloomPeak = morphEnd + 12;
  const portalInStart = morphStart - 3;
  const portalInEnd = Math.min(morphEnd - 8, morphStart + 32);
  const portalPeak = Math.max(portalInEnd + 4, morphEnd - 6);
  const portalExpandEnd = Math.max(portalPeak + 10, bloomPeak + 12);
  const portalOutStart = bloomPeak - 4;
  const portalOutEnd = bloomPeak + 28;
  const morphCardsFadeStart = morphEnd - 16;
  const morphCardsFadeEnd = morphEnd + 8;

  // Judul Babak 1 meredup saat portal morph mulai menarik kartu
  const act1HeaderOpacity = interpolate(frame, [morphStart, morphStart + 34], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Tombol "Kirim Bahan ke TRUELOVE"
  const sendBtnIn = spring({
    frame: Math.max(0, frame - sendBtnStart),
    fps,
    config: { damping: 14, stiffness: 170 },
  });
  const sendBtnPress = interpolate(
    frame,
    [sendTapFrame - 3, sendTapFrame + 2, sendTapFrame + 10],
    [1, 0.92, 1.03],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const sendBtnFadeOut = interpolate(frame, [morphStart + 4, morphStart + 30], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Kemajuan tarikan kartu ke pusat portal emas
  const morphPull = interpolate(frame, [morphStart, morphEnd], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const morphCardsFade = interpolate(frame, [morphCardsFadeStart, morphCardsFadeEnd], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Cincin portal cahaya emas di tengah layar
  const portalIn = interpolate(frame, [portalInStart, portalInEnd], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const portalOut = interpolate(frame, [portalOutStart, portalOutEnd], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const portalOpacity = portalIn * portalOut;
  const portalSpin = interpolate(frame, [portalInStart, portalOutEnd], [0, 240], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const portalScale = interpolate(
    frame,
    [portalInStart, portalPeak, portalExpandEnd],
    [0.45, 1.12, 1.85],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    }
  );

  // Flash Bloom hangat saat transisi melahirkan PhoneStage25D
  const flashBloom = interpolate(
    frame,
    [morphEnd - 8, bloomPeak, bloomPeak + 24],
    [0, 0.92, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    }
  );

  // ==================== BABAK 3 (act3Start .. act3End): PHONE STAGE 2.5D + INTERACTIVE GALLERY ====================
  const phoneBirthFrame = bloomPeak;
  const phoneFadeInStart = Math.max(0, phoneBirthFrame - 4);
  const phoneFadeInEnd = phoneBirthFrame + 18;
  const musicPillStart = phoneBirthFrame + 16;

  const act4SeqStart = Math.max(act3Start + 60, act4Start - 10);
  const phoneToAct4Start = Math.max(phoneFadeInEnd + 10, act4SeqStart - 4);
  const phoneToAct4End = phoneToAct4Start + 38;

  const phoneBirth = spring({
    frame: Math.max(0, frame - phoneBirthFrame),
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.95 },
  });
  const phoneToAct4 = interpolate(frame, [phoneToAct4Start, phoneToAct4End], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const phoneScale =
    interpolate(phoneBirth, [0, 1], [0.58, 0.96]) *
    interpolate(phoneToAct4, [0, 1], [1, 0.62]);
  const phoneOpacity =
    interpolate(frame, [phoneFadeInStart, phoneFadeInEnd], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    (1 - phoneToAct4 * 0.92);
  const phoneY =
    interpolate(phoneBirth, [0, 1], [90, -28]) +
    interpolate(phoneToAct4, [0, 1], [0, -140]);

  const rotK0 = phoneBirthFrame;
  const rotK1 = Math.max(rotK0 + 20, act3Start + Math.round(act3Duration * 0.35));
  const rotK2 = Math.max(rotK1 + 20, act3Start + Math.round(act3Duration * 0.7));
  const rotK3 = Math.max(rotK2 + 15, act3End - 8);
  const phoneRotY =
    interpolate(frame, [rotK0, rotK1, rotK2, rotK3], [-16, 8, -7, 10], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    (1 - phoneToAct4);
  const phoneRotX = interpolate(frame, [rotK0, rotK1, rotK3], [10, 4, 6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 3 Pill Keunggulan di atas HP mengikuti awal Babak 3
  const pill1Frame = Math.max(phoneBirthFrame + 18, act3Start + 10);
  const pillStep = Math.min(24, Math.max(14, Math.round(act3Duration * 0.08)));
  const pill2Frame = pill1Frame + pillStep;
  const pill3Frame = pill1Frame + pillStep * 2;
  const pillsShowFrom = Math.max(0, pill1Frame - 6);
  const pillsFadeStart = Math.max(pill3Frame + 20, act3End - 26);
  const pillsFadeEnd = Math.max(pillsFadeStart + 18, act3End);

  // Interaksi tap galeri di dalam HP proporsional di tengah Babak 3
  const rawGalleryTap = Math.max(
    pill2Frame + 12,
    act3Start + Math.round(act3Duration * 0.44)
  );
  const galleryTapFrame = Math.min(
    rawGalleryTap,
    Math.max(pill2Frame + 12, act3End - 36)
  );
  const galleryCursorMoveStart = Math.max(phoneBirthFrame + 12, galleryTapFrame - 18);

  const gallerySwapSpring = spring({
    frame: Math.max(0, frame - (galleryTapFrame + 2)),
    fps,
    config: { damping: 14, stiffness: 155 },
  });
  const galleryCardPress = interpolate(
    frame,
    [galleryTapFrame - 3, galleryTapFrame + 2, galleryTapFrame + 10],
    [1, 0.95, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const galleryShineX = interpolate(
    frame,
    [galleryTapFrame, galleryTapFrame + 36],
    [-120, 420],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  // Fade out 3 pill keunggulan sebelum Babak 4
  const pillsFadeOut = interpolate(frame, [pillsFadeStart, pillsFadeEnd], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // ==================== BABAK 4 (act4Start .. act4End): BRAND LOCKUP SHIMMER & CTA ====================
  const act4Local = Math.max(0, frame - act4Start);
  const shimmerSpan = Math.max(120, act4Duration - 16);
  const shimmerK1 = Math.max(24, Math.round(shimmerSpan * 0.38));
  const shimmerK2 = Math.max(shimmerK1 + 24, Math.round(shimmerSpan * 0.68));
  const shimmerK3 = Math.max(shimmerK2 + 24, shimmerSpan);

  const goldLineWidth = interpolate(act4Local, [0, 28], [0, 280], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const brandSpring = spring({
    frame: Math.max(0, act4Local - 8),
    fps,
    config: { damping: 17, stiffness: 135 },
  });
  const shimmerPos = interpolate(
    act4Local,
    [12, shimmerK1, shimmerK2, shimmerK3],
    [-40, 140, -40, 140],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const slugPillSpring = spring({
    frame: Math.max(0, act4Local - 42),
    fps,
    config: { damping: 15, stiffness: 165 },
  });
  const ctaPillSpring = spring({
    frame: Math.max(0, act4Local - 56),
    fps,
    config: { damping: 13, stiffness: 185 },
  });
  const ctaPulse =
    act4Local > 64 ? 1 + Math.sin((act4Local - 64) * 0.14) * 0.024 : 1;

  // Helper posisi 4 kartu mentah yang tertarik mulus ke pusat (540, 960)
  const rawCardMotion = (
    baseX: number,
    baseY: number,
    baseRot: number,
    inSpring: number,
    phase: number,
    spinDir: number
  ) => {
    const floatY = Math.sin(frame * 0.055 + phase) * 9 * (1 - morphPull);
    const enterY = interpolate(inSpring, [0, 1], [68, 0]);
    const cx = interpolate(morphPull, [0, 1], [baseX, 540]);
    const cy = interpolate(morphPull, [0, 1], [baseY + floatY + enterY, 960]);
    const rot = interpolate(morphPull, [0, 1], [baseRot, baseRot + spinDir * 210]);
    const sc =
      interpolate(inSpring, [0, 1], [0.84, 1]) *
      interpolate(morphPull, [0, 0.85, 1], [1, 0.42, 0.08], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    const op =
      interpolate(inSpring, [0, 0.4, 1], [0, 1, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }) * morphCardsFade;
    return { cx, cy, rot, sc, op };
  };

  const c1 = rawCardMotion(310, 740, -6.5, card1In, 0.2, -1);
  const c2 = rawCardMotion(768, 795, 5.8, card2In, 1.5, 1);
  const c3 = rawCardMotion(325, 1140, 3.6, card3In, 2.7, -1);
  const c4 = rawCardMotion(745, 1210, -4.4, card4In, 4.1, 1);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.deepMidnightVelvet,
        fontFamily: fonts.cleanSans,
        overflow: "hidden",
      }}
    >
      {/* Musik Latar Opsional + Auto-Ducking Komersial mengikuti jadwal VO anti-tabrakan */}
      {trimmedAudioUrl.length > 0 && (
        <Audio
          src={resolveMediaSrc(trimmedAudioUrl)}
          volume={(f) => {
            const fadeIn = interpolate(f, [0, 25], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const fadeOut = interpolate(
              f,
              [Math.max(0, durationInFrames - 50), durationInFrames],
              [1, 0],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }
            );
            if (!hasAnyVo) {
              return 0.85 * fadeIn * fadeOut;
            }
            const duck = Math.max(
              voAct1Src
                ? computeVoDuckEnvelope(f, vo1Sched.fromFrame, vo1Sched.durationFrames)
                : 0,
              voAct2Src
                ? computeVoDuckEnvelope(f, vo2Sched.fromFrame, vo2Sched.durationFrames)
                : 0,
              voAct3Src
                ? computeVoDuckEnvelope(f, vo3Sched.fromFrame, vo3Sched.durationFrames)
                : 0,
              voAct4Src
                ? computeVoDuckEnvelope(f, vo4Sched.fromFrame, vo4Sched.durationFrames)
                : 0
            );
            const targetLevel = interpolate(duck, [0, 1], [0.6, 0.22], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return targetLevel * fadeIn * fadeOut;
          }}
        />
      )}

      {/* 4 Track Voiceover AI (Edge-TTS) Berurutan Anti-Tabrakan */}
      {voAct1Src.length > 0 && (
        <Sequence
          from={vo1Sched.fromFrame}
          durationInFrames={vo1Sched.durationFrames}
          name="VO Babak 1 — Bahan Mentah"
        >
          <Audio src={voAct1Src} volume={1} />
        </Sequence>
      )}
      {voAct2Src.length > 0 && (
        <Sequence
          from={vo2Sched.fromFrame}
          durationInFrames={vo2Sched.durationFrames}
          name="VO Babak 2 — Golden Portal Morph"
        >
          <Audio src={voAct2Src} volume={1} />
        </Sequence>
      )}
      {voAct3Src.length > 0 && (
        <Sequence
          from={vo3Sched.fromFrame}
          durationInFrames={vo3Sched.durationFrames}
          name="VO Babak 3 — Website Mewah"
        >
          <Audio src={voAct3Src} volume={1} />
        </Sequence>
      )}
      {voAct4Src.length > 0 && (
        <Sequence
          from={vo4Sched.fromFrame}
          durationInFrames={vo4Sched.durationFrames}
          name="VO Babak 4 — Brand & CTA"
        >
          <Audio src={voAct4Src} volume={1} />
        </Sequence>
      )}

      {/* Organic Foley SFX + Progressive playbackRate Staircase — nonaktif otomatis bila sfxVolume <= 0 */}
      {(() => {
        const sfxVol = typeof sfxVolume === "number" && Number.isFinite(sfxVolume) ? sfxVolume : 0.45;
        if (sfxVol <= 0) return null;
        return (
          <>
            {/* Babak 1: 4 kartu bahan mentah dengan tangga playbackRate naik (0.92 -> 1.10) */}
            <SfxCue name="pop-card" frame={card1Frame} volume={sfxVol * 0.86} playbackRate={0.92} />
            <SfxCue name="pop-card" frame={card2Frame} volume={sfxVol * 0.86} playbackRate={0.98} />
            <SfxCue name="pop-card" frame={card3Frame} volume={sfxVol * 0.86} playbackRate={1.04} />
            <SfxCue name="pop-card" frame={card4Frame} volume={sfxVol * 0.86} playbackRate={1.1} />
            {/* Babak 2: Tap kirim bahan -> tarikan portal -> bass-drop-shimmer morph menjadi HP 2.5D */}
            <SfxCue name="tap-click" frame={sendTapFrame} volume={sfxVol} />
            <SfxCue name="whoosh-transition" frame={morphStart + 2} volume={sfxVol * 0.9} />
            <SfxCue name="bass-drop-shimmer" frame={morphEnd + 2} volume={sfxVol * 0.95} />
            {/* Babak 3: 3 pill keunggulan naik bertahap (0.95 -> 1.09) & camera-shutter saat tap galeri HP */}
            <SfxCue name="pop-card" frame={pill1Frame} volume={sfxVol * 0.85} playbackRate={0.95} />
            <SfxCue name="pop-card" frame={pill2Frame} volume={sfxVol * 0.85} playbackRate={1.02} />
            <SfxCue name="pop-card" frame={pill3Frame} volume={sfxVol * 0.85} playbackRate={1.09} />
            <SfxCue name="camera-shutter" frame={galleryTapFrame} volume={sfxVol * 0.95} />
            {/* Babak 4: Transisi mundur ke bokeh & bass-drop-shimmer Brand Lockup TRUELOVE */}
            <SfxCue name="whoosh-transition" frame={phoneToAct4Start} volume={sfxVol * 0.85} />
            <SfxCue name="bass-drop-shimmer" frame={act4Start + 8} volume={sfxVol * 0.95} />
          </>
        );
      })()}

      {/* Latar Deep Midnight Velvet + Bokeh Emas + Grid Perspektif Halus */}
      <LuxuryAmbientBackdrop showBokeh vignetteStrength={0.66} />
      <PerspectiveGoldGrid frame={frame} />

      {/* =====================================================================
          BABAK 1 & 2 (0 .. portalOutEnd): 4 KARTU BAHAN MENTAH -> GOLDEN PORTAL MORPH
         ===================================================================== */}
      {frame < portalOutEnd + 8 && (
        <AbsoluteFill style={{ zIndex: 10 }}>
          {/* KineticHeadline di Bagian Atas (aman di bawah zona atas 140px TikTok/Reels) */}
          <div
            style={{
              position: "absolute",
              top: 148,
              left: 88,
              right: 144,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
              opacity: act1HeaderOpacity,
            }}
          >
            <div
              style={{
                padding: "8px 22px",
                borderRadius: 999,
                border: `1px solid ${hexToRgba(colors.champagneGold, 0.45)}`,
                backgroundColor: "rgba(20, 16, 27, 0.72)",
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: "0.22em",
                color: colors.champagneGold,
                textTransform: "uppercase",
              }}
            >
              RAW MATERIALS → LUXURY WEB
            </div>
            <KineticHeadline
              lines={hookLines}
              startFrame={6}
              mode="line"
              staggerFrames={8}
              fontSize={68}
              accentWords={["mewah.", "mewah", "koding?", "hadiah"]}
              showAccentRule
            />
          </div>

          {/* Cincin Golden Morph Portal di Pusat Layar (Frame 212 - 360) */}
          {portalOpacity > 0.01 && (
            <div
              style={{
                position: "absolute",
                left: 540,
                top: 960,
                width: 460,
                height: 460,
                marginLeft: -230,
                marginTop: -230,
                opacity: portalOpacity,
                transform: `scale(${portalScale.toFixed(4)})`,
                pointerEvents: "none",
              }}
            >
              {/* Halo Emas Tengah */}
              <div
                style={{
                  position: "absolute",
                  inset: -40,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, ${hexToRgba(colors.champagneGold, 0.56)} 0%, ${hexToRgba(colors.antiqueGold, 0.22)} 42%, transparent 72%)`,
                }}
              />
              {/* Cincin Luar Berputar */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  border: `3px solid ${hexToRgba(colors.champagneGold, 0.78)}`,
                  boxShadow: `0 0 60px ${hexToRgba(colors.champagneGold, 0.45)}, inset 0 0 42px ${hexToRgba(colors.softRosePearl, 0.26)}`,
                  transform: `rotate(${portalSpin.toFixed(1)}deg)`,
                }}
              />
              {/* Cincin Dalam Berputar Berlawanan */}
              <div
                style={{
                  position: "absolute",
                  inset: 52,
                  borderRadius: "50%",
                  border: `2px dashed ${hexToRgba(colors.softRosePearl, 0.62)}`,
                  transform: `rotate(${(-portalSpin * 1.4).toFixed(1)}deg)`,
                }}
              />
              {/* Inti Cahaya TRUELOVE */}
              <div
                style={{
                  position: "absolute",
                  inset: 146,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, #FFF8E6 0%, ${colors.champagneGold} 55%, transparent 100%)`,
                  opacity: 0.85,
                }}
              />
            </div>
          )}

          {/* 4 FLOATING GLASS CARDS — BAHAN MENTAH SEHARI-HARI */}
          {morphCardsFade > 0.01 && (
            <>
              {/* Kartu 1: Galeri HP (IMG_4029.JPG) */}
              <div
                style={{
                  position: "absolute",
                  left: c1.cx - 210,
                  top: c1.cy - 172,
                  width: 420,
                  padding: 16,
                  borderRadius: 26,
                  backgroundColor: "rgba(24, 19, 34, 0.84)",
                  border: `1.5px solid ${hexToRgba(colors.softRosePearl, 0.24)}`,
                  boxShadow: "0 26px 64px rgba(0, 0, 0, 0.56)",
                  opacity: c1.op,
                  transform: `rotate(${c1.rot.toFixed(2)}deg) scale(${c1.sc.toFixed(4)})`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 10,
                    fontSize: 18,
                    fontWeight: 700,
                    color: colors.softRosePearl,
                  }}
                >
                  <span>🖼 IMG_4029.JPG</span>
                  <span style={{ fontSize: 15, color: colors.champagneGold }}>
                    Galeri HP
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: 244,
                    borderRadius: 16,
                    overflow: "hidden",
                    backgroundColor: "#140D1A",
                  }}
                >
                  {photo1Src ? (
                    <Img
                      src={photo1Src}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <LuxuryPhotoArt variant={0} />
                  )}
                </div>
              </div>

              {/* Kartu 2: Galeri HP (IMG_4188.JPG) */}
              <div
                style={{
                  position: "absolute",
                  left: c2.cx - 205,
                  top: c2.cy - 166,
                  width: 410,
                  padding: 16,
                  borderRadius: 26,
                  backgroundColor: "rgba(24, 19, 34, 0.84)",
                  border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.34)}`,
                  boxShadow: "0 26px 64px rgba(0, 0, 0, 0.56)",
                  opacity: c2.op,
                  transform: `rotate(${c2.rot.toFixed(2)}deg) scale(${c2.sc.toFixed(4)})`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 10,
                    fontSize: 18,
                    fontWeight: 700,
                    color: colors.softRosePearl,
                  }}
                >
                  <span>🖼 IMG_4188.JPG</span>
                  <span style={{ fontSize: 15, color: colors.champagneGold }}>
                    Favorit 🤍
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: 232,
                    borderRadius: 16,
                    overflow: "hidden",
                    backgroundColor: "#140D1A",
                  }}
                >
                  {photo2Src ? (
                    <Img
                      src={photo2Src}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <LuxuryPhotoArt variant={1} />
                  )}
                </div>
              </div>

              {/* Kartu 3: Notes Kuning-Emas Hangat (rawNoteSnippet) */}
              <div
                style={{
                  position: "absolute",
                  left: c3.cx - 220,
                  top: c3.cy - 122,
                  width: 440,
                  borderRadius: 26,
                  overflow: "hidden",
                  backgroundColor: "#FFF8E4",
                  border: "1.5px solid rgba(230, 199, 139, 0.85)",
                  boxShadow: "0 28px 66px rgba(0, 0, 0, 0.55)",
                  opacity: c3.op,
                  transform: `rotate(${c3.rot.toFixed(2)}deg) scale(${c3.sc.toFixed(4)})`,
                }}
              >
                <div
                  style={{
                    padding: "12px 20px",
                    background: "linear-gradient(90deg, #E7C266 0%, #D4A13B 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    color: "#2A1E08",
                    fontSize: 18,
                    fontWeight: 800,
                  }}
                >
                  <span>📝 Catatan Cerita</span>
                  <span style={{ fontSize: 15, opacity: 0.82 }}>Notes</span>
                </div>
                <div
                  style={{
                    padding: "20px 22px 24px",
                    color: "#2C2217",
                    fontSize: 25,
                    lineHeight: 1.42,
                    fontWeight: 600,
                  }}
                >
                  “{rawNoteSnippet}”
                </div>
              </div>

              {/* Kartu 4: Lagu Favorit (songTitle) */}
              <div
                style={{
                  position: "absolute",
                  left: c4.cx - 224,
                  top: c4.cy - 86,
                  width: 448,
                  padding: "20px 22px",
                  borderRadius: 26,
                  background:
                    "linear-gradient(135deg, rgba(31, 24, 44, 0.92) 0%, rgba(17, 13, 25, 0.92) 100%)",
                  border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.5)}`,
                  boxShadow: "0 26px 64px rgba(0, 0, 0, 0.58)",
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  opacity: c4.op,
                  transform: `rotate(${c4.rot.toFixed(2)}deg) scale(${c4.sc.toFixed(4)})`,
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 18,
                    background: `linear-gradient(135deg, ${colors.champagneGold} 0%, ${colors.antiqueGold} 100%)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 34,
                    color: colors.deepMidnightVelvet,
                    flexShrink: 0,
                  }}
                >
                  ♪
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      letterSpacing: "0.14em",
                      color: colors.champagneGold,
                      textTransform: "uppercase",
                      marginBottom: 4,
                    }}
                  >
                    LAGU FAVORIT KALIAN
                  </div>
                  <div
                    style={{
                      fontSize: 23,
                      fontWeight: 700,
                      color: colors.softRosePearl,
                      lineHeight: 1.28,
                    }}
                  >
                    {songTitle}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Tombol Aksi "Kirim Bahan ke TRUELOVE" (aman di atas EditorialCaptionBar bottom: 350px) */}
          {frame >= sendBtnStart && sendBtnFadeOut > 0.01 && (
            <div
              style={{
                position: "absolute",
                bottom: 472,
                left: 0,
                right: 0,
                display: "flex",
                justifyContent: "center",
                opacity:
                  interpolate(sendBtnIn, [0, 0.5, 1], [0, 1, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }) * sendBtnFadeOut,
                transform: `translateY(${interpolate(sendBtnIn, [0, 1], [46, 0]).toFixed(1)}px) scale(${sendBtnPress.toFixed(4)})`,
              }}
            >
              <div
                style={{
                  padding: "26px 54px",
                  borderRadius: 999,
                  background: `linear-gradient(135deg, ${colors.champagneGold} 0%, ${colors.antiqueGold} 100%)`,
                  color: colors.deepMidnightVelvet,
                  fontSize: 31,
                  fontWeight: 800,
                  letterSpacing: "0.01em",
                  boxShadow: `0 24px 60px ${hexToRgba(colors.champagneGold, 0.45)}, 0 0 0 2px rgba(255, 248, 228, 0.4)`,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <span>✦</span>
                <span>Kirim Bahan ke TRUELOVE</span>
              </div>
            </div>
          )}

          {/* TapRippleCursor Menekan Tombol "Kirim Bahan ke TRUELOVE" */}
          <TapRippleCursor
            fromX={740}
            fromY={1620}
            targetX={540}
            targetY={1408}
            moveStartFrame={sendCursorMoveStart}
            tapFrame={sendTapFrame}
            fadeOutAfterTapFrames={22}
            rippleColor={colors.champagneGold}
          />
        </AbsoluteFill>
      )}

      {/* Flash Bloom Hangat Transisi Portal -> PhoneStage25D (Frame 310 - 348) */}
      {flashBloom > 0.005 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 50%, #FFF7E0 0%, ${hexToRgba(colors.champagneGold, 0.72)} 38%, ${hexToRgba(colors.antiqueGold, 0.25)} 68%, transparent 100%)`,
            opacity: flashBloom,
            zIndex: 35,
            pointerEvents: "none",
          }}
        />
      )}

      {/* =====================================================================
          BABAK 3 (phoneFadeInStart .. phoneToAct4End): WEBSITE MEWAH JADI & INTERAKTIF
         ===================================================================== */}
      {frame >= phoneFadeInStart && phoneOpacity > 0.01 && (
        <AbsoluteFill style={{ zIndex: 16 }}>
          {/* PhoneStage25D di Tengah Layar */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: phoneOpacity,
              transform: `translateY(${phoneY.toFixed(1)}px) scale(${phoneScale.toFixed(4)})`,
            }}
          >
            <PhoneStage25D
              startFrame={phoneBirthFrame}
              width={650}
              height={1320}
              rotateY={phoneRotY}
              rotateX={phoneRotX}
              cameraDrift={1}
            >
              {/* Isi Layar HP: Browser Bar + Website Kenangan Premium TRUELOVE */}
              <AbsoluteFill
                style={{
                  background:
                    "linear-gradient(180deg, #120B19 0%, #1C1023 48%, #0E0814 100%)",
                  padding: "64px 26px 26px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 18,
                  color: colors.softRosePearl,
                }}
              >
                {/* Mobile Browser URL Bar */}
                <div
                  style={{
                    padding: "11px 18px",
                    borderRadius: 999,
                    backgroundColor: "rgba(255, 255, 255, 0.08)",
                    border: `1px solid ${hexToRgba(colors.champagneGold, 0.35)}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    fontSize: 18,
                    fontWeight: 700,
                    color: colors.champagneGold,
                  }}
                >
                  <span>🔒</span>
                  <span>{customSlug}</span>
                </div>

                {/* LuxuryMusicPill Aktif */}
                <div style={{ display: "flex", justifyContent: "center" }}>
                  <LuxuryMusicPill
                    songTitle={parsedSongTitle}
                    artistName={parsedSongArtist}
                    startFrame={musicPillStart}
                    compact
                  />
                </div>

                {/* Milestone Badge & Judul Website Editorial */}
                <div style={{ textAlign: "center", marginTop: 4 }}>
                  <div
                    style={{
                      display: "inline-block",
                      padding: "6px 18px",
                      borderRadius: 999,
                      backgroundColor: hexToRgba(colors.champagneGold, 0.16),
                      border: `1px solid ${hexToRgba(colors.champagneGold, 0.48)}`,
                      fontSize: 16,
                      fontWeight: 700,
                      letterSpacing: "0.14em",
                      color: colors.champagneGold,
                      textTransform: "uppercase",
                      marginBottom: 10,
                    }}
                  >
                    ✦ {milestoneBadge}
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.editorialSerif,
                      fontSize: 44,
                      fontWeight: 700,
                      lineHeight: 1.15,
                      color: colors.softRosePearl,
                    }}
                  >
                    {websiteTitle}
                  </div>
                </div>

                {/* Kartu Surat Romantis */}
                <div
                  style={{
                    padding: "20px 22px",
                    borderRadius: 22,
                    background:
                      "linear-gradient(145deg, rgba(247, 234, 235, 0.1) 0%, rgba(230, 199, 139, 0.08) 100%)",
                    border: `1px solid ${hexToRgba(colors.champagneGold, 0.36)}`,
                    fontFamily: fonts.editorialSerif,
                    fontSize: 22,
                    lineHeight: 1.48,
                    fontStyle: "italic",
                    color: colors.softRosePearl,
                    textAlign: "center",
                  }}
                >
                  “{letterQuote}”
                </div>

                {/* Galeri Polaroid Interaktif (berubah highlight saat TapRippleCursor mengetuk di frame 478) */}
                <div
                  style={{
                    position: "relative",
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                    transform: `scale(${galleryCardPress.toFixed(4)})`,
                  }}
                >
                  {/* Spotlight Polaroid Utama */}
                  <div
                    style={{
                      position: "relative",
                      flex: 1,
                      padding: "12px 12px 26px",
                      borderRadius: 18,
                      backgroundColor: "#FBF5F2",
                      boxShadow: "0 16px 38px rgba(0, 0, 0, 0.55)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        height: "100%",
                        borderRadius: 10,
                        overflow: "hidden",
                        backgroundColor: "#140D1A",
                      }}
                    >
                      {/* Foto Sebelum Tap (photo1) */}
                      <AbsoluteFill
                        style={{
                          opacity: interpolate(gallerySwapSpring, [0, 1], [1, 0]),
                          transform: `scale(${interpolate(gallerySwapSpring, [0, 1], [1, 1.08]).toFixed(4)})`,
                        }}
                      >
                        {photo1Src ? (
                          <Img
                            src={photo1Src}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <LuxuryPhotoArt variant={0} />
                        )}
                      </AbsoluteFill>
                      {/* Foto Sesudah Tap (photo2 -> highlight interaktif) */}
                      <AbsoluteFill
                        style={{
                          opacity: interpolate(gallerySwapSpring, [0, 1], [0, 1]),
                          transform: `scale(${interpolate(gallerySwapSpring, [0, 1], [1.08, 1]).toFixed(4)})`,
                        }}
                      >
                        {photo2Src ? (
                          <Img
                            src={photo2Src}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <LuxuryPhotoArt variant={1} />
                        )}
                      </AbsoluteFill>
                      {/* Kilau Emas Menyapu saat Berganti Foto */}
                      {frame >= galleryTapFrame && frame <= galleryTapFrame + 38 && (
                        <div
                          style={{
                            position: "absolute",
                            top: -40,
                            bottom: -40,
                            left: galleryShineX,
                            width: 110,
                            transform: "skewX(-20deg)",
                            background:
                              "linear-gradient(90deg, transparent, rgba(255, 244, 212, 0.55), transparent)",
                          }}
                        />
                      )}
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        fontSize: 15,
                        fontWeight: 700,
                        color: "#3A2936",
                      }}
                    >
                      <span>
                        {gallerySwapSpring > 0.5
                          ? "Kenangan #02 · Kopi Sudut Kota"
                          : "Kenangan #01 · Awal Cerita"}
                      </span>
                      <span style={{ color: "#9C7329" }}>
                        {gallerySwapSpring > 0.5 ? "● ○ ●" : "● ● ○"}
                      </span>
                    </div>
                  </div>

                  {/* Strip 2 Thumbnail Polaroid Mini (photo2 & photo3) */}
                  <div style={{ display: "flex", gap: 12, height: 146 }}>
                    <div
                      style={{
                        flex: 1,
                        padding: 8,
                        borderRadius: 14,
                        backgroundColor: "#FBF5F2",
                        border:
                          gallerySwapSpring > 0.5
                            ? `2.5px solid ${colors.champagneGold}`
                            : "2px solid transparent",
                      }}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          borderRadius: 8,
                          overflow: "hidden",
                        }}
                      >
                        {photo2Src ? (
                          <Img
                            src={photo2Src}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <LuxuryPhotoArt variant={1} />
                        )}
                      </div>
                    </div>
                    <div
                      style={{
                        flex: 1,
                        padding: 8,
                        borderRadius: 14,
                        backgroundColor: "#FBF5F2",
                      }}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          borderRadius: 8,
                          overflow: "hidden",
                        }}
                      >
                        {photo3Src ? (
                          <Img
                            src={photo3Src}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <LuxuryPhotoArt variant={2} />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </AbsoluteFill>
            </PhoneStage25D>
          </div>

          {/* TapRippleCursor Mengetuk Galeri di Dalam Layar HP */}
          <TapRippleCursor
            fromX={740}
            fromY={1520}
            targetX={560}
            targetY={1180}
            moveStartFrame={galleryCursorMoveStart}
            tapFrame={galleryTapFrame}
            fadeOutAfterTapFrames={30}
            rippleColor={colors.champagneGold}
          />

          {/* 3 Pill Keunggulan Bertahap (aman di bawah zona atas 140px & jauh dari EditorialCaptionBar) */}
          {frame >= pillsShowFrom && pillsFadeOut > 0.01 && (
            <div
              style={{
                position: "absolute",
                top: 150,
                left: 64,
                right: 144,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 14,
                opacity: pillsFadeOut,
              }}
            >
              {FEATURE_PILLS.map((label, idx) => {
                const pillSpring = spring({
                  frame: Math.max(0, frame - (pill1Frame + idx * pillStep)),
                  fps,
                  config: { damping: 14, stiffness: 175 },
                });
                return (
                  <div
                    key={label}
                    style={{
                      padding: "16px 30px",
                      borderRadius: 999,
                      backgroundColor: "rgba(20, 15, 30, 0.88)",
                      border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.58)}`,
                      boxShadow: `0 14px 34px rgba(0, 0, 0, 0.45), 0 0 22px ${hexToRgba(colors.champagneGold, 0.16)}`,
                      fontSize: 25,
                      fontWeight: 700,
                      color: colors.softRosePearl,
                      opacity: interpolate(pillSpring, [0, 0.4, 1], [0, 1, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      }),
                      transform: `translateY(${interpolate(pillSpring, [0, 1], [32, 0]).toFixed(1)}px) scale(${interpolate(pillSpring, [0, 1], [0.88, 1]).toFixed(4)})`,
                    }}
                  >
                    <span style={{ color: colors.champagneGold, marginRight: 8 }}>
                      ✦
                    </span>
                    {label}
                  </div>
                );
              })}
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* =====================================================================
          BABAK 4 (act4SeqStart .. act4End): BRAND LOCKUP TRUELOVE SHIMMER & CTA
         ===================================================================== */}
      <Sequence
        from={act4SeqStart}
        durationInFrames={Math.max(120, act4End - act4SeqStart)}
        name="Babak 4 — Brand Lockup & CTA"
      >
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            padding: "140px 144px 440px",
            textAlign: "center",
            zIndex: 24,
          }}
        >
          {/* Garis Aksen Emas Simetris Terbuka di Tengah */}
          <div
            style={{
              width: Math.round(goldLineWidth),
              height: 3,
              borderRadius: 999,
              background: `linear-gradient(90deg, transparent, ${colors.champagneGold}, ${colors.softRosePearl}, ${colors.antiqueGold}, transparent)`,
              marginBottom: 42,
              opacity: interpolate(act4Local, [0, 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          />

          {/* Brand Lockup TRUELOVE dengan Sapuan Kilau Metalik Deterministik */}
          <div
            style={{
              opacity: interpolate(brandSpring, [0, 0.45, 1], [0, 1, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              transform: `translateY(${interpolate(brandSpring, [0, 1], [36, 0]).toFixed(1)}px) scale(${interpolate(brandSpring, [0, 1], [0.92, 1]).toFixed(4)})`,
              marginBottom: 14,
            }}
          >
            <div
              style={{
                fontFamily: fonts.editorialSerif,
                fontSize: 112,
                fontWeight: 700,
                letterSpacing: "0.14em",
                lineHeight: 1,
                backgroundImage: `linear-gradient(110deg, ${colors.antiqueGold} 0%, ${colors.champagneGold} ${Math.max(0, shimmerPos - 18)}%, #FFFFFF ${shimmerPos}%, ${colors.champagneGold} ${Math.min(100, shimmerPos + 18)}%, ${colors.antiqueGold} 100%)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                textShadow: `0 12px 46px ${hexToRgba(colors.champagneGold, 0.25)}`,
              }}
            >
              TRUELOVE
            </div>
            <div
              style={{
                marginTop: 14,
                fontFamily: fonts.cleanSans,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: "0.42em",
                color: colors.champagneGold,
                textTransform: "uppercase",
              }}
            >
              DIGITAL GIFT ATELIER
            </div>
          </div>

          {/* CTA Headline */}
          <div style={{ marginTop: 42, marginBottom: 38, width: "100%" }}>
            <KineticHeadline
              lines={ctaLines}
              startFrame={24}
              mode="line"
              staggerFrames={8}
              fontSize={52}
              lineHeight={1.22}
              accentWords={["foto", "ceritamu", "jam.", "jam"]}
              showAccentRule={false}
            />
          </div>

          {/* Pill URL Custom Slug */}
          <div
            style={{
              padding: "14px 34px",
              borderRadius: 999,
              backgroundColor: "rgba(22, 17, 31, 0.88)",
              border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.56)}`,
              fontFamily: fonts.cleanSans,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.05em",
              color: colors.champagneGold,
              marginBottom: 32,
              opacity: interpolate(slugPillSpring, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(slugPillSpring, [0, 1], [24, 0]).toFixed(1)}px)`,
            }}
          >
            ✦ {customSlug}
          </div>

          {/* Pill CTA Subtext */}
          <div
            style={{
              padding: "26px 52px",
              borderRadius: 999,
              background: `linear-gradient(135deg, ${colors.champagneGold} 0%, ${colors.antiqueGold} 100%)`,
              color: colors.deepMidnightVelvet,
              fontFamily: fonts.cleanSans,
              fontSize: 29,
              fontWeight: 800,
              letterSpacing: "0.01em",
              boxShadow: `0 22px 54px ${hexToRgba(colors.champagneGold, 0.42)}`,
              opacity: interpolate(ctaPillSpring, [0, 1], [0, 1]),
              transform: `scale(${(interpolate(ctaPillSpring, [0, 1], [0.86, 1]) * ctaPulse).toFixed(4)})`,
            }}
          >
            {ctaSubtext}
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* Auto-Captions Editorial Mewah sinkron jadwal VO berurutan (aman di bottom: 350px) */}
      <EditorialCaptionBar
        show={showCaptions !== false}
        bottomPx={350}
        acts={[
          {
            text: voAct1Text,
            startFrame: vo1Sched.fromFrame,
            durationFrames: vo1Sched.durationFrames,
            timing: voAct1Timing,
          },
          {
            text: voAct2Text,
            startFrame: vo2Sched.fromFrame,
            durationFrames: vo2Sched.durationFrames,
            timing: voAct2Timing,
          },
          {
            text: voAct3Text,
            startFrame: vo3Sched.fromFrame,
            durationFrames: vo3Sched.durationFrames,
            timing: voAct3Timing,
          },
          {
            text: voAct4Text,
            startFrame: vo4Sched.fromFrame,
            durationFrames: vo4Sched.durationFrames,
            timing: voAct4Timing,
          },
        ]}
      />
    </AbsoluteFill>
  );
};
