import React, { useEffect, useMemo, useRef } from "react";
import {
  AbsoluteFill,
  Easing,
  getRemotionEnvironment,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  ArchitectureLayoutProps,
  BentoCameraPanArchitecture,
  Classic4StepArchitecture,
  computeSafeDemoPlayback,
  FullBleedInstantArchitecture,
  KineticSplitArchitecture,
  ProductTiltArchitecture,
  StoryChatReactionArchitecture,
} from "../architectures";
import { CinemaAudioTracks } from "./components/CinemaAudioTracks";
import { ParticleLayer } from "./components/ParticleLayer";
import { SubtitleOverlay } from "./components/SubtitleOverlay";
import { resolveFontPair } from "./fonts";
import {
  DemoSpeedModeId,
  FontPresetId,
  hexToRgba,
  normalizeDemoSpeedMode,
  normalizeVideoStyle,
  ParticleEffectId,
  resolveVisualPalette,
  SubtitlePositionId,
  SubtitleStyleId,
  TrueloveShowcaseProps,
  VideoStyleId,
} from "./types";

const HQ_UPDATE_TIMELINE_URL =
  "http://localhost:5173/api/local/video/update-timeline";

const clamp = (val: number, min: number, max: number) =>
  Math.min(max, Math.max(min, val));

/** Hitung intensitas transisi (0..1) di sekitar titik potong adegan untuk punch-in zoom & light flash */
function computeCutPeak(frame: number, cutFrames: number[]): number {
  let maxPeak = 0;
  for (const cut of cutFrames) {
    const dist = frame - cut;
    if (dist >= -6 && dist <= 8) {
      const peak =
        dist <= 0
          ? interpolate(dist, [-6, 0], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.in(Easing.quad),
            })
          : interpolate(dist, [0, 8], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.out(Easing.cubic),
            });
      if (peak > maxPeak) maxPeak = peak;
    }
  }
  return maxPeak;
}

