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
import defaultPovAct1Timing from "../../../../public/audio/vo/pov-wa-act1.json";
import defaultPovAct2Timing from "../../../../public/audio/vo/pov-wa-act2.json";
import defaultPovAct3Timing from "../../../../public/audio/vo/pov-wa-act3.json";
import defaultPovAct4Timing from "../../../../public/audio/vo/pov-wa-act4.json";
import { hexToRgba } from "../../../truelove/types";
import {
  computeSequentialVoSchedule,
  deriveVisualActBounds,
  EditorialCaptionBar,
  FloatingChatBubble,
  KineticHeadline,
  LuxuryAmbientBackdrop,
  LuxuryMusicPill,
  PhoneStage25D,
  SfxCue,
  TapRippleCursor,
  TRUELOVE_LUXURY_TOKENS,
  WhatsAppNotifCard,
  type SequentialVoScheduleResult,
  type VoSegmentTiming,
} from "../../motion";

const HQ_BRAND_PROPS_URL =
  "http://localhost:5173/api/local/video/brand-motion-props";

export type BrandVoVoiceId = "id-ID-GadisNeural" | "id-ID-ArdiNeural";

export type MidnightVowPovProps = {
  senderName: string;
  recipientName: string;
  customSlug: string;
  notifMessage: string;
  hookHeadline: string;
  letterQuote: string;
  milestoneBadge: string;
  songTitle: string;
  audioUrl: string;
  sfxVolume?: number;
  showCaptions?: boolean;
  photo1: string;
  photo2: string;
  photo3: string;
  replyBubble1: string;
  replyBubble2: string;
  replyBubble3: string;
  ctaHeadline: string;
  ctaSubtext: string;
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

export const DEFAULT_MIDNIGHT_VOW_PROPS: MidnightVowPovProps = {
  senderName: "Dimas",
  recipientName: "Nadia",
  customSlug: "truelove.id/w/dimas-nadia",
  notifMessage: "Aku bikin sesuatu khusus buat kamu. Buka ya 🤍",
  hookHeadline: "Satu link yang bikin dia nggak bisa tidur.",
  letterQuote:
    "Terima kasih sudah jadi rumah paling hangat selama ini. Setiap detik bersamamu selalu ingin aku simpan selamanya.",
  milestoneBadge: "730 Hari Bersama",
  songTitle: "Penjaga Hati — Nadhif Basalamah",
  audioUrl: "",
  sfxVolume: 0.45,
  showCaptions: true,
  photo1: "",
  photo2: "",
  photo3: "",
  replyBubble1: "Ya ampun kamu bikin ini sendiri?? 😭🤍",
  replyBubble2: "Lagunya pas banget, aku sampai baca ulang berkali-kali…",
  replyBubble3: "Ini kado paling niat yang pernah aku terima 🥹✨",
  ctaHeadline: "Cukup kirim foto & cerita, kami rakit jadi kenangan.",
  ctaSubtext: "Terima beres dalam hitungan jam • truelove.id",
  voVoice: "id-ID-GadisNeural",
  voPitch: "-4Hz",
  voRate: "-7%",
  voAct1Text:
    "Bayangin... pas jam dua belas malam, dia dapat satu link rahasia dari kamu.",
  voAct2Text:
    "Pas link-nya dibuka... lagu favorit kalian langsung mengalun pelan. Ada surat dari kamu, dan foto-foto kenangan kalian berdua.",
  voAct3Text:
    "Bukan cuma chat biasa... tapi kejutan kecil yang bikin dia senyum, bahkan terharu pas bacanya.",
  voAct4Text:
    "Kamu cukup kirim foto sama ceritanya aja... sisanya, biar kami yang rakit jadi hadiah spesial. Yuk, buat sekarang di TRUELOVE.",
  voAct1Url: "audio/vo/pov-wa-act1.mp3",
  voAct2Url: "audio/vo/pov-wa-act2.mp3",
  voAct3Url: "audio/vo/pov-wa-act3.mp3",
  voAct4Url: "audio/vo/pov-wa-act4.mp3",
  voAct1DurationSec: Number(((defaultPovAct1Timing.durationMs || 4500) / 1000).toFixed(2)),
  voAct2DurationSec: Number(((defaultPovAct2Timing.durationMs || 6800) / 1000).toFixed(2)),
  voAct3DurationSec: Number(((defaultPovAct3Timing.durationMs || 5800) / 1000).toFixed(2)),
  voAct4DurationSec: Number(((defaultPovAct4Timing.durationMs || 5600) / 1000).toFixed(2)),
  voAct1Timing: defaultPovAct1Timing as VoSegmentTiming,
  voAct2Timing: defaultPovAct2Timing as VoSegmentTiming,
  voAct3Timing: defaultPovAct3Timing as VoSegmentTiming,
  voAct4Timing: defaultPovAct4Timing as VoSegmentTiming,
};

/** Jadwal VO berurutan anti-tabrakan (dipakai bersama oleh komponen & Root calculateMetadata) */
export function computeMidnightVowVoSchedule(
  props: Partial<MidnightVowPovProps>,
  fps = 30
): SequentialVoScheduleResult {
  const merged = { ...DEFAULT_MIDNIGHT_VOW_PROPS, ...props };
  return computeSequentialVoSchedule(
    [
      {
        idealFromFrame: 12,
        timing: merged.voAct1Timing,
        fallbackDurationFrames: Math.round((merged.voAct1DurationSec ?? 4.5) * fps),
        hasAudio: Boolean((merged.voAct1Url ?? "").trim()),
      },
      {
        idealFromFrame: 174,
        timing: merged.voAct2Timing,
        fallbackDurationFrames: Math.round((merged.voAct2DurationSec ?? 6.8) * fps),
        hasAudio: Boolean((merged.voAct2Url ?? "").trim()),
      },
      {
        idealFromFrame: 435,
        timing: merged.voAct3Timing,
        fallbackDurationFrames: Math.round((merged.voAct3DurationSec ?? 5.8) * fps),
        hasAudio: Boolean((merged.voAct3Url ?? "").trim()),
      },
      {
        idealFromFrame: 654,
        timing: merged.voAct4Timing,
        fallbackDurationFrames: Math.round((merged.voAct4DurationSec ?? 5.6) * fps),
        hasAudio: Boolean((merged.voAct4Url ?? "").trim()),
      },
    ],
    fps,
    15
  );
}

/** Resolve URL HTTP(S) atau path lokal di public/ via staticFile() dengan dukungan aman cache-buster (?t=...) */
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

/** Hitung amplop ducking halus [0..1] saat klip voiceover aktif di rentang [startFrame, endFrame] */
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

/** Pecah headline panjang menjadi 2-3 baris editorial yang seimbang */
function splitEditorialLines(text: string, maxChars = 22): string[] {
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

/** Fallback ilustrasi kenangan mewah gradien emas-mawar (anti broken-image saat photo1/2/3 kosong) */
const MemoryFallbackArt: React.FC<{ variant: 0 | 1 | 2 }> = ({ variant }) => {
  if (variant === 0) {
    return (
      <svg viewBox="0 0 360 270" width="100%" height="100%" style={{ display: "block" }}>
        <defs>
          <linearGradient id="mv-art0" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1B0E1D" />
            <stop offset="48%" stopColor="#5C2438" />
            <stop offset="84%" stopColor="#C59B48" />
            <stop offset="100%" stopColor="#F7EAEB" />
          </linearGradient>
          <radialGradient id="mv-sun0" cx="52%" cy="62%" r="44%">
            <stop offset="0%" stopColor="#FFF4D4" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#E6C78B" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#E6C78B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="270" fill="url(#mv-art0)" />
        <rect width="360" height="270" fill="url(#mv-sun0)" />
        <circle cx="88" cy="64" r="24" fill="#F7EAEB" opacity="0.16" />
        <circle cx="288" cy="76" r="18" fill="#E6C78B" opacity="0.22" />
        <path
          d="M0 270 L0 198 Q95 162 180 184 T360 174 L360 270 Z"
          fill="#120914"
          opacity="0.92"
        />
        <circle cx="168" cy="172" r="12" fill="#0B070E" />
        <circle cx="192" cy="176" r="11" fill="#0B070E" />
        <path
          d="M148 270 C150 206 158 192 170 192 C178 192 182 197 192 194 C204 192 212 208 214 270 Z"
          fill="#0B070E"
        />
      </svg>
    );
  }

  if (variant === 1) {
    return (
      <svg viewBox="0 0 360 270" width="100%" height="100%" style={{ display: "block" }}>
        <defs>
          <linearGradient id="mv-art1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0C0814" />
            <stop offset="54%" stopColor="#2A152C" />
            <stop offset="100%" stopColor="#6D3244" />
          </linearGradient>
          <radialGradient id="mv-glow1" cx="50%" cy="48%" r="48%">
            <stop offset="0%" stopColor="#E6C78B" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#C59B48" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#09070C" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="270" fill="url(#mv-art1)" />
        <rect width="360" height="270" fill="url(#mv-glow1)" />
        <circle cx="278" cy="58" r="22" fill="#F7EAEB" opacity="0.88" />
        <circle cx="288" cy="52" r="19" fill="#1E1023" />
        {[
          [56, 48, 2.2],
          [112, 34, 1.8],
          [178, 52, 2.4],
          [228, 38, 1.7],
          [82, 108, 1.6],
          [318, 114, 2.0],
        ].map(([cx, cy, r], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={r} fill="#F7EAEB" opacity="0.82" />
        ))}
        <rect
          x="74"
          y="108"
          width="212"
          height="108"
          rx="14"
          fill="#160D1C"
          stroke="#E6C78B"
          strokeWidth="2"
        />
        <polygon points="180,114 86,204 274,204" fill="#E6C78B" opacity="0.14" />
        <path
          d="M180 180 C180 180 150 162 150 146 C150 137 158 131 166 131 C172 131 177 135 180 140 C183 135 188 131 194 131 C202 131 210 137 210 146 C210 162 180 180 180 180 Z"
          fill="#E6C78B"
          opacity="0.92"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 270" width="100%" height="100%" style={{ display: "block" }}>
      <defs>
        <linearGradient id="mv-art2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A0E1B" />
          <stop offset="48%" stopColor="#61283B" />
          <stop offset="82%" stopColor="#B88754" />
          <stop offset="100%" stopColor="#160C14" />
        </linearGradient>
        <radialGradient id="mv-halo2" cx="50%" cy="50%" r="46%">
          <stop offset="0%" stopColor="#F7EAEB" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#E6C78B" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#09070C" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="270" fill="url(#mv-art2)" />
      <rect width="360" height="270" fill="url(#mv-halo2)" />
      <circle cx="162" cy="128" r="36" fill="none" stroke="#F7EAEB" strokeWidth="4" opacity="0.9" />
      <circle cx="198" cy="128" r="36" fill="none" stroke="#E6C78B" strokeWidth="4" opacity="0.95" />
      <path
        d="M180 56 L183 68 L195 71 L183 74 L180 86 L177 74 L165 71 L177 68 Z"
        fill="#F7EAEB"
        opacity="0.94"
      />
      <line x1="114" y1="208" x2="246" y2="208" stroke="#E6C78B" strokeWidth="2" opacity="0.55" />
      <line x1="142" y1="222" x2="218" y2="222" stroke="#F7EAEB" strokeWidth="1.5" opacity="0.4" />
    </svg>
  );
};

const PolaroidFrame: React.FC<{
  photoUrl?: string;
  caption: string;
  fallbackVariant: 0 | 1 | 2;
  rotateDeg: number;
  enterProgress: number;
  parallaxY: number;
}> = ({
  photoUrl,
  caption,
  fallbackVariant,
  rotateDeg,
  enterProgress,
  parallaxY,
}) => {
  const { colors, fonts } = TRUELOVE_LUXURY_TOKENS;
  const resolved = resolveMediaSrc(photoUrl);

  return (
    <div
      style={{
        width: 246,
        padding: "10px 10px 22px",
        borderRadius: 14,
        backgroundColor: "#FBF5F2",
        boxShadow:
          "0 18px 42px rgba(0, 0, 0, 0.56), 0 0 0 1px rgba(230, 199, 139, 0.45)",
        opacity: interpolate(enterProgress, [0, 0.4, 1], [0, 1, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        transform: `translateY(${(interpolate(enterProgress, [0, 1], [64, 0]) + parallaxY).toFixed(1)}px) rotate(${rotateDeg.toFixed(2)}deg) scale(${interpolate(enterProgress, [0, 1], [0.86, 1]).toFixed(4)})`,
      }}
    >
      <div
        style={{
          width: "100%",
          height: 170,
          borderRadius: 8,
          overflow: "hidden",
          backgroundColor: colors.velvetSurface,
        }}
      >
        {resolved ? (
          <Img
            src={resolved}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <MemoryFallbackArt variant={fallbackVariant} />
        )}
      </div>
      <div
        style={{
          marginTop: 10,
          textAlign: "center",
          fontFamily: fonts.editorialSerif,
          fontSize: 17,
          fontStyle: "italic",
          fontWeight: 700,
          color: "#221723",
          letterSpacing: "0.01em",
        }}
      >
        {caption}
      </div>
    </div>
  );
};

/**
 * Brand Motion 01 — "Midnight Vow POV" (id: "brand-motion-pov-wa")
 * Durasi: 28 detik (840 frames @ 30fps) · Resolusi 1080×1920 (9:16)
 * Koreografi 4 Babak:
 * - Babak 1 (0-165): Hook Lock-Screen 23:59 + WhatsAppNotifCard + TapRippleCursor -> Zoom & Flash
 * - Babak 2 (150-435): Segel Amplop Velvet + Tap Segel Lilin + LuxuryMusicPill + Surat & 3 Polaroid Parallax
 * - Babak 3 (420-660): PhoneStage25D geser miring kiri + Milestone Badge + 3 FloatingChatBubble (465, 515, 565)
 * - Babak 4 (645-840): HP mundur bokeh + Garis Emas + Brand Lockup TRUELOVE shimmer + CTA
 */
export const MidnightVowPov: React.FC<MidnightVowPovProps> = (props) => {
  const {
    senderName,
    recipientName,
    customSlug,
    notifMessage,
    hookHeadline,
    letterQuote,
    milestoneBadge,
    songTitle,
    audioUrl,
    sfxVolume,
    showCaptions,
    photo1,
    photo2,
    photo3,
    replyBubble1,
    replyBubble2,
    replyBubble3,
    ctaHeadline,
    ctaSubtext,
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
  } = { ...DEFAULT_MIDNIGHT_VOW_PROPS, ...props };

  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { colors, fonts } = TRUELOVE_LUXURY_TOKENS;

  // Sinkronisasi 2 arah opsional dengan HQ Workspace saat edit props di Remotion Studio (!isRendering)
  const syncablePayload = useMemo(
    () =>
      JSON.stringify({
        senderName,
        recipientName,
        customSlug,
        notifMessage,
        hookHeadline,
        letterQuote,
        milestoneBadge,
        songTitle,
        audioUrl,
        sfxVolume,
        showCaptions,
        photo1,
        photo2,
        photo3,
        replyBubble1,
        replyBubble2,
        replyBubble3,
        ctaHeadline,
        ctaSubtext,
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
      senderName,
      recipientName,
      customSlug,
      notifMessage,
      hookHeadline,
      letterQuote,
      milestoneBadge,
      songTitle,
      audioUrl,
      sfxVolume,
      showCaptions,
      photo1,
      photo2,
      photo3,
      replyBubble1,
      replyBubble2,
      replyBubble3,
      ctaHeadline,
      ctaSubtext,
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
        /* abaikan jika HQ Workspace sedang tidak menyala */
      });
    }, 900);

    return () => clearTimeout(timer);
  }, [syncablePayload]);

  // Pisahkan judul lagu & artis bila memakai pemisah "—" atau "-"
  const [parsedSongTitle, parsedSongArtist] = useMemo(() => {
    const parts = songTitle.split(/\s*[—–-]\s*/);
    if (parts.length >= 2) {
      return [parts[0].trim(), parts.slice(1).join(" — ").trim()];
    }
    return [songTitle.trim() || "Penjaga Hati", `Untuk ${recipientName}`];
  }, [songTitle, recipientName]);

  const hookLines = useMemo(() => splitEditorialLines(hookHeadline, 22), [hookHeadline]);
  const ctaLines = useMemo(() => splitEditorialLines(ctaHeadline, 26), [ctaHeadline]);

  const trimmedAudioUrl = (audioUrl ?? "").trim();
  const voAct1Src = resolveMediaSrc(voAct1Url);
  const voAct2Src = resolveMediaSrc(voAct2Url);
  const voAct3Src = resolveMediaSrc(voAct3Url);
  const voAct4Src = resolveMediaSrc(voAct4Url);
  const hasAnyVo = Boolean(voAct1Src || voAct2Src || voAct3Src || voAct4Src);

  // Jadwal VO berurutan anti-tabrakan (sumber tunggal batas visual, Audio, EditorialCaptionBar, SFX & Auto-Ducking)
  const voSchedule = useMemo(
    () =>
      computeMidnightVowVoSchedule(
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

  const {
    act1End,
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

  // ==================== BABAK 1 (0 - act1End) ====================
  const act1TapFrame = Math.max(60, act1End - 28);
  const act1Exit = interpolate(frame, [Math.max(40, act1End - 22), act1End], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const act1Zoom = interpolate(frame, [Math.max(36, act1End - 26), act1End], [1, 1.24], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  // Press scale pada kartu WA saat TapRippleCursor menekan di act1TapFrame
  const act1NotifPress = interpolate(
    frame,
    [act1TapFrame - 2, act1TapFrame + 2, act1TapFrame + 8],
    [1, 0.94, 1.02],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  // Kilau cahaya hangat transisi Babak 1 -> Babak 2
  const transition12Flash = interpolate(
    frame,
    [act1End - 22, act1End - 10, act1End + 4],
    [0, 0.72, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    }
  );

  // ==================== BABAK 2 -> 3 -> 4 (berbasis act2Start, act3Start, act4Start) ====================
  const act2StageStart = Math.max(0, act2Start - 16);
  const act2Enter = interpolate(frame, [act2StageStart, act2StageStart + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  // Segel lilin diketuk di awal Babak 2 -> terbuka ke surat & 3 polaroid proporsional terhadap act2Duration
  const sealTapFrame = act2Start + Math.min(34, Math.max(18, Math.round(act2Duration * 0.14)));
  const musicPillStart = sealTapFrame + 14;
  const letterStartFrame = sealTapFrame + 24;
  const act2ContentSpan = Math.max(60, act2End - letterStartFrame);
  const polaroid1Frame = letterStartFrame + Math.round(act2ContentSpan * 0.16);
  const polaroid2Frame = letterStartFrame + Math.round(act2ContentSpan * 0.42);
  const polaroid3Frame = letterStartFrame + Math.round(act2ContentSpan * 0.68);

  const sealOpenProgress = spring({
    frame: Math.max(0, frame - sealTapFrame),
    fps,
    config: { damping: 15, stiffness: 130, mass: 0.9 },
  });
  const sealBurstOpacity = interpolate(
    frame,
    [sealTapFrame - 2, sealTapFrame + 8, sealTapFrame + 28],
    [0, 0.9, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const envelopeFadeOut = interpolate(
    frame,
    [sealTapFrame + 14, sealTapFrame + 32],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const letterEnter = spring({
    frame: Math.max(0, frame - letterStartFrame),
    fps,
    config: { damping: 16, stiffness: 140 },
  });
  const polaroid1Spring = spring({
    frame: Math.max(0, frame - polaroid1Frame),
    fps,
    config: { damping: 15, stiffness: 145 },
  });
  const polaroid2Spring = spring({
    frame: Math.max(0, frame - polaroid2Frame),
    fps,
    config: { damping: 15, stiffness: 145 },
  });
  const polaroid3Spring = spring({
    frame: Math.max(0, frame - polaroid3Frame),
    fps,
    config: { damping: 15, stiffness: 145 },
  });

  // Kamera push-in halus sepanjang Babak 2
  const act2PushIn = interpolate(frame, [sealTapFrame + 16, act2End], [1, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });

  // Babak 3 (act3Start -> act3End): HP bergeser miring 2.5D ke kiri + 3 bubble chat
  const bubble1Frame = act3Start + Math.round(act3Duration * 0.16);
  const bubble2Frame = act3Start + Math.round(act3Duration * 0.4);
  const bubble3Frame = act3Start + Math.round(act3Duration * 0.64);
  const act3QuoteFrame = act3Start + Math.round(act3Duration * 0.72);
  const act4SeqStart = Math.max(0, act4Start - 10);

  const toAct3 = spring({
    frame: Math.max(0, frame - act3Start),
    fps,
    config: { damping: 18, stiffness: 110, mass: 1.0 },
  });
  // Babak 4 (act4Start -> act4End): HP mundur & memudar ke kedalaman bokeh gelap
  const toAct4 = interpolate(frame, [act4SeqStart, act4SeqStart + 46], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const stagePhoneX = interpolate(toAct3, [0, 1], [0, -238]) * (1 - toAct4 * 0.25);
  const stagePhoneY =
    interpolate(toAct3, [0, 1], [115, 25]) + interpolate(toAct4, [0, 1], [0, 110]);
  const stagePhoneScale =
    act2PushIn *
    interpolate(toAct3, [0, 1], [1, 0.78]) *
    interpolate(toAct4, [0, 1], [1, 0.62]);
  const stagePhoneOpacity = act2Enter * (1 - toAct4);
  const stagePhoneRotY = interpolate(toAct3, [0, 1], [-6, 15]);
  const stagePhoneRotX = interpolate(toAct3, [0, 1], [4, 7]);

  // Music Pill fade-out halus saat transisi ke Babak 3
  const musicPillOpacity = interpolate(frame, [act3Start - 6, act3Start + 18], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Babak 3: Milestone badge & teks aksen editorial
  const milestoneSpring = spring({
    frame: Math.max(0, frame - (act3Start + 14)),
    fps,
    config: { damping: 14, stiffness: 165 },
  });
  const act3CaptionSpring = spring({
    frame: Math.max(0, frame - act3QuoteFrame),
    fps,
    config: { damping: 16, stiffness: 145 },
  });
  const act3FadeOut = interpolate(frame, [act3End - 18, act3End + 8], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Babak 4 (act4Start -> act4End): frame lokal relatif terhadap act4Start
  const act4Local = Math.max(0, frame - act4Start);
  const goldLineWidth = interpolate(act4Local, [0, 26], [0, 260], {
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
    [14, Math.max(60, Math.round(act4Duration * 0.42)), Math.max(100, Math.round(act4Duration * 0.7)), Math.max(140, act4Duration - 10)],
    [-40, 140, -40, 140],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const slugBadgeSpring = spring({
    frame: Math.max(0, act4Local - 44),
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

      {/* 4 Track Audio Voiceover AI (Edge-TTS) Berurutan Anti-Tabrakan */}
      {voAct1Src.length > 0 && (
        <Sequence
          from={vo1Sched.fromFrame}
          durationInFrames={vo1Sched.durationFrames}
          name="VO Babak 1 — Hook"
        >
          <Audio src={voAct1Src} volume={1} />
        </Sequence>
      )}
      {voAct2Src.length > 0 && (
        <Sequence
          from={vo2Sched.fromFrame}
          durationInFrames={vo2Sched.durationFrames}
          name="VO Babak 2 — Surat & Polaroid"
        >
          <Audio src={voAct2Src} volume={1} />
        </Sequence>
      )}
      {voAct3Src.length > 0 && (
        <Sequence
          from={vo3Sched.fromFrame}
          durationInFrames={vo3Sched.durationFrames}
          name="VO Babak 3 — Reaksi Chat"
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

      {/* Organic Foley SFX + Progressive playbackRate Staircase (100% tersinkron ke jadwal babak) */}
      {(() => {
        const sfxVol = typeof sfxVolume === "number" && Number.isFinite(sfxVolume) ? sfxVolume : 0.45;
        if (sfxVol <= 0) return null;
        return (
          <>
            {/* Babak 1: Getar meja HP + lonceng WA 23:59, lalu tap-click saat diklik */}
            <SfxCue name="phone-vibrate" frame={20} volume={sfxVol * 0.85} />
            <SfxCue name="notif-chime" frame={24} volume={sfxVol} />
            <SfxCue name="tap-click" frame={act1TapFrame} volume={sfxVol} />
            {/* Transisi kamera ke Babak 2 */}
            <SfxCue name="whoosh-transition" frame={Math.max(0, act1End - 18)} volume={sfxVol * 0.85} />
            {/* Babak 2: Tap segel -> desis amplop kertas + bass-drop-shimmer -> 3 jepretan kamera polaroid */}
            <SfxCue name="tap-click" frame={sealTapFrame} volume={sfxVol} />
            <SfxCue name="paper-envelope" frame={sealTapFrame + 2} volume={sfxVol * 0.95} />
            <SfxCue name="bass-drop-shimmer" frame={sealTapFrame + 4} volume={sfxVol * 0.92} />
            <SfxCue name="camera-shutter" frame={polaroid1Frame} volume={sfxVol * 0.88} playbackRate={0.95} />
            <SfxCue name="camera-shutter" frame={polaroid2Frame} volume={sfxVol * 0.88} playbackRate={1.02} />
            <SfxCue name="camera-shutter" frame={polaroid3Frame} volume={sfxVol * 0.88} playbackRate={1.09} />
            {/* Transisi kamera ke Babak 3 & 3 bubble balasan chat naik bertahap */}
            <SfxCue name="whoosh-transition" frame={act3Start} volume={sfxVol * 0.85} />
            <SfxCue name="pop-card" frame={bubble1Frame} volume={sfxVol * 0.9} playbackRate={0.94} />
            <SfxCue name="pop-card" frame={bubble2Frame} volume={sfxVol * 0.9} playbackRate={1.01} />
            <SfxCue name="pop-card" frame={bubble3Frame} volume={sfxVol * 0.9} playbackRate={1.08} />
            {/* Transisi ke Babak 4 & bass-drop-shimmer Brand Lockup TRUELOVE */}
            <SfxCue name="whoosh-transition" frame={act4SeqStart} volume={sfxVol * 0.85} />
            <SfxCue name="bass-drop-shimmer" frame={act4Start + 10} volume={sfxVol * 0.95} />
          </>
        );
      })()}

      {/* Latar Deep Midnight Velvet + Ambient Golden Bokeh */}
      <LuxuryAmbientBackdrop showBokeh vignetteStrength={0.68} />

      {/* =====================================================================
          BABAK 1 (0 - act1End): HOOK LOCK-SCREEN 23:59 + WHATSAPP NOTIF + TAP
         ===================================================================== */}
      <Sequence from={0} durationInFrames={act1End} name="Babak 1 — Hook Lock-Screen 23:59">
        <AbsoluteFill
          style={{
            alignItems: "center",
            opacity: act1Exit,
            transform: `scale(${act1Zoom.toFixed(4)})`,
          }}
        >
          {/* Headline Editorial Serif di Atas (aman di bawah 140px zona atas TikTok/Reels) */}
          <div
            style={{
              position: "absolute",
              top: 148,
              left: 96,
              right: 146,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <KineticHeadline
              lines={hookLines}
              startFrame={6}
              mode="line"
              staggerFrames={8}
              fontSize={72}
              accentWords={["link", "tidur", "dia", "truelove"]}
              showAccentRule
            />
          </div>

          {/* PhoneStage25D Lock-Screen 23:59 */}
          <div
            style={{
              position: "absolute",
              top: 475,
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <PhoneStage25D
              startFrame={10}
              width={560}
              height={1140}
              rotateX={5}
              rotateY={-8}
              cameraDrift={0.9}
            >
              {/* Wallpaper Velvet di dalam Layar HP */}
              <AbsoluteFill
                style={{
                  background: `radial-gradient(circle at 50% 28%, ${hexToRgba(colors.champagneGold, 0.22)} 0%, #1C1022 44%, #09070C 100%)`,
                  padding: "92px 24px 48px",
                  alignItems: "center",
                  justifyContent: "flex-start",
                }}
              >
                {/* Skala presisi agar WhatsAppNotifCard (jam 23:59 + preview link) pas di layar HP */}
                <div
                  style={{
                    width: 840,
                    transformOrigin: "top center",
                    transform: `scale(${(0.58 * act1NotifPress).toFixed(4)})`,
                  }}
                >
                  <WhatsAppNotifCard
                    senderName={senderName}
                    messagePreview={notifMessage}
                    linkPreview={customSlug}
                    linkTitle={`Khusus Untuk ${recipientName}`}
                    timeLabel="23:59"
                    dateLabel="Malam Ini • Pukul 23:59"
                    showLockScreenClock
                    startFrame={22}
                  />
                </div>

                {/* Indikator Geser Bawah Lock-Screen */}
                <div
                  style={{
                    position: "absolute",
                    bottom: 24,
                    width: 150,
                    height: 6,
                    borderRadius: 999,
                    backgroundColor: "rgba(247, 234, 235, 0.34)",
                  }}
                />
              </AbsoluteFill>
            </PhoneStage25D>
          </div>

          {/* TapRippleCursor mengetuk notifikasi WA */}
          <TapRippleCursor
            fromX={840}
            fromY={1420}
            targetX={555}
            targetY={948}
            moveStartFrame={Math.max(30, act1TapFrame - 20)}
            tapFrame={act1TapFrame}
            fadeOutAfterTapFrames={24}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Kilau Cahaya Hangat Transisi Babak 1 -> Babak 2 */}
      {transition12Flash > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(circle at 50% 52%, ${hexToRgba(colors.softRosePearl, 0.9)} 0%, ${hexToRgba(colors.champagneGold, 0.65)} 38%, transparent 78%)`,
            opacity: transition12Flash,
            mixBlendMode: "screen",
            zIndex: 25,
          }}
        />
      )}

      {/* =====================================================================
          BABAK 2 & 3 SHARED STAGE (act2StageStart - act4Start):
          HP 2.5D Amplop Segel -> Surat & 3 Polaroid -> Geser Kiri + Reaksi WA
         ===================================================================== */}
      {frame >= act2StageStart && stagePhoneOpacity > 0.005 && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          {/* LuxuryMusicPill di bagian atas selama Babak 2 */}
          {frame >= musicPillStart && musicPillOpacity > 0.01 && (
            <div
              style={{
                position: "absolute",
                top: 108,
                left: 0,
                right: 0,
                display: "flex",
                justifyContent: "center",
                opacity: musicPillOpacity,
                zIndex: 16,
              }}
            >
              <LuxuryMusicPill
                songTitle={parsedSongTitle}
                artistName={parsedSongArtist}
                startFrame={musicPillStart}
                bpm={92}
                barCount={11}
              />
            </div>
          )}

          {/* PhoneStage25D Utama untuk Babak 2 & Babak 3 */}
          <div
            style={{
              position: "relative",
              transform: `translate(${stagePhoneX.toFixed(1)}px, ${stagePhoneY.toFixed(1)}px) scale(${stagePhoneScale.toFixed(4)})`,
              opacity: stagePhoneOpacity,
              zIndex: 10,
            }}
          >
            <PhoneStage25D
              startFrame={act2StageStart}
              width={560}
              height={1140}
              rotateX={stagePhoneRotX}
              rotateY={stagePhoneRotY}
              cameraDrift={frame < act3Start ? 0.75 : 0.45}
            >
              <AbsoluteFill
                style={{
                  background:
                    "linear-gradient(170deg, #1E0F21 0%, #100913 55%, #1A0D18 100%)",
                  overflow: "hidden",
                }}
              >
                {/* KONTEN DALAM HP — KARTU SURAT & 3 POLAROID PARALLAX (muncul saat segel terbuka) */}
                {frame >= sealTapFrame + 4 && (
                  <AbsoluteFill
                    style={{
                      padding: "74px 26px 36px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 20,
                      opacity: interpolate(letterEnter, [0, 0.5, 1], [0, 1, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      }),
                    }}
                  >
                    {/* Header Kecil Untuk Penerima */}
                    <div style={{ textAlign: "center" }}>
                      <div
                        style={{
                          fontFamily: fonts.cleanSans,
                          fontSize: 13,
                          fontWeight: 700,
                          letterSpacing: "0.28em",
                          color: colors.champagneGold,
                          textTransform: "uppercase",
                        }}
                      >
                        FOR {recipientName.toUpperCase()}
                      </div>
                      <div
                        style={{
                          marginTop: 4,
                          fontFamily: fonts.editorialSerif,
                          fontSize: 30,
                          fontWeight: 700,
                          fontStyle: "italic",
                          color: colors.softRosePearl,
                        }}
                      >
                        Midnight Vow
                      </div>
                    </div>

                    {/* Kartu Surat Romantis */}
                    <div
                      style={{
                        width: "100%",
                        padding: "22px 24px",
                        borderRadius: 22,
                        background:
                          "linear-gradient(155deg, rgba(38, 22, 42, 0.9) 0%, rgba(18, 12, 24, 0.94) 100%)",
                        border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.48)}`,
                        boxShadow: "0 18px 40px rgba(0, 0, 0, 0.45)",
                        transform: `translateY(${interpolate(letterEnter, [0, 1], [34, 0]).toFixed(1)}px)`,
                      }}
                    >
                      <div
                        style={{
                          fontFamily: fonts.editorialSerif,
                          fontSize: 23,
                          fontStyle: "italic",
                          lineHeight: 1.48,
                          color: colors.softRosePearl,
                          textAlign: "center",
                        }}
                      >
                        “{letterQuote}”
                      </div>
                      <div
                        style={{
                          marginTop: 12,
                          textAlign: "right",
                          fontFamily: fonts.cleanSans,
                          fontSize: 15,
                          fontWeight: 700,
                          letterSpacing: "0.08em",
                          color: colors.champagneGold,
                        }}
                      >
                        — {senderName} 🤍
                      </div>
                    </div>

                    {/* 3 Frame Foto Polaroid dengan Parallax Halus */}
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        flex: 1,
                        marginTop: 6,
                      }}
                    >
                      <div style={{ position: "absolute", left: 8, top: 8 }}>
                        <PolaroidFrame
                          photoUrl={photo1}
                          caption="Babak I • Senja Pertama"
                          fallbackVariant={0}
                          rotateDeg={-4.5}
                          enterProgress={polaroid1Spring}
                          parallaxY={Math.sin(frame * 0.04) * 5}
                        />
                      </div>
                      <div style={{ position: "absolute", right: 6, top: 148 }}>
                        <PolaroidFrame
                          photoUrl={photo2}
                          caption="Babak II • Malam Hangat"
                          fallbackVariant={1}
                          rotateDeg={3.6}
                          enterProgress={polaroid2Spring}
                          parallaxY={Math.cos(frame * 0.045) * 6}
                        />
                      </div>
                      <div style={{ position: "absolute", left: 66, top: 308 }}>
                        <PolaroidFrame
                          photoUrl={photo3}
                          caption="Babak III • Selamanya"
                          fallbackVariant={2}
                          rotateDeg={-2.2}
                          enterProgress={polaroid3Spring}
                          parallaxY={Math.sin(frame * 0.05 + 1.4) * 5}
                        />
                      </div>
                    </div>
                  </AbsoluteFill>
                )}

                {/* AMPLOP VELVET BERSEGEL LILIN EMAS (frame 150 -> terbuka di frame 198-232) */}
                {envelopeFadeOut > 0.01 && (
                  <AbsoluteFill
                    style={{
                      background:
                        "radial-gradient(circle at 50% 42%, #2D1426 0%, #140A15 58%, #09070C 100%)",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 34,
                      opacity: envelopeFadeOut,
                      zIndex: 6,
                    }}
                  >
                    {/* Kartu Amplop Velvet */}
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        height: 490,
                        borderRadius: 30,
                        background:
                          "linear-gradient(155deg, #2C1222 0%, #170B14 60%, #24101D 100%)",
                        border: `2px solid ${hexToRgba(colors.champagneGold, 0.65)}`,
                        boxShadow: `0 28px 64px rgba(0, 0, 0, 0.65), inset 0 0 0 1px rgba(247, 234, 235, 0.12)`,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "46px 30px 42px",
                        overflow: "hidden",
                        transform: `scale(${interpolate(sealOpenProgress, [0, 1], [1, 1.08]).toFixed(4)})`,
                      }}
                    >
                      {/* Flap Atas Amplop yang Terangkat saat Diketuk */}
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          height: 190,
                          background: `linear-gradient(180deg, rgba(230, 199, 139, 0.16) 0%, transparent 100%)`,
                          borderBottom: `1.5px solid ${hexToRgba(colors.champagneGold, 0.35)}`,
                          transformOrigin: "top center",
                          transform: `translateY(${interpolate(sealOpenProgress, [0, 1], [0, -140]).toFixed(1)}px)`,
                        }}
                      />

                      <div style={{ textAlign: "center", zIndex: 2 }}>
                        <div
                          style={{
                            fontFamily: fonts.cleanSans,
                            fontSize: 15,
                            fontWeight: 700,
                            letterSpacing: "0.26em",
                            color: colors.champagneGold,
                            textTransform: "uppercase",
                            marginBottom: 12,
                          }}
                        >
                          PRIVATE DIGITAL LETTER
                        </div>
                        <div
                          style={{
                            fontFamily: fonts.editorialSerif,
                            fontSize: 36,
                            fontWeight: 700,
                            fontStyle: "italic",
                            color: colors.softRosePearl,
                            lineHeight: 1.22,
                          }}
                        >
                          Specially crafted for {recipientName}
                        </div>
                      </div>

                      {/* Segel Lilin Emas "Buka Kejutan" */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 16,
                          zIndex: 2,
                          transform: `scale(${interpolate(sealOpenProgress, [0, 0.35, 1], [1, 0.86, 1.35]).toFixed(4)})`,
                        }}
                      >
                        <div
                          style={{
                            width: 118,
                            height: 118,
                            borderRadius: "50%",
                            background: `radial-gradient(circle at 35% 32%, #FFF0C8 0%, ${colors.champagneGold} 46%, ${colors.antiqueGold} 100%)`,
                            border: "4px solid rgba(255, 245, 220, 0.65)",
                            boxShadow: `0 14px 36px ${hexToRgba(colors.champagneGold, 0.5)}, inset 0 0 18px rgba(82, 54, 12, 0.45)`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontFamily: fonts.editorialSerif,
                            fontSize: 44,
                            fontWeight: 700,
                            color: "#221409",
                          }}
                        >
                          TL
                        </div>
                        <div
                          style={{
                            padding: "12px 28px",
                            borderRadius: 999,
                            backgroundColor: hexToRgba(colors.champagneGold, 0.2),
                            border: `1.5px solid ${colors.champagneGold}`,
                            color: colors.softRosePearl,
                            fontFamily: fonts.cleanSans,
                            fontSize: 20,
                            fontWeight: 700,
                            letterSpacing: "0.08em",
                          }}
                        >
                          Buka Kejutan ✨
                        </div>
                      </div>

                      <div
                        style={{
                          fontFamily: fonts.cleanSans,
                          fontSize: 16,
                          color: colors.rosePearlMuted,
                          letterSpacing: "0.14em",
                          textTransform: "uppercase",
                          zIndex: 2,
                        }}
                      >
                        {customSlug}
                      </div>
                    </div>

                    {/* Kilau Radial Emas saat Segel Terbuka */}
                    {sealBurstOpacity > 0.01 && (
                      <div
                        style={{
                          position: "absolute",
                          width: 460,
                          height: 460,
                          borderRadius: "50%",
                          background: `radial-gradient(circle, rgba(255, 246, 224, 0.95) 0%, ${hexToRgba(colors.champagneGold, 0.6)} 44%, transparent 74%)`,
                          opacity: sealBurstOpacity,
                          transform: `scale(${interpolate(sealOpenProgress, [0, 1], [0.4, 2.2]).toFixed(3)})`,
                          pointerEvents: "none",
                          zIndex: 8,
                        }}
                      />
                    )}
                  </AbsoluteFill>
                )}
              </AbsoluteFill>
            </PhoneStage25D>

            {/* Lencana Milestone di atas HP saat Babak 3 */}
            {frame >= act3Start + 12 && act3FadeOut > 0.01 && (
              <div
                style={{
                  position: "absolute",
                  top: -36,
                  left: "50%",
                  transform: `translateX(-50%) translateY(${interpolate(milestoneSpring, [0, 1], [24, 0]).toFixed(1)}px) scale(${interpolate(milestoneSpring, [0, 1], [0.84, 1]).toFixed(4)})`,
                  padding: "14px 28px",
                  borderRadius: 999,
                  background: `linear-gradient(135deg, ${colors.champagneGold} 0%, ${colors.antiqueGold} 100%)`,
                  color: colors.deepMidnightVelvet,
                  fontFamily: fonts.cleanSans,
                  fontSize: 24,
                  fontWeight: 800,
                  letterSpacing: "0.04em",
                  whiteSpace: "nowrap",
                  boxShadow: `0 16px 38px ${hexToRgba(colors.champagneGold, 0.42)}`,
                  opacity:
                    interpolate(milestoneSpring, [0, 0.5, 1], [0, 1, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }) * act3FadeOut,
                  zIndex: 20,
                }}
              >
                ✦ {milestoneBadge}
              </div>
            )}
          </div>

          {/* TapRippleCursor Babak 2: mengetuk segel lilin emas */}
          {frame >= sealTapFrame - 20 && frame <= sealTapFrame + 34 && (
            <TapRippleCursor
              fromX={780}
              fromY={1420}
              targetX={540}
              targetY={1085}
              moveStartFrame={sealTapFrame - 18}
              tapFrame={sealTapFrame}
              fadeOutAfterTapFrames={24}
            />
          )}
        </AbsoluteFill>
      )}

      {/* =====================================================================
          BABAK 3 (act3Start - act3End): 3 GELEMBUNG BALASAN WA + TEKS AKSEN
         ===================================================================== */}
      {frame >= act3Start && act3FadeOut > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            opacity: act3FadeOut,
            zIndex: 18,
          }}
        >
          {/* Header Label Bukti Reaksi di Atas */}
          <div
            style={{
              position: "absolute",
              top: 120,
              left: 64,
              right: 64,
              textAlign: "center",
              opacity: interpolate(milestoneSpring, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(milestoneSpring, [0, 1], [-22, 0]).toFixed(1)}px)`,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 24px",
                borderRadius: 999,
                backgroundColor: "rgba(22, 17, 31, 0.85)",
                border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.45)}`,
                fontFamily: fonts.cleanSans,
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: "0.18em",
                color: colors.champagneGold,
                textTransform: "uppercase",
              }}
            >
              REAL REACTION • {recipientName.toUpperCase()}
            </div>
          </div>

          {/* 3 FloatingChatBubble Balasan Pasangan (aman di kiri zona ikon kanan 140px TikTok/Reels) */}
          <div
            style={{
              position: "absolute",
              right: 146,
              top: 470,
              width: 550,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: 26,
            }}
          >
            <FloatingChatBubble
              senderName={recipientName}
              message={replyBubble1}
              side="left"
              timeLabel="00:01"
              reactionEmoji="😭"
              startFrame={bubble1Frame}
              style={{ alignSelf: "flex-start" }}
            />
            <FloatingChatBubble
              senderName={recipientName}
              message={replyBubble2}
              side="right"
              timeLabel="00:02"
              reactionEmoji="🤍"
              startFrame={bubble2Frame}
              style={{ alignSelf: "flex-end" }}
            />
            <FloatingChatBubble
              senderName={recipientName}
              message={replyBubble3}
              side="left"
              timeLabel="00:03"
              reactionEmoji="🥹"
              startFrame={bubble3Frame}
              style={{ alignSelf: "flex-start" }}
            />
          </div>

          {/* Teks Aksen Editorial (aman di bawah 140px zona atas & di atas EditorialCaptionBar) */}
          <div
            style={{
              position: "absolute",
              top: 162,
              left: 96,
              right: 148,
              textAlign: "center",
              opacity: interpolate(act3CaptionSpring, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(act3CaptionSpring, [0, 1], [28, 0]).toFixed(1)}px)`,
            }}
          >
            <div
              style={{
                fontFamily: fonts.editorialSerif,
                fontSize: 44,
                fontWeight: 700,
                fontStyle: "italic",
                lineHeight: 1.24,
                color: colors.softRosePearl,
                textShadow: "0 8px 32px rgba(0, 0, 0, 0.72)",
              }}
            >
              “Reaksi yang nggak akan didapat dari chat biasa.”
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* =====================================================================
          BABAK 4 (act4Start - act4End): BRAND LOCKUP TRUELOVE SHIMMER & CTA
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
            zIndex: 22,
          }}
        >
          {/* Garis Aksen Emas Tergambar di Tengah */}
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

          {/* Brand Lockup TRUELOVE dengan Sapuan Kilau Metalik (Shimmer Deterministik) */}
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

          {/* CTA Headline Editorial */}
          <div style={{ marginTop: 44, marginBottom: 40, width: "100%" }}>
            <KineticHeadline
              lines={ctaLines}
              startFrame={26}
              mode="line"
              staggerFrames={8}
              fontSize={52}
              lineHeight={1.22}
              accentWords={["foto", "cerita", "kenangan"]}
              showAccentRule={false}
            />
          </div>

          {/* Badge Custom Slug */}
          <div
            style={{
              padding: "14px 32px",
              borderRadius: 999,
              backgroundColor: "rgba(22, 17, 31, 0.88)",
              border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.56)}`,
              fontFamily: fonts.cleanSans,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.06em",
              color: colors.champagneGold,
              marginBottom: 34,
              opacity: interpolate(slugBadgeSpring, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(slugBadgeSpring, [0, 1], [24, 0]).toFixed(1)}px)`,
            }}
          >
            ✦ {customSlug}
          </div>

          {/* Tombol / Pill CTA Subtext */}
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
