import React, { useEffect, useMemo, useRef } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  getRemotionEnvironment,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import defaultPricingAct1Timing from "../../../../public/audio/vo/pricing-act1.json";
import defaultPricingAct2Timing from "../../../../public/audio/vo/pricing-act2.json";
import defaultPricingAct3Timing from "../../../../public/audio/vo/pricing-act3.json";
import defaultPricingAct4Timing from "../../../../public/audio/vo/pricing-act4.json";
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

export type PricingAndOrderFlowProps = {
  hookHeadline: string;
  customSlug: string;
  ctaHeadline: string;
  ctaSubtext: string;
  audioUrl: string;
  sfxVolume?: number;
  showCaptions?: boolean;
  pkgBasicName: string;
  pkgBasicPrice: string;
  pkgBasicMeta: string;
  pkgTextName: string;
  pkgTextPrice: string;
  pkgTextMeta: string;
  pkgMusicName: string;
  pkgMusicPrice: string;
  pkgMusicMeta: string;
  pkgMurahName: string;
  pkgMurahPrice: string;
  pkgMurahMeta: string;
  pkgEffortName: string;
  pkgEffortPrice: string;
  pkgEffortMeta: string;
  addonLabel: string;
  addonDesc: string;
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

export const DEFAULT_PRICING_FLOW_PROPS: PricingAndOrderFlowProps = {
  hookHeadline: "Bikin hadiah website di TRUELOVE? Mulai Rp15 ribuan.",
  customSlug: "truelove.id/w/nadia-2tahun",
  ctaHeadline: "Pilih paketmu sekarang dan buat dia terharu.",
  ctaSubtext: "Order cepat via WhatsApp • truelove.id",
  audioUrl: "",
  sfxVolume: 0.45,
  showCaptions: true,
  pkgBasicName: "Template",
  pkgBasicPrice: "Rp15.000",
  pkgBasicMeta: "Aktif 2 bulan · Custom nama + foto",
  pkgTextName: "Template + Teks",
  pkgTextPrice: "Rp25.000",
  pkgTextMeta: "Aktif 2 bulan · Nama + foto + custom teks",
  pkgMusicName: "Template + Music",
  pkgMusicPrice: "Rp25.000",
  pkgMusicMeta: "Aktif 2 bulan · Nama + foto + 1 musik",
  pkgMurahName: "Paket Murah",
  pkgMurahPrice: "Rp30.000",
  pkgMurahMeta: "Aktif 6 bulan · Nama + foto + custom teks + 1 musik",
  pkgEffortName: "Paket Effort",
  pkgEffortPrice: "Rp99.000",
  pkgEffortMeta:
    "Semua fitur + custom theme, custom copy, custom music, & penyesuaian layout/interaksi",
  addonLabel: "Add-on Desain Premium: +Rp20.000",
  addonDesc: "Berlaku untuk semua template dengan tier Premium",
  voVoice: "id-ID-GadisNeural",
  voPitch: "-1Hz",
  voRate: "+0%",
  voAct1Text:
    "Penasaran cara pesan website hadiah di TRUELOVE dan harganya? Sini aku spill.",
  voAct2Text:
    "Pertama, pilih template sesuai momenmu. Kedua, isi form buat kirim foto, cerita, dan lagu. Ketiga, link custom langsung jadi.",
  voAct3Text:
    "Harganya? Mulai lima belas ribu buat Template dasar, dua puluh lima ribu tambah teks atau musik, sampai Paket Murah tiga puluh ribu yang sudah lengkap. Mau full custom? Ada Paket Effort sembilan puluh sembilan ribu, dan add-on desain premium cuma tambah dua puluh ribu.",
  voAct4Text:
    "Nggak perlu jago koding, tinggal terima beres. Yuk, pesan sekarang di TRUELOVE.",
  voAct1Url: "audio/vo/pricing-act1.mp3",
  voAct2Url: "audio/vo/pricing-act2.mp3",
  voAct3Url: "audio/vo/pricing-act3.mp3",
  voAct4Url: "audio/vo/pricing-act4.mp3",
  voAct1DurationSec: Number(
    ((defaultPricingAct1Timing.durationMs || 5200) / 1000).toFixed(2),
  ),
  voAct2DurationSec: Number(
    ((defaultPricingAct2Timing.durationMs || 8600) / 1000).toFixed(2),
  ),
  voAct3DurationSec: Number(
    ((defaultPricingAct3Timing.durationMs || 14200) / 1000).toFixed(2),
  ),
  voAct4DurationSec: Number(
    ((defaultPricingAct4Timing.durationMs || 5000) / 1000).toFixed(2),
  ),
  voAct1Timing: defaultPricingAct1Timing as VoSegmentTiming,
  voAct2Timing: defaultPricingAct2Timing as VoSegmentTiming,
  voAct3Timing: defaultPricingAct3Timing as VoSegmentTiming,
  voAct4Timing: defaultPricingAct4Timing as VoSegmentTiming,
};

/** Jadwal VO berurutan anti-tabrakan (dipakai bersama oleh komponen & Root calculateMetadata) */
export function computePricingVoSchedule(
  props: Partial<PricingAndOrderFlowProps>,
  fps = 30,
): SequentialVoScheduleResult {
  const merged = { ...DEFAULT_PRICING_FLOW_PROPS, ...props };
  return computeSequentialVoSchedule(
    [
      {
        idealFromFrame: 12,
        timing: merged.voAct1Timing,
        fallbackDurationFrames: Math.round(
          (merged.voAct1DurationSec ?? 4.5) * fps,
        ),
        hasAudio: Boolean((merged.voAct1Url ?? "").trim()),
      },
      {
        idealFromFrame: 165,
        timing: merged.voAct2Timing,
        fallbackDurationFrames: Math.round(
          (merged.voAct2DurationSec ?? 7.5) * fps,
        ),
        hasAudio: Boolean((merged.voAct2Url ?? "").trim()),
      },
      {
        idealFromFrame: 435,
        timing: merged.voAct3Timing,
        fallbackDurationFrames: Math.round(
          (merged.voAct3DurationSec ?? 13.0) * fps,
        ),
        hasAudio: Boolean((merged.voAct3Url ?? "").trim()),
      },
      {
        idealFromFrame: 875,
        timing: merged.voAct4Timing,
        fallbackDurationFrames: Math.round(
          (merged.voAct4DurationSec ?? 4.5) * fps,
        ),
        hasAudio: Boolean((merged.voAct4Url ?? "").trim()),
      },
    ],
    fps,
    15,
  );
}

/** Resolve URL HTTP(S) atau path lokal di public/ via staticFile() aman terhadap ?t=... */
function resolveMediaSrc(rawUrl?: string): string {
  const clean = String(rawUrl ?? "").trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean) || clean.startsWith("data:")) {
    return clean;
  }
  const qIdx = clean.indexOf("?");
  const basePath = (qIdx >= 0 ? clean.slice(0, qIdx) : clean).replace(
    /^\/+/,
    "",
  );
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
  durationFrames: number,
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