export const TrueloveShowcase: React.FC<TrueloveShowcaseProps> = ({
  hookText,
  templateTitle,
  templateCode,
  coupleNames,
  anniversaryLabel,
  highlights,
  ctaTitle,
  ctaButton,
  demoVideoFile,
  demoClipDurationSec,
  demoSpeedMode = "natural-1x",
  bgmFile,
  bgmVolume,
  voFile,
  voVolume,
  voStartSec,
  voDurationSec,
  segments,
  words,
  subtitles,
  videoStyle = "fullbleed-instant",
  visualTheme,
  fontPreset = "montserrat",
  subtitleStyle = "capcut-pop",
  subtitlePosition = "bottom-safe",
  particleEffect = "auto",
  extractedPalette,
  scriptSegments,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const palette = resolveVisualPalette(visualTheme, extractedPalette);
  const activeFontPreset: FontPresetId =
    fontPreset === "jakarta" ||
    fontPreset === "playfair" ||
    fontPreset === "caveat"
      ? fontPreset
      : "montserrat";
  const fonts = resolveFontPair(activeFontPreset);

  const activeStyle: VideoStyleId = normalizeVideoStyle(videoStyle);

  const activeSubtitleStyle: SubtitleStyleId =
    subtitleStyle === "karaoke-pill" ||
    subtitleStyle === "smooth-rise" ||
    subtitleStyle === "editorial-serif"
      ? subtitleStyle
      : "capcut-pop";

  const activeSubtitlePosition: SubtitlePositionId =
    subtitlePosition === "center-dynamic" ? "center-dynamic" : "bottom-safe";

  const activeParticleEffect: ParticleEffectId =
    particleEffect === "petals" ||
    particleEffect === "gold-dust" ||
    particleEffect === "stars" ||
    particleEffect === "confetti" ||
    particleEffect === "none"
      ? particleEffect
      : "auto";

  const activeDemoSpeedMode: DemoSpeedModeId =
    normalizeDemoSpeedMode(demoSpeedMode);

  // Sinkronisasi 2 arah: saat mode preview di Remotion Studio (!isRendering), debounce 900ms lalu simpan editan props ke HQ Workspace
  const syncablePayload = useMemo(
    () =>
      JSON.stringify({
        videoStyle: activeStyle,
        visualTheme: visualTheme ?? "auto",
        fontPreset: activeFontPreset,
        subtitleStyle: activeSubtitleStyle,
        subtitlePosition: activeSubtitlePosition,
        particleEffect: activeParticleEffect,
        demoSpeedMode: activeDemoSpeedMode,
        hookText,
        templateTitle,
        coupleNames,
        anniversaryLabel,
        highlights,
        ctaTitle,
        ctaButton,
        subtitles,
        ...(scriptSegments ? { scriptSegments } : {}),
        ...(segments ? { segments } : {}),
      }),
    [
      activeStyle,
      visualTheme,
      activeFontPreset,
      activeSubtitleStyle,
      activeSubtitlePosition,
      activeParticleEffect,
      activeDemoSpeedMode,
      hookText,
      templateTitle,
      coupleNames,
      anniversaryLabel,
      highlights,
      ctaTitle,
      ctaButton,
      subtitles,
      scriptSegments,
      segments,
    ]
  );

  const initialPayloadRef = useRef<string | null>(null);
  const lastSyncedPayloadRef = useRef<string | null>(null);

  useEffect(() => {
    const env = getRemotionEnvironment();
    if (env.isRendering) return;
    if (initialPayloadRef.current === null) {
      initialPayloadRef.current = syncablePayload;
      lastSyncedPayloadRef.current = syncablePayload;
      return;
    }
    if (syncablePayload === lastSyncedPayloadRef.current) return;

    const timer = setTimeout(() => {
      lastSyncedPayloadRef.current = syncablePayload;
      fetch(HQ_UPDATE_TIMELINE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: syncablePayload,
      }).catch(() => {
        /* abaikan diam-diam jika server HQ Workspace sedang mati */
      });
    }, 900);

    return () => clearTimeout(timer);
  }, [syncablePayload]);

  // Hitung batas 4 segmen secara adaptif dari timestamp `timeline-data.json` (1x VN Whisper tetap 100% sinkron)
  const minSceneFrames = Math.max(15, Math.round(0.8 * fps));
  const rawScene1End = segments
    ? Math.round(segments.hook.endSec * fps)
    : Math.round((3.5 / 28) * durationInFrames);
  const rawScene2End = segments
    ? Math.round(segments.demo.endSec * fps)
    : Math.round((16.5 / 28) * durationInFrames);
  const rawScene3End = segments
    ? Math.round(segments.highlights.endSec * fps)
    : Math.round((23.5 / 28) * durationInFrames);

  const scene1Duration = clamp(
    rawScene1End,
    minSceneFrames,
    Math.max(minSceneFrames, durationInFrames - minSceneFrames * 3)
  );
  const scene2End = clamp(
    rawScene2End,
    scene1Duration + minSceneFrames,
    Math.max(
      scene1Duration + minSceneFrames,
      durationInFrames - minSceneFrames * 2
    )
  );
  const scene3End = clamp(
    rawScene3End,
    scene2End + minSceneFrames,
    Math.max(scene2End + minSceneFrames, durationInFrames - minSceneFrames)
  );

  const scene2Duration = Math.max(1, scene2End - scene1Duration);
  const scene3Duration = Math.max(1, scene3End - scene2End);
  const scene4Duration = Math.max(1, durationInFrames - scene3End);

  // Kunci playbackRate minimal 1.0x (natural-1x: 1.0x + Auto-Loop, smart-fit: 1.0x..1.35x + Auto-Loop)
  const demoSegmentSec = Math.max(1.5, scene2Duration / fps);
  const {
    playbackRate: effectiveDemoPlaybackRate,
    loopDurationInFrames: demoLoopDurationInFrames,
  } = computeSafeDemoPlayback(
    activeDemoSpeedMode,
    demoClipDurationSec,
    demoSegmentSec,
    fps
  );

  // Transisi hidup antar segmen: halus untuk arsitektur kamera kontinu (bento / fullbleed), lebih punchy untuk hard-cut
  const cutPeak = computeCutPeak(frame, [scene1Duration, scene2End, scene3End]);
  const isContinuousCamera =
    activeStyle === "bento-camera-pan" || activeStyle === "fullbleed-instant";
  const punchScale =
    1 + cutPeak * (isContinuousCamera ? 0.012 : 0.042);
  const dissolveBlurPx =
    !isContinuousCamera && cutPeak > 0.35 ? (cutPeak - 0.35) * 4.2 : 0;
  const flashOpacity =
    cutPeak * (isContinuousCamera ? 0.1 : palette.isDark ? 0.24 : 0.3);

  const archProps: ArchitectureLayoutProps = {
    hookText,
    templateTitle,
    templateCode,
    coupleNames,
    anniversaryLabel,
    highlights,
    ctaTitle,
    ctaButton,
    demoVideoFile,
    demoPlaybackRate: effectiveDemoPlaybackRate,
    demoClipDurationSec,
    demoLoopDurationInFrames,
    demoStartFrame: scene1Duration,
    scene1Duration,
    scene2Duration,
    scene3Duration,
    scene4Duration,
    palette,
    fonts,
  };

  const renderArchitecture = () => {
    switch (activeStyle) {
      case "fullbleed-instant":
        return <FullBleedInstantArchitecture {...archProps} />;
      case "bento-camera-pan":
        return <BentoCameraPanArchitecture {...archProps} />;
      case "story-chat-reaction":
        return <StoryChatReactionArchitecture {...archProps} />;
      case "product-tilt":
        return <ProductTiltArchitecture {...archProps} />;
      case "kinetic-split":
        return <KineticSplitArchitecture {...archProps} />;
      case "classic-4step":
      default:
        return <Classic4StepArchitecture {...archProps} />;
    }
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        fontFamily: fonts.body,
        overflow: "hidden",
      }}
    >
      {/* Multi-Track Audio: Voiceover Penuh + BGM dengan Auto-Ducking */}
      <CinemaAudioTracks
        bgmFile={bgmFile}
        bgmVolume={bgmVolume}
        voFile={voFile}
        voVolume={voVolume}
        voStartSec={Math.max(0, voStartSec)}
        voDurationSec={voDurationSec}
      />

      {/* Lapisan Arsitektur Layout Utama (6 Arsitektur Modular) */}
      <AbsoluteFill
        style={{
          transform: `scale(${punchScale.toFixed(4)})`,
          filter:
            dissolveBlurPx > 0.05
              ? `blur(${dissolveBlurPx.toFixed(2)}px)`
              : undefined,
        }}
      >
        {renderArchitecture()}
      </AbsoluteFill>

      {/* Efek Partikel Latar Dinamis (100% Deterministik) */}
      <ParticleLayer particleEffect={activeParticleEffect} palette={palette} />

      {/* Kilau Light Flash Lembut pada Perpindahan 4 Segmen */}
      {flashOpacity > 0.005 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(circle at 50% 50%, ${hexToRgba(palette.accentColor, 0.72)} 0%, ${hexToRgba("#FFFFFF", 0.45)} 45%, transparent 100%)`,
            opacity: flashOpacity,
            mixBlendMode: palette.isDark ? "screen" : "overlay",
            zIndex: 18,
          }}
        />
      )}

      {/* 4 Gaya Subtitle & Posisi Dinamis Anti-Tabrakan per Arsitektur */}
      <SubtitleOverlay
        subtitles={subtitles}
        words={words}
        subtitleStyle={activeSubtitleStyle}
        subtitlePosition={activeSubtitlePosition}
        fontPreset={activeFontPreset}
        fonts={fonts}
        palette={palette}
        videoStyle={activeStyle}
        scene1End={scene1Duration}
        scene3End={scene3End}
      />
    </AbsoluteFill>
  );
};