const STEP_PILLS = [
  { num: "01", text: "1. Pilih Template", sub: "47+ tema romantis 7 momen" },
  { num: "02", text: "2. Isi Form Simpel", sub: "Kirim foto, cerita & lagu" },
  { num: "03", text: "3. Link Siap Dikirim", sub: "Jadi cepat + QR Code" },
] as const;

const GUARANTEE_PILLS = [
  "Tanpa Koding",
  "Terima Beres",
  "Mulai Rp15rb",
] as const;

const CATALOG_PREVIEW_ITEMS = [
  {
    title: "The Cinema of Us",
    tag: "Anniversary",
    tier: "PREMIUM",
    accent: "#E6C78B",
  },
  {
    title: "Dear You Letter",
    tag: "Love Letter",
    tier: "POPULER",
    accent: "#F2B8C6",
  },
  {
    title: "Starlight Vow",
    tag: "Proposal",
    tier: "PREMIUM",
    accent: "#D4AF37",
  },
  {
    title: "Midnight Polaroid",
    tag: "Birthday",
    tier: "FAVORIT",
    accent: "#E6C78B",
  },
] as const;

export const PricingAndOrderFlow: React.FC<
  Partial<PricingAndOrderFlowProps>
> = (props) => {
  const {
    hookHeadline,
    customSlug,
    ctaHeadline,
    ctaSubtext,
    audioUrl,
    sfxVolume,
    showCaptions,
    pkgBasicName,
    pkgBasicPrice,
    pkgBasicMeta,
    pkgTextName,
    pkgTextPrice,
    pkgTextMeta,
    pkgMusicName,
    pkgMusicPrice,
    pkgMusicMeta,
    pkgMurahName,
    pkgMurahPrice,
    pkgMurahMeta,
    pkgEffortName,
    pkgEffortPrice,
    pkgEffortMeta,
    addonLabel,
    addonDesc,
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
  } = { ...DEFAULT_PRICING_FLOW_PROPS, ...props };

  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { colors, fonts } = TRUELOVE_LUXURY_TOKENS;

  // Sinkronisasi 2 arah opsional dengan HQ Workspace saat edit props di Remotion Studio (!isRendering)
  const syncablePayload = useMemo(
    () =>
      JSON.stringify({
        compositionId: "brand-motion-pricing",
        hookHeadline,
        customSlug,
        ctaHeadline,
        ctaSubtext,
        audioUrl,
        sfxVolume,
        showCaptions,
        pkgBasicName,
        pkgBasicPrice,
        pkgBasicMeta,
        pkgTextName,
        pkgTextPrice,
        pkgTextMeta,
        pkgMusicName,
        pkgMusicPrice,
        pkgMusicMeta,
        pkgMurahName,
        pkgMurahPrice,
        pkgMurahMeta,
        pkgEffortName,
        pkgEffortPrice,
        pkgEffortMeta,
        addonLabel,
        addonDesc,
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
      customSlug,
      ctaHeadline,
      ctaSubtext,
      audioUrl,
      sfxVolume,
      showCaptions,
      pkgBasicName,
      pkgBasicPrice,
      pkgBasicMeta,
      pkgTextName,
      pkgTextPrice,
      pkgTextMeta,
      pkgMusicName,
      pkgMusicPrice,
      pkgMusicMeta,
      pkgMurahName,
      pkgMurahPrice,
      pkgMurahMeta,
      pkgEffortName,
      pkgEffortPrice,
      pkgEffortMeta,
      addonLabel,
      addonDesc,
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
    ],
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

  const hookLines = useMemo(
    () => splitEditorialLines(hookHeadline, 24),
    [hookHeadline],
  );
  const ctaLines = useMemo(
    () => splitEditorialLines(ctaHeadline, 25),
    [ctaHeadline],
  );

  // ==================== AUDIO VO 4 BABAK BERURUTAN ANTI-TABRAKAN + AUTO-DUCKING ====================
  const trimmedAudioUrl = (audioUrl ?? "").trim();
  const voAct1Src = resolveMediaSrc(voAct1Url);
  const voAct2Src = resolveMediaSrc(voAct2Url);
  const voAct3Src = resolveMediaSrc(voAct3Url);
  const voAct4Src = resolveMediaSrc(voAct4Url);
  const hasAnyVo = Boolean(voAct1Src || voAct2Src || voAct3Src || voAct4Src);

  const voSchedule = useMemo(
    () =>
      computePricingVoSchedule(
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
        fps,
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
    ],
  );
  const [vo1Sched, vo2Sched, vo3Sched, vo4Sched] = voSchedule.segments;

  // ==================== BATAS VISUAL BABAK 1-4 BERBASIS JADWAL AKTUAL VO ====================
  const {
    act1Start,
    act1End,
    act1Duration,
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

  // Babak 1 (act1Start -> act1End): 3 pill ringkas terskala terhadap act1Duration
  const act1PillFrames = [
    act1Start + Math.min(48, Math.round(act1Duration * 0.24)),
    act1Start + Math.min(76, Math.round(act1Duration * 0.42)),
    act1Start + Math.min(104, Math.round(act1Duration * 0.6)),
  ] as const;
  const act1FadeOut = interpolate(
    frame,
    [Math.max(act1Start + 20, act1End - 20), act1End],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    },
  );
  const act1ScaleOut = interpolate(
    frame,
    [Math.max(act1Start + 20, act1End - 20), act1End],
    [1, 0.94],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  // Babak 2 (act2Start -> act2End): 3 sub-tahap proporsional di dalam layar HP 2.5D
  const act2PhoneStart = Math.max(0, act2Start - 10);
  const sub1End = act2Start + Math.round(act2Duration * 0.34);
  const sub2End = act2Start + Math.round(act2Duration * 0.68);
  const sub1TapFrame = act2Start + Math.round((sub1End - act2Start) * 0.56);
  const sub2UploadFrame = sub1End + Math.round((sub2End - sub1End) * 0.42);
  const sub3ReadyFrame = sub2End + 10;

  const phoneEnter = spring({
    frame: Math.max(0, frame - act2PhoneStart),
    fps,
    config: { damping: 16, stiffness: 135, mass: 0.92 },
  });
  const phoneDimToAct3 = interpolate(
    frame,
    [act2End - 14, act2End + 18],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    },
  );
  const phoneOpacity =
    interpolate(frame, [act2PhoneStart, act2PhoneStart + 16], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    (1 - phoneDimToAct3 * 0.88);
  const phoneScale =
    interpolate(phoneEnter, [0, 1], [0.84, 0.94]) *
    interpolate(phoneDimToAct3, [0, 1], [1, 0.72]);
  const phoneY =
    interpolate(phoneEnter, [0, 1], [90, -18]) +
    interpolate(phoneDimToAct3, [0, 1], [0, 50]);
  const phoneRotY = interpolate(
    frame,
    [act2Start, sub1End, sub2End, act2End],
    [-11, 7, -6, 10],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  const sub1Op = interpolate(
    frame,
    [act2PhoneStart, act2Start + 8, sub1End - 12, sub1End + 4],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const sub2Op = interpolate(
    frame,
    [sub1End - 6, sub1End + 8, sub2End - 12, sub2End + 4],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const sub3Op = interpolate(
    frame,
    [sub2End - 6, sub2End + 8, act2End - 12, act2End + 6],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const templateCardTapScale = interpolate(
    frame,
    [sub1TapFrame - 2, sub1TapFrame + 2, sub1TapFrame + 10],
    [1, 0.94, 1.03],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const uploadFlash = interpolate(
    frame,
    [sub2UploadFrame - 2, sub2UploadFrame + 2, sub2UploadFrame + 16],
    [0, 0.7, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const readyBadgeSpring = spring({
    frame: Math.max(0, frame - sub3ReadyFrame),
    fps,
    config: { damping: 13, stiffness: 175 },
  });

  // Babak 3 (act3Start -> act3End): Layar 3A (0%-56% act3Duration) & Layar 3B (56%-100% act3Duration)
  const act3Split = act3Start + Math.round(act3Duration * 0.56);
  const dur3A = Math.max(60, act3Split - act3Start);
  const dur3B = Math.max(60, act3End - act3Split);

  const card3ABasicFrame = act3Start + Math.round(dur3A * 0.05);
  const card3ATextFrame = act3Start + Math.round(dur3A * 0.16);
  const card3AMusicFrame = act3Start + Math.round(dur3A * 0.25);
  const card3AMurahFrame = act3Start + Math.round(dur3A * 0.36);
  const tapMurahFrame = act3Start + Math.round(dur3A * 0.66);

  const effortFrame = act3Split + 8;
  const addonFrame = act3Split + Math.round(dur3B * 0.38);

  const screen3AOpacity = interpolate(
    frame,
    [act3Start - 2, act3Start + 14, act3Split - 18, act3Split + 4],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const screen3AScale = interpolate(
    frame,
    [act3Split - 18, act3Split + 4],
    [1, 0.94],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
  const murahTapScale = interpolate(
    frame,
    [tapMurahFrame - 2, tapMurahFrame + 3, tapMurahFrame + 12],
    [1, 0.96, 1.02],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const murahSheenX = interpolate(
    frame,
    [tapMurahFrame, tapMurahFrame + 44],
    [-180, 960],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  const screen3BOpacity = interpolate(
    frame,
    [act3Split - 6, act3Split + 12, act3End - 20, act3End],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const effortSpring = spring({
    frame: Math.max(0, frame - effortFrame),
    fps,
    config: { damping: 15, stiffness: 145 },
  });
  const addonSpring = spring({
    frame: Math.max(0, frame - addonFrame),
    fps,
    config: { damping: 14, stiffness: 165 },
  });
  const effortShimmerX = interpolate(
    frame,
    [effortFrame + 10, effortFrame + 78],
    [-200, 1020],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  // Babak 4 (act4Start -> act4End): frame lokal relatif terhadap act4Start
  const act4SeqStart = Math.max(0, act4Start - 10);
  const act4Local = Math.max(0, frame - act4Start);
  const goldLineWidth = interpolate(act4Local, [0, 26], [0, 260], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const brandSpring = spring({
    frame: Math.max(0, act4Local - 10),
    fps,
    config: { damping: 16, stiffness: 140 },
  });
  const shimmerPos = interpolate(
    act4Local,
    [
      14,
      Math.max(60, Math.round(act4Duration * 0.45)),
      Math.max(100, Math.round(act4Duration * 0.72)),
      Math.max(140, act4Duration - 10),
    ],
    [-40, 140, -40, 140],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const ctaPillSpring = spring({
    frame: Math.max(0, act4Local - 44),
    fps,
    config: { damping: 13, stiffness: 180 },
  });
  const ctaPulse =
    act4Local > 52 ? 1 + Math.sin((act4Local - 52) * 0.14) * 0.024 : 1;

  const activeStepBadge =
    frame < sub1End
      ? "LANGKAH 1 / 3 · PILIH TEMPLATE"
      : frame < sub2End
        ? "LANGKAH 2 / 3 · ISI FORM SIMPEL"
        : "LANGKAH 3 / 3 · LINK SIAP DIKIRIM";

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.deepMidnightVelvet,
        fontFamily: fonts.cleanSans,
        overflow: "hidden",
      }}
    >
      {/* Musik Latar Opsional + Auto-Ducking Eksak mengikuti jadwal berurutan anti-tabrakan */}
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
              },
            );
            if (!hasAnyVo) {
              return 0.85 * fadeIn * fadeOut;
            }
            const duck = Math.max(
              voAct1Src
                ? computeVoDuckEnvelope(
                    f,
                    vo1Sched.fromFrame,
                    vo1Sched.durationFrames,
                  )
                : 0,
              voAct2Src
                ? computeVoDuckEnvelope(
                    f,
                    vo2Sched.fromFrame,
                    vo2Sched.durationFrames,
                  )
                : 0,
              voAct3Src
                ? computeVoDuckEnvelope(
                    f,
                    vo3Sched.fromFrame,
                    vo3Sched.durationFrames,
                  )
                : 0,
              voAct4Src
                ? computeVoDuckEnvelope(
                    f,
                    vo4Sched.fromFrame,
                    vo4Sched.durationFrames,
                  )
                : 0,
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
          name="VO Babak 1 — Hook 3 Langkah"
        >
          <Audio src={voAct1Src} volume={1} />
        </Sequence>
      )}
      {voAct2Src.length > 0 && (
        <Sequence
          from={vo2Sched.fromFrame}
          durationInFrames={vo2Sched.durationFrames}
          name="VO Babak 2 — Simulasi 3 Langkah"
        >
          <Audio src={voAct2Src} volume={1} />
        </Sequence>
      )}
      {voAct3Src.length > 0 && (
        <Sequence
          from={vo3Sched.fromFrame}
          durationInFrames={vo3Sched.durationFrames}
          name="VO Babak 3 — 5 Paket & Add-on"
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
        const sfxVol =
          typeof sfxVolume === "number" && Number.isFinite(sfxVolume)
            ? sfxVolume
            : 0.45;
        if (sfxVol <= 0) return null;
        return (
          <>
            {/* Babak 1: 3 pill ringkas 3 langkah naik bertahap */}
            <SfxCue
              name="pop-card"
              frame={act1PillFrames[0]}
              volume={sfxVol * 0.88}
              playbackRate={0.94}
            />
            <SfxCue
              name="pop-card"
              frame={act1PillFrames[1]}
              volume={sfxVol * 0.88}
              playbackRate={1.01}
            />
            <SfxCue
              name="pop-card"
              frame={act1PillFrames[2]}
              volume={sfxVol * 0.88}
              playbackRate={1.08}
            />
            {/* Babak 2: HP masuk -> tap katalog -> upload foto -> status siap */}
            <SfxCue
              name="whoosh-transition"
              frame={act2PhoneStart}
              volume={sfxVol * 0.85}
            />
            <SfxCue name="tap-click" frame={sub1TapFrame} volume={sfxVol} />
            <SfxCue
              name="camera-shutter"
              frame={sub2UploadFrame}
              volume={sfxVol * 0.9}
            />
            <SfxCue name="notif-chime" frame={sub3ReadyFrame} volume={sfxVol} />
            {/* Babak 3A (0%-56% act3Duration): 4 kartu harga naik bertahap -> tap Best Seller */}
            <SfxCue
              name="whoosh-transition"
              frame={act2End - 10}
              volume={sfxVol * 0.85}
            />
            <SfxCue
              name="pop-card"
              frame={card3ABasicFrame}
              volume={sfxVol * 0.86}
              playbackRate={0.92}
            />
            <SfxCue
              name="pop-card"
              frame={card3ATextFrame}
              volume={sfxVol * 0.86}
              playbackRate={0.98}
            />
            <SfxCue
              name="pop-card"
              frame={card3AMusicFrame}
              volume={sfxVol * 0.86}
              playbackRate={1.04}
            />
            <SfxCue
              name="pop-card"
              frame={card3AMurahFrame}
              volume={sfxVol * 0.9}
              playbackRate={1.1}
            />
            <SfxCue name="tap-click" frame={tapMurahFrame} volume={sfxVol} />
            <SfxCue
              name="bass-drop-shimmer"
              frame={tapMurahFrame + 2}
              volume={sfxVol * 0.9}
            />
            {/* Babak 3B (56%-100% act3Duration): Paket Effort VIP & Add-on Premium */}
            <SfxCue
              name="whoosh-transition"
              frame={act3Split - 6}
              volume={sfxVol * 0.82}
            />
            <SfxCue
              name="bass-drop-shimmer"
              frame={effortFrame + 4}
              volume={sfxVol * 0.94}
            />
            <SfxCue
              name="pop-card"
              frame={addonFrame}
              volume={sfxVol * 0.9}
              playbackRate={1.05}
            />
            {/* Babak 4: 3 pill jaminan & Brand Lockup TRUELOVE */}
            <SfxCue
              name="whoosh-transition"
              frame={act4SeqStart}
              volume={sfxVol * 0.85}
            />
            <SfxCue
              name="pop-card"
              frame={act4Start + 4}
              volume={sfxVol * 0.84}
              playbackRate={0.95}
            />
            <SfxCue
              name="pop-card"
              frame={act4Start + 16}
              volume={sfxVol * 0.84}
              playbackRate={1.02}
            />
            <SfxCue
              name="pop-card"
              frame={act4Start + 28}
              volume={sfxVol * 0.84}
              playbackRate={1.09}
            />
            <SfxCue
              name="bass-drop-shimmer"
              frame={act4Start + 20}
              volume={sfxVol * 0.95}
            />
          </>
        );
      })()}

      {/* Latar Deep Midnight Velvet + Ambient Golden Bokeh */}
      <LuxuryAmbientBackdrop showBokeh vignetteStrength={0.68} />

      {/* =====================================================================
          BABAK 1 (act1Start - act1End): HOOK & RINGKASAN 3 LANGKAH (UNIVERSAL SAFE ZONE)
         ===================================================================== */}
      {frame < act1End + 3 && (
        <AbsoluteFill
          style={{
            paddingTop: 160,
            paddingBottom: 440,
            paddingLeft: 120,
            paddingRight: 120,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 44,
            opacity: act1FadeOut,
            transform: `scale(${act1ScaleOut.toFixed(4)})`,
            zIndex: 12,
          }}
        >
          <div
            style={{
              padding: "9px 24px",
              borderRadius: 999,
              border: `1px solid ${hexToRgba(colors.champagneGold, 0.5)}`,
              backgroundColor: "rgba(20, 15, 30, 0.78)",
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: colors.champagneGold,
              textTransform: "uppercase",
            }}
          >
            CARA PESAN &amp; HARGA RESMI
          </div>

          <KineticHeadline
            lines={hookLines}
            startFrame={6}
            mode="line"
            staggerFrames={8}
            fontSize={64}
            lineHeight={1.18}
            accentWords={["TRUELOVE?", "TRUELOVE", "Rp15", "ribuan.", "ribuan"]}
            showAccentRule
          />

          <div
            style={{
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 20,
              marginTop: 8,
            }}
          >
            {STEP_PILLS.map((step, idx) => {
              const s = spring({
                frame: Math.max(0, frame - act1PillFrames[idx]),
                fps,
                config: { damping: 14, stiffness: 165 },
              });
              return (
                <div
                  key={step.num}
                  style={{
                    padding: "22px 28px",
                    borderRadius: 24,
                    background:
                      "linear-gradient(135deg, rgba(26, 20, 38, 0.9) 0%, rgba(15, 11, 24, 0.92) 100%)",
                    border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.44)}`,
                    boxShadow: "0 18px 42px rgba(0, 0, 0, 0.45)",
                    display: "flex",
                    alignItems: "center",
                    gap: 22,
                    opacity: interpolate(s, [0, 0.4, 1], [0, 1, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
                    transform: `translateY(${interpolate(s, [0, 1], [34, 0]).toFixed(1)}px) scale(${interpolate(s, [0, 1], [0.92, 1]).toFixed(4)})`,
                  }}
                >
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 18,
                      background: `linear-gradient(135deg, ${colors.champagneGold} 0%, ${colors.antiqueGold} 100%)`,
                      color: colors.deepMidnightVelvet,
                      fontSize: 24,
                      fontWeight: 900,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {step.num}
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: 30,
                        fontWeight: 800,
                        color: colors.softRosePearl,
                        lineHeight: 1.2,
                      }}
                    >
                      {step.text}
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 21,
                        fontWeight: 500,
                        color: colors.rosePearlMuted,
                      }}
                    >
                      {step.sub}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* =====================================================================
          BABAK 2 (act2Start - act2End): SIMULASI 3 LANGKAH ORDER DI HP 2.5D
         ===================================================================== */}
      {frame >= act2PhoneStart &&
        frame < act2End + 24 &&
        phoneOpacity > 0.01 && (
          <AbsoluteFill style={{ zIndex: 14 }}>
            {/* Pill Indikator Tahap Aktif di Atas (simetris 120px kiri-kanan) */}
            <div
              style={{
                position: "absolute",
                top: 154,
                left: 120,
                right: 120,
                display: "flex",
                justifyContent: "center",
                opacity: 1 - phoneDimToAct3,
              }}
            >
              <div
                style={{
                  padding: "11px 28px",
                  borderRadius: 999,
                  backgroundColor: "rgba(22, 16, 33, 0.9)",
                  border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.56)}`,
                  fontSize: 21,
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  color: colors.champagneGold,
                }}
              >
                ✦ {activeStepBadge}
              </div>
            </div>

            {/* PhoneStage25D (simetris rata tengah pada kanvas 1080px dengan margin 120px kiri-kanan) */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                paddingLeft: 120,
                paddingRight: 120,
                paddingBottom: 150,
                opacity: phoneOpacity,
                transform: `translateY(${phoneY.toFixed(1)}px) scale(${phoneScale.toFixed(4)})`,
              }}
            >
              <PhoneStage25D
                startFrame={act2PhoneStart}
                width={560}
                height={1080}
                rotateX={5}
                rotateY={phoneRotY}
                cameraDrift={0.9}
              >
                <AbsoluteFill
                  style={{
                    background:
                      "linear-gradient(180deg, #130C1B 0%, #1C1125 50%, #0D0813 100%)",
                    padding: "62px 24px 28px",
                    color: colors.softRosePearl,
                  }}
                >
                  {/* Browser URL Bar */}
                  <div
                    style={{
                      padding: "10px 16px",
                      borderRadius: 999,
                      backgroundColor: "rgba(255, 255, 255, 0.08)",
                      border: `1px solid ${hexToRgba(colors.champagneGold, 0.34)}`,
                      textAlign: "center",
                      fontSize: 17,
                      fontWeight: 700,
                      color: colors.champagneGold,
                      marginBottom: 18,
                    }}
                  >
                    🔒 {frame >= sub2End ? customSlug : "trueloveid/explore"}
                  </div>

                  {/* TAHAP 2.1 (175-255): KATALOG TEMPLATE TRUELOVE */}
                  {sub1Op > 0.01 && (
                    <div
                      style={{
                        position: "absolute",
                        top: 126,
                        left: 24,
                        right: 24,
                        bottom: 28,
                        opacity: sub1Op,
                        display: "flex",
                        flexDirection: "column",
                        gap: 16,
                      }}
                    >
                      <div
                        style={{
                          fontFamily: fonts.editorialSerif,
                          fontSize: 34,
                          fontWeight: 700,
                          color: colors.softRosePearl,
                        }}
                      >
                        Pilih Tema Favoritmu
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: 14,
                          flex: 1,
                        }}
                      >
                        {CATALOG_PREVIEW_ITEMS.map((tpl, idx) => {
                          const isSelected = idx === 0 && frame >= sub1TapFrame;
                          return (
                            <div
                              key={tpl.title}
                              style={{
                                padding: 16,
                                borderRadius: 20,
                                background:
                                  idx === 0
                                    ? "linear-gradient(145deg, #2D1628 0%, #170E20 100%)"
                                    : "linear-gradient(145deg, #1E1529 0%, #120C1A 100%)",
                                border: isSelected
                                  ? `2.5px solid ${colors.champagneGold}`
                                  : `1px solid ${hexToRgba(tpl.accent, 0.34)}`,
                                boxShadow: isSelected
                                  ? `0 0 28px ${hexToRgba(colors.champagneGold, 0.38)}`
                                  : "none",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                transform:
                                  idx === 0
                                    ? `scale(${templateCardTapScale.toFixed(4)})`
                                    : "none",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: 12,
                                    fontWeight: 800,
                                    padding: "4px 10px",
                                    borderRadius: 999,
                                    backgroundColor: hexToRgba(
                                      tpl.accent,
                                      0.18,
                                    ),
                                    color: tpl.accent,
                                  }}
                                >
                                  {tpl.tier}
                                </span>
                                {isSelected && (
                                  <span
                                    style={{
                                      fontSize: 18,
                                      color: colors.champagneGold,
                                    }}
                                  >
                                    ✓
                                  </span>
                                )}
                              </div>
                              <div
                                style={{
                                  height: 156,
                                  borderRadius: 14,
                                  background: `radial-gradient(circle at 50% 42%, ${hexToRgba(tpl.accent, 0.36)}, rgba(9, 7, 12, 0.72))`,
                                  border: `1px solid ${hexToRgba(tpl.accent, 0.25)}`,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: 40,
                                }}
                              >
                                {idx === 0
                                  ? "🎬"
                                  : idx === 1
                                    ? "💌"
                                    : idx === 2
                                      ? "💍"
                                      : "🎂"}
                              </div>
                              <div>
                                <div
                                  style={{
                                    fontSize: 13,
                                    color: colors.champagneGold,
                                    fontWeight: 700,
                                  }}
                                >
                                  {tpl.tag}
                                </div>
                                <div
                                  style={{
                                    fontFamily: fonts.editorialSerif,
                                    fontSize: 21,
                                    fontWeight: 700,
                                    color: colors.softRosePearl,
                                  }}
                                >
                                  {tpl.title}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAHAP 2.2 (255-345): FORM PESANAN SIMPEL */}
                  {sub2Op > 0.01 && (
                    <div
                      style={{
                        position: "absolute",
                        top: 126,
                        left: 24,
                        right: 24,
                        bottom: 28,
                        opacity: sub2Op,
                        display: "flex",
                        flexDirection: "column",
                        gap: 16,
                      }}
                    >
                      <div
                        style={{
                          fontFamily: fonts.editorialSerif,
                          fontSize: 34,
                          fontWeight: 700,
                          color: colors.softRosePearl,
                        }}
                      >
                        Isi Form Simpel
                      </div>

                      {/* Field Nama Pasangan */}
                      <div
                        style={{
                          padding: "16px 18px",
                          borderRadius: 18,
                          backgroundColor: "rgba(255, 255, 255, 0.06)",
                          border: `1px solid ${hexToRgba(colors.champagneGold, 0.35)}`,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 14,
                            color: colors.champagneGold,
                            fontWeight: 700,
                          }}
                        >
                          NAMA PASANGAN
                        </div>
                        <div
                          style={{
                            fontSize: 24,
                            fontWeight: 700,
                            marginTop: 4,
                          }}
                        >
                          Dimas &amp; Nadia
                        </div>
                      </div>

                      {/* Upload Foto (berkilau saat camera-shutter frame 288) */}
                      <div
                        style={{
                          position: "relative",
                          padding: "16px 18px",
                          borderRadius: 18,
                          backgroundColor: "rgba(255, 255, 255, 0.06)",
                          border: `1.5px solid ${hexToRgba(colors.champagneGold, frame >= sub2UploadFrame ? 0.85 : 0.35)}`,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 10,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 14,
                              color: colors.champagneGold,
                              fontWeight: 700,
                            }}
                          >
                            UPLOAD FOTO KENANGAN
                          </span>
                          <span
                            style={{
                              fontSize: 14,
                              color: "#86EFAC",
                              fontWeight: 800,
                            }}
                          >
                            {frame >= sub2UploadFrame
                              ? "✓ 3 Foto Terunggah"
                              : "Memilih…"}
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: 10 }}>
                          {["IMG_4029", "IMG_4188", "IMG_4210"].map((fn, i) => (
                            <div
                              key={fn}
                              style={{
                                flex: 1,
                                height: 92,
                                borderRadius: 12,
                                background:
                                  i === 0
                                    ? "linear-gradient(135deg, #5C2438, #C59B48)"
                                    : i === 1
                                      ? "linear-gradient(135deg, #2A152C, #9A6842)"
                                      : "linear-gradient(135deg, #4F2136, #E6C78B)",
                                display: "flex",
                                alignItems: "flex-end",
                                justifyContent: "center",
                                paddingBottom: 6,
                                fontSize: 12,
                                fontWeight: 700,
                              }}
                            >
                              {fn}
                            </div>
                          ))}
                        </div>
                        {uploadFlash > 0.01 && (
                          <AbsoluteFill
                            style={{
                              backgroundColor: "#FFF8E6",
                              opacity: uploadFlash,
                              pointerEvents: "none",
                            }}
                          />
                        )}
                      </div>

                      {/* Custom Teks */}
                      <div
                        style={{
                          padding: "16px 18px",
                          borderRadius: 18,
                          backgroundColor: "rgba(255, 255, 255, 0.06)",
                          border: `1px solid ${hexToRgba(colors.champagneGold, 0.32)}`,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 14,
                            color: colors.champagneGold,
                            fontWeight: 700,
                          }}
                        >
                          CUSTOM TEKS &amp; SURAT
                        </div>
                        <div
                          style={{
                            fontSize: 19,
                            marginTop: 6,
                            lineHeight: 1.4,
                            fontStyle: "italic",
                            color: colors.softRosePearl,
                          }}
                        >
                          “Terima kasih sudah jadi rumah paling hangat selama 2
                          tahun ini...”
                        </div>
                      </div>

                      {/* Request Lagu */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          marginTop: 4,
                        }}
                      >
                        <LuxuryMusicPill
                          songTitle="Penjaga Hati"
                          artistName="Nadhif Basalamah"
                          startFrame={sub1End + 10}
                          compact
                        />
                      </div>
                    </div>
                  )}

                  {/* TAHAP 2.3 (345-435): STATUS WEBSITE SIAP DIKIRIM */}
                  {sub3Op > 0.01 && (
                    <div
                      style={{
                        position: "absolute",
                        top: 126,
                        left: 24,
                        right: 24,
                        bottom: 28,
                        opacity: sub3Op,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        gap: 24,
                      }}
                    >
                      <div
                        style={{
                          width: 128,
                          height: 128,
                          borderRadius: "50%",
                          background: `linear-gradient(135deg, ${colors.champagneGold} 0%, ${colors.antiqueGold} 100%)`,
                          color: colors.deepMidnightVelvet,
                          fontSize: 64,
                          fontWeight: 900,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: `0 0 54px ${hexToRgba(colors.champagneGold, 0.55)}`,
                          transform: `scale(${interpolate(readyBadgeSpring, [0, 1], [0.55, 1]).toFixed(4)})`,
                        }}
                      >
                        ✓
                      </div>
                      <div
                        style={{
                          fontFamily: fonts.editorialSerif,
                          fontSize: 44,
                          fontWeight: 700,
                          lineHeight: 1.18,
                          color: colors.softRosePearl,
                        }}
                      >
                        Website Siap Dikirim!
                      </div>
                      <div
                        style={{
                          padding: "16px 26px",
                          borderRadius: 999,
                          backgroundColor: "rgba(230, 199, 139, 0.16)",
                          border: `1.5px solid ${colors.champagneGold}`,
                          fontSize: 22,
                          fontWeight: 800,
                          color: colors.champagneGold,
                        }}
                      >
                        ✦ {customSlug}
                      </div>
                      <div
                        style={{
                          padding: "16px 34px",
                          borderRadius: 999,
                          background: `linear-gradient(135deg, ${colors.champagneGold}, ${colors.antiqueGold})`,
                          color: colors.deepMidnightVelvet,
                          fontSize: 22,
                          fontWeight: 800,
                        }}
                      >
                        Salin Link &amp; Kirim via WA →
                      </div>
                    </div>
                  )}
                </AbsoluteFill>
              </PhoneStage25D>
            </div>

            {/* TapRippleCursor Mengetuk Kartu Template Pertama di Layar HP (HP rata tengah) */}
            <TapRippleCursor
              fromX={676}
              fromY={1240}
              targetX={418}
              targetY={742}
              moveStartFrame={Math.max(act2Start, sub1TapFrame - 20)}
              tapFrame={sub1TapFrame}
              fadeOutAfterTapFrames={22}
              rippleColor={colors.champagneGold}
            />
          </AbsoluteFill>
        )}

      {/* =====================================================================
          BABAK 3A (0%-56% act3Duration): PAKET BASIC HINGGA PAKET MURAH BEST SELLER
         ===================================================================== */}
      {frame >= act3Start - 2 &&
        frame < act3Split + 8 &&
        screen3AOpacity > 0.01 && (
          <AbsoluteFill
            style={{
              paddingTop: 156,
              paddingBottom: 450,
              paddingLeft: 120,
              paddingRight: 120,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 20,
              opacity: screen3AOpacity,
              transform: `scale(${screen3AScale.toFixed(4)})`,
              zIndex: 18,
            }}
          >
            {/* Header Kecil */}
            <div style={{ textAlign: "center", marginBottom: 4 }}>
              <div
                style={{
                  display: "inline-block",
                  padding: "8px 24px",
                  borderRadius: 999,
                  border: `1px solid ${hexToRgba(colors.champagneGold, 0.5)}`,
                  backgroundColor: "rgba(22, 16, 33, 0.85)",
                  fontSize: 20,
                  fontWeight: 800,
                  letterSpacing: "0.18em",
                  color: colors.champagneGold,
                  textTransform: "uppercase",
                }}
              >
                Pilihan Paket TRUELOVE
              </div>
            </div>

            {/* Kartu 1: Template (Rp15.000) */}
            {(() => {
              const s1 = spring({
                frame: Math.max(0, frame - card3ABasicFrame),
                fps,
                config: { damping: 15, stiffness: 165 },
              });
              return (
                <div
                  style={{
                    padding: "24px 28px",
                    borderRadius: 24,
                    backgroundColor: "rgba(22, 17, 32, 0.88)",
                    border: `1.5px solid ${hexToRgba(colors.softRosePearl, 0.24)}`,
                    boxShadow: "0 18px 44px rgba(0, 0, 0, 0.45)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 18,
                    opacity: interpolate(s1, [0, 0.4, 1], [0, 1, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
                    transform: `translateY(${interpolate(s1, [0, 1], [34, 0]).toFixed(1)}px)`,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 30,
                        fontWeight: 800,
                        color: colors.softRosePearl,
                      }}
                    >
                      {pkgBasicName}
                    </div>
                    <div
                      style={{
                        fontSize: 20,
                        color: colors.rosePearlMuted,
                        marginTop: 4,
                      }}
                    >
                      {pkgBasicMeta}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.editorialSerif,
                      fontSize: 40,
                      fontWeight: 700,
                      color: colors.champagneGold,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {pkgBasicPrice}
                  </div>
                </div>
              );
            })()}

            {/* Baris 2: 2 Kartu Kompak Berdampingan (Template + Teks & Template + Music) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
              }}
            >
              {[
                {
                  name: pkgTextName,
                  price: pkgTextPrice,
                  meta: pkgTextMeta,
                  startF: card3ATextFrame,
                },
                {
                  name: pkgMusicName,
                  price: pkgMusicPrice,
                  meta: pkgMusicMeta,
                  startF: card3AMusicFrame,
                },
              ].map((item) => {
                const s = spring({
                  frame: Math.max(0, frame - item.startF),
                  fps,
                  config: { damping: 15, stiffness: 165 },
                });
                return (
                  <div
                    key={item.name}
                    style={{
                      padding: "22px 22px",
                      borderRadius: 24,
                      backgroundColor: "rgba(22, 17, 32, 0.88)",
                      border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.34)}`,
                      boxShadow: "0 18px 44px rgba(0, 0, 0, 0.45)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 10,
                      opacity: interpolate(s, [0, 0.4, 1], [0, 1, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      }),
                      transform: `translateY(${interpolate(s, [0, 1], [36, 0]).toFixed(1)}px)`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 25,
                        fontWeight: 800,
                        color: colors.softRosePearl,
                      }}
                    >
                      {item.name}
                    </div>
                    <div
                      style={{
                        fontFamily: fonts.editorialSerif,
                        fontSize: 38,
                        fontWeight: 700,
                        color: colors.champagneGold,
                      }}
                    >
                      {item.price}
                    </div>
                    <div
                      style={{
                        fontSize: 18,
                        lineHeight: 1.38,
                        color: colors.rosePearlMuted,
                      }}
                    >
                      {item.meta}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Kartu 3: SOROTAN EMAS & BADGE "BEST SELLER" — Paket Murah (Rp30.000) */}
            {(() => {
              const s3 = spring({
                frame: Math.max(0, frame - card3AMurahFrame),
                fps,
                config: { damping: 14, stiffness: 155 },
              });
              return (
                <div
                  style={{
                    position: "relative",
                    padding: "30px 30px",
                    borderRadius: 28,
                    background:
                      "linear-gradient(135deg, rgba(48, 34, 20, 0.94) 0%, rgba(28, 18, 34, 0.96) 100%)",
                    border: `2.5px solid ${colors.champagneGold}`,
                    boxShadow: `0 24px 62px rgba(0, 0, 0, 0.58), 0 0 42px ${hexToRgba(colors.champagneGold, 0.34)}`,
                    overflow: "hidden",
                    opacity: interpolate(s3, [0, 0.4, 1], [0, 1, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
                    transform: `translateY(${interpolate(s3, [0, 1], [42, 0]).toFixed(1)}px) scale(${murahTapScale.toFixed(4)})`,
                  }}
                >
                  <div
                    style={{
                      display: "inline-block",
                      padding: "6px 18px",
                      borderRadius: 999,
                      background: `linear-gradient(135deg, ${colors.champagneGold}, ${colors.antiqueGold})`,
                      color: colors.deepMidnightVelvet,
                      fontSize: 17,
                      fontWeight: 900,
                      letterSpacing: "0.14em",
                      marginBottom: 14,
                    }}
                  >
                    ★ BEST SELLER
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      gap: 16,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 36,
                        fontWeight: 800,
                        color: "#FFFFFF",
                      }}
                    >
                      {pkgMurahName}
                    </div>
                    <div
                      style={{
                        fontFamily: fonts.editorialSerif,
                        fontSize: 52,
                        fontWeight: 700,
                        color: colors.champagneGold,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {pkgMurahPrice}
                    </div>
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 22,
                      lineHeight: 1.4,
                      color: colors.softRosePearl,
                    }}
                  >
                    {pkgMurahMeta}
                  </div>

                  {/* Sapuan Kilau Emas saat disentuh TapRippleCursor */}
                  {frame >= tapMurahFrame && frame <= tapMurahFrame + 48 && (
                    <div
                      style={{
                        position: "absolute",
                        top: -40,
                        bottom: -40,
                        left: murahSheenX,
                        width: 140,
                        transform: "skewX(-20deg)",
                        background:
                          "linear-gradient(90deg, transparent, rgba(255, 245, 214, 0.46), transparent)",
                      }}
                    />
                  )}
                </div>
              );
            })()}

            {/* TapRippleCursor Mengetuk Kartu Best Seller Paket Murah (rata tengah) */}
            <TapRippleCursor
              fromX={740}
              fromY={1380}
              targetX={540}
              targetY={1145}
              moveStartFrame={Math.max(act3Start, tapMurahFrame - 20)}
              tapFrame={tapMurahFrame}
              fadeOutAfterTapFrames={24}
              rippleColor={colors.champagneGold}
            />
          </AbsoluteFill>
        )}

      {/* =====================================================================
          BABAK 3B (56%-100% act3Duration): PAKET EFFORT VIP & ADD-ON DESAIN PREMIUM
         ===================================================================== */}
      {frame >= act3Split - 6 &&
        frame < act3End + 6 &&
        screen3BOpacity > 0.01 && (
          <AbsoluteFill
            style={{
              paddingTop: 160,
              paddingBottom: 450,
              paddingLeft: 120,
              paddingRight: 120,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 28,
              opacity: screen3BOpacity,
              zIndex: 19,
            }}
          >
            {/* Kartu Besar Berbingkai Emas-Mawar: Paket Effort (Rp99.000) */}
            <div
              style={{
                position: "relative",
                padding: "38px 34px",
                borderRadius: 32,
                background:
                  "linear-gradient(145deg, rgba(58, 28, 42, 0.94) 0%, rgba(24, 15, 32, 0.96) 55%, rgba(46, 33, 18, 0.94) 100%)",
                border: `2.5px solid ${colors.champagneGold}`,
                boxShadow: `0 28px 72px rgba(0, 0, 0, 0.62), 0 0 54px ${hexToRgba(colors.champagneGold, 0.34)}`,
                overflow: "hidden",
                opacity: interpolate(effortSpring, [0, 0.4, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                transform: `translateY(${interpolate(effortSpring, [0, 1], [44, 0]).toFixed(1)}px) scale(${interpolate(effortSpring, [0, 1], [0.92, 1]).toFixed(4)})`,
              }}
            >
              <div
                style={{
                  display: "inline-block",
                  padding: "8px 20px",
                  borderRadius: 999,
                  background: `linear-gradient(135deg, ${colors.champagneGold} 0%, #F2C9CE 100%)`,
                  color: colors.deepMidnightVelvet,
                  fontSize: 17,
                  fontWeight: 900,
                  letterSpacing: "0.14em",
                  marginBottom: 18,
                }}
              >
                ✦ ALL-IN CUSTOM · AKTIF 1 TAHUN
              </div>

              <div
                style={{
                  fontFamily: fonts.editorialSerif,
                  fontSize: 46,
                  fontWeight: 700,
                  color: "#FFFFFF",
                  lineHeight: 1.15,
                }}
              >
                {pkgEffortName}
              </div>

              <div
                style={{
                  marginTop: 10,
                  fontFamily: fonts.editorialSerif,
                  fontSize: 74,
                  fontWeight: 700,
                  color: colors.champagneGold,
                  lineHeight: 1.05,
                  textShadow: `0 8px 34px ${hexToRgba(colors.champagneGold, 0.36)}`,
                }}
              >
                {pkgEffortPrice}
              </div>

              <div
                style={{
                  marginTop: 22,
                  paddingTop: 20,
                  borderTop: `1px solid ${hexToRgba(colors.champagneGold, 0.35)}`,
                  fontSize: 24,
                  lineHeight: 1.48,
                  color: colors.softRosePearl,
                }}
              >
                {pkgEffortMeta}
              </div>

              {frame >= effortFrame + 10 && frame <= effortFrame + 82 && (
                <div
                  style={{
                    position: "absolute",
                    top: -40,
                    bottom: -40,
                    left: effortShimmerX,
                    width: 150,
                    transform: "skewX(-20deg)",
                    background:
                      "linear-gradient(90deg, transparent, rgba(255, 245, 214, 0.44), transparent)",
                  }}
                />
              )}
            </div>

            {/* Kartu Pill Beraksen Emas: Add-on Desain Premium (+Rp20.000) */}
            <div
              style={{
                padding: "26px 30px",
                borderRadius: 26,
                backgroundColor: "rgba(22, 16, 32, 0.92)",
                border: `2px solid ${hexToRgba(colors.champagneGold, 0.72)}`,
                boxShadow: `0 18px 46px rgba(0, 0, 0, 0.48), 0 0 28px ${hexToRgba(colors.champagneGold, 0.22)}`,
                opacity: interpolate(addonSpring, [0, 0.4, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                transform: `translateY(${interpolate(addonSpring, [0, 1], [36, 0]).toFixed(1)}px) scale(${interpolate(addonSpring, [0, 1], [0.94, 1]).toFixed(4)})`,
              }}
            >
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: colors.champagneGold,
                  lineHeight: 1.25,
                }}
              >
                ✦ {addonLabel}
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontSize: 21,
                  color: colors.softRosePearl,
                  lineHeight: 1.38,
                }}
              >
                {addonDesc}
              </div>
            </div>
          </AbsoluteFill>
        )}

      {/* =====================================================================
          BABAK 4 (act4Start - act4End): 3 PILL JAMINAN, BRAND LOCKUP TRUELOVE & CTA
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
            paddingTop: 152,
            paddingBottom: 440,
            paddingLeft: 120,
            paddingRight: 120,
            textAlign: "center",
            zIndex: 24,
          }}
        >
          {/* 3 Pill Jaminan */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: 14,
              marginBottom: 40,
            }}
          >
            {GUARANTEE_PILLS.map((label, idx) => {
              const ps = spring({
                frame: Math.max(0, frame - (act4Start + 4 + idx * 12)),
                fps,
                config: { damping: 14, stiffness: 180 },
              });
              return (
                <div
                  key={label}
                  style={{
                    padding: "13px 26px",
                    borderRadius: 999,
                    backgroundColor: "rgba(22, 16, 33, 0.9)",
                    border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.56)}`,
                    fontSize: 22,
                    fontWeight: 700,
                    color: colors.softRosePearl,
                    opacity: interpolate(ps, [0, 0.4, 1], [0, 1, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
                    transform: `translateY(${interpolate(ps, [0, 1], [22, 0]).toFixed(1)}px)`,
                  }}
                >
                  <span style={{ color: colors.champagneGold, marginRight: 7 }}>
                    ✦
                  </span>
                  {label}
                </div>
              );
            })}
          </div>

          {/* Garis Emas Simetris */}
          <div
            style={{
              width: Math.round(goldLineWidth),
              height: 3,
              borderRadius: 999,
              background: `linear-gradient(90deg, transparent, ${colors.champagneGold}, ${colors.softRosePearl}, ${colors.antiqueGold}, transparent)`,
              marginBottom: 34,
            }}
          />

          {/* Brand Lockup TRUELOVE Shimmer Metalik */}
          <div
            style={{
              opacity: interpolate(brandSpring, [0, 0.45, 1], [0, 1, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              transform: `translateY(${interpolate(brandSpring, [0, 1], [34, 0]).toFixed(1)}px) scale(${interpolate(brandSpring, [0, 1], [0.92, 1]).toFixed(4)})`,
            }}
          >
            <div
              style={{
                fontFamily: fonts.editorialSerif,
                fontSize: 106,
                fontWeight: 700,
                letterSpacing: "0.14em",
                lineHeight: 1,
                backgroundImage: `linear-gradient(110deg, ${colors.antiqueGold} 0%, ${colors.champagneGold} ${Math.max(0, shimmerPos - 18)}%, #FFFFFF ${shimmerPos}%, ${colors.champagneGold} ${Math.min(100, shimmerPos + 18)}%, ${colors.antiqueGold} 100%)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                textShadow: `0 12px 44px ${hexToRgba(colors.champagneGold, 0.25)}`,
              }}
            >
              TRUELOVE
            </div>
            <div
              style={{
                marginTop: 12,
                fontSize: 21,
                fontWeight: 700,
                letterSpacing: "0.4em",
                color: colors.champagneGold,
                textTransform: "uppercase",
              }}
            >
              DIGITAL GIFT ATELIER
            </div>
          </div>

          {/* CTA Headline */}
          <div style={{ marginTop: 38, marginBottom: 36, width: "100%" }}>
            <KineticHeadline
              lines={ctaLines}
              startFrame={20}
              mode="line"
              staggerFrames={8}
              fontSize={50}
              lineHeight={1.22}
              accentWords={["paketmu", "sekarang", "terharu.", "terharu"]}
              showAccentRule={false}
            />
          </div>

          {/* Tombol / Pill CTA Subtext */}
          <div
            style={{
              padding: "24px 48px",
              borderRadius: 999,
              background: `linear-gradient(135deg, ${colors.champagneGold} 0%, ${colors.antiqueGold} 100%)`,
              color: colors.deepMidnightVelvet,
              fontSize: 28,
              fontWeight: 800,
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
