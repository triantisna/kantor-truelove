import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  contrastTextForHex,
  ExtractedPalette,
  FontPresetId,
  hexToRgba,
  relativeLuminance,
  ResolvedFontPair,
  SubtitleCue,
  SubtitlePositionId,
  SubtitleStyleId,
  THEME,
  VideoStyleId,
  VISUAL_THEME_PRESETS,
  WordTiming,
} from "../types";

type SubtitleOverlayProps = {
  subtitles: SubtitleCue[];
  words?: WordTiming[];
  subtitleStyle?: SubtitleStyleId;
  subtitlePosition?: SubtitlePositionId;
  fontPreset?: FontPresetId;
  fonts?: ResolvedFontPair;
  palette?: ExtractedPalette;
  videoStyle?: VideoStyleId;
  scene1End?: number;
  scene3End?: number;
};

function getCueBoundsMs(cue: SubtitleCue): { startMs: number; endMs: number } {
  const startMs =
    typeof cue.startMs === "number" && Number.isFinite(cue.startMs)
      ? Math.max(0, Math.round(cue.startMs))
      : Math.max(0, Math.round(cue.startSec * 1000));
  const endMs =
    typeof cue.endMs === "number" && Number.isFinite(cue.endMs)
      ? Math.max(startMs + 50, Math.round(cue.endMs))
      : Math.max(startMs + 50, Math.round(cue.endSec * 1000));
  return { startMs, endMs };
}

function getWordBoundsMs(w: WordTiming): { startMs: number; endMs: number } {
  const startMs =
    typeof w.startMs === "number" && Number.isFinite(w.startMs)
      ? Math.max(0, Math.round(w.startMs))
      : Math.max(0, Math.round(w.startSec * 1000));
  const endMs =
    typeof w.endMs === "number" && Number.isFinite(w.endMs)
      ? Math.max(startMs + 25, Math.round(w.endMs))
      : Math.max(startMs + 25, Math.round(w.endSec * 1000));
  return { startMs, endMs };
}

type ResolvedLineWord = {
  word: string;
  startMs: number;
  endMs: number;
  startSec: number;
  endSec: number;
};

function buildLineWords(cue: SubtitleCue, words?: WordTiming[]): ResolvedLineWord[] {
  const tokens = cue.text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const { startMs: lineStartMs, endMs: lineEndMs } = getCueBoundsMs(cue);

  // Pencocokan ketat di dalam rentang baris [lineStartMs, lineEndMs] tanpa overlap ke baris tetangga
  if (Array.isArray(words) && words.length > 0) {
    const matched: ResolvedLineWord[] = [];
    for (const w of words) {
      const text = w.word.trim();
      if (!text) continue;
      const { startMs, endMs } = getWordBoundsMs(w);
      if (startMs >= lineStartMs && endMs <= lineEndMs) {
        matched.push({
          word: text,
          startMs,
          endMs,
          startSec: startMs / 1000,
          endSec: endMs / 1000,
        });
      }
    }
    if (matched.length === tokens.length) {
      return matched;
    }
  }

  // Fallback berbobot panjang huruf langsung dari cue.text di dalam [lineStartMs, lineEndMs] (anti-duplikasi)
  const weights = tokens.map((tok) => {
    const letters = tok.replace(/[^a-zA-Z0-9]/g, "").length;
    const punct = /[.!?]$/.test(tok) ? 2.0 : /[,;:]$/.test(tok) ? 1.2 : 0;
    return Math.max(2, letters) + punct;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || tokens.length;
  const spanMs = Math.max(100, lineEndMs - lineStartMs);

  const built: ResolvedLineWord[] = [];
  let cursorMs = lineStartMs;
  let accum = 0;
  for (let idx = 0; idx < tokens.length; idx++) {
    accum += weights[idx];
    const isLast = idx === tokens.length - 1;
    const wStartMs = cursorMs;
    const wEndMs = isLast
      ? lineEndMs
      : Math.max(wStartMs + 30, Math.round(lineStartMs + (spanMs * accum) / totalWeight));
    built.push({
      word: tokens[idx],
      startMs: wStartMs,
      endMs: wEndMs,
      startSec: wStartMs / 1000,
      endSec: wEndMs / 1000,
    });
    cursorMs = wEndMs;
  }
  return built;
}

function computeDynamicBottomPercent(
  frame: number,
  position: SubtitlePositionId,
  videoStyle?: VideoStyleId,
  scene1End?: number,
  scene3End?: number
): number {
  const hasBottomCtaCard =
    videoStyle === "fullbleed-instant" ||
    videoStyle === "story-chat-reaction" ||
    videoStyle === "bento-camera-pan";

  const glide = 10;
  const ctaLift =
    hasBottomCtaCard && typeof scene3End === "number"
      ? interpolate(
          frame,
          [Math.max(0, scene3End - glide), scene3End + glide],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.inOut(Easing.cubic),
          }
        )
      : 0;

  if (position !== "center-dynamic") {
    // Tetap di zona aman 17%, namun otomatis naik mulus ke 34% saat kartu CTA bawah muncul agar anti-tabrakan
    return 17 + ctaLift * 17;
  }
  if (typeof scene1End !== "number" || typeof scene3End !== "number") {
    return 17 + ctaLift * 17;
  }

  // Adegan Hook: 38% (atau 22% pada fullbleed agar tak menabrak hook atas), turun ke 16% saat Demo/Highlights, naik ke 38% saat CTA
  const hookBase = videoStyle === "fullbleed-instant" ? 22 : 38;
  const downProgress = interpolate(
    frame,
    [Math.max(0, scene1End - glide), scene1End + glide],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    }
  );
  const upProgress = interpolate(
    frame,
    [Math.max(scene1End + glide, scene3End - glide), scene3End + glide],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    }
  );

  return hookBase - downProgress * (hookBase - 16) + upProgress * 22;
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  subtitles,
  words,
  subtitleStyle = "capcut-pop",
  subtitlePosition = "bottom-safe",
  fontPreset = "montserrat",
  fonts,
  palette = VISUAL_THEME_PRESETS["cinema-velvet"],
  videoStyle = "fullbleed-instant",
  scene1End,
  scene3End,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const currentMs = (frame / fps) * 1000;

  // Pencarian deterministik & anti-kedip dengan interval setengah terbuka [startMs, endMs)
  const activeCue = subtitles.find((cue) => {
    if (cue.text.trim().length === 0) return false;
    const { startMs, endMs } = getCueBoundsMs(cue);
    return currentMs >= startMs && currentMs < endMs;
  });

  if (!activeCue) {
    return null;
  }

  const { startMs: cueStartMs, endMs: cueEndMs } = getCueBoundsMs(activeCue);
  const startFrame = Math.round((cueStartMs / 1000) * fps);
  const endFrame = Math.max(startFrame + 1, Math.round((cueEndMs / 1000) * fps));
  const localFrame = Math.max(0, frame - startFrame);
  const remainingFrames = Math.max(0, endFrame - frame);

  const enterSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 220, mass: 0.65 },
  });

  const exitOpacity = interpolate(remainingFrames, [0, 3], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const baseOpacity =
    interpolate(enterSpring, [0, 0.45, 1], [0, 1, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) * exitOpacity;

  const bottomPct = computeDynamicBottomPercent(
    frame,
    subtitlePosition,
    videoStyle,
    scene1End,
    scene3End
  );

  const subtitleFont = fonts?.subtitle ?? THEME.fonts.sans;
  const editorialFont = fonts?.editorial ?? THEME.fonts.serif;
  const isHandwriting = fontPreset === "caveat";

  // Warna sorotan terang ber-kontras tinggi untuk gaya CapCut Pop-Up
  const capcutHighlightColor =
    relativeLuminance(palette.accentColor) >= 0.42
      ? palette.accentColor
      : "#FFD54F";

  const lineWords =
    subtitleStyle === "capcut-pop" || subtitleStyle === "karaoke-pill"
      ? buildLineWords(activeCue, words)
      : [];

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: `${bottomPct.toFixed(2)}%`,
        paddingLeft: 54,
        paddingRight: 54,
        zIndex: 24,
      }}
    >
      {/* 1. CAPCUT POP-UP MEMBAL (Tanpa kotak latar gelap, outline gelap tebal + spring scale 1.18) */}
      {subtitleStyle === "capcut-pop" && (
        <div
          style={{
            maxWidth: 960,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "baseline",
            columnGap: 16,
            rowGap: 10,
            textAlign: "center",
            opacity: baseOpacity,
            transform: `translateY(${interpolate(enterSpring, [0, 1], [14, 0])}px)`,
          }}
        >
          {lineWords.map((w, idx) => {
            const isSpokenNow =
              currentMs >= w.startMs && currentMs < w.endMs;
            const popSpring = isSpokenNow
              ? spring({
                  frame: Math.max(0, frame - Math.round((w.startMs / 1000) * fps)),
                  fps,
                  config: { damping: 12, stiffness: 220, mass: 0.65 },
                })
              : 0;
            const wordScale = isSpokenNow
              ? interpolate(popSpring, [0, 1], [0.96, 1.18])
              : 1;
            const wordLift = isSpokenNow
              ? interpolate(popSpring, [0, 1], [6, -4])
              : 0;

            return (
              <span
                key={`${idx}-${w.startSec}`}
                style={{
                  display: "inline-block",
                  fontFamily: subtitleFont,
                  fontSize: isHandwriting ? 60 : 52,
                  fontWeight: 900,
                  lineHeight: 1.16,
                  letterSpacing: isHandwriting ? "0.01em" : "0.015em",
                  textTransform: isHandwriting ? "none" : "uppercase",
                  color: isSpokenNow ? capcutHighlightColor : "#FFFFFF",
                  WebkitTextStroke: "3px #0B0609",
                  paintOrder: "stroke fill",
                  textShadow: isSpokenNow
                    ? `0 5px 0 #0B0609, 0 0 24px ${hexToRgba(capcutHighlightColor, 0.6)}, 0 10px 26px rgba(0, 0, 0, 0.9)`
                    : "0 5px 0 #0B0609, 0 8px 22px rgba(0, 0, 0, 0.88)",
                  transform: `translateY(${wordLift}px) scale(${wordScale})`,
                }}
              >
                {w.word}
              </span>
            );
          })}
        </div>
      )}

      {/* 2. KARAOKE PILL (Latar tipis, kata aktif dibungkus kapsul accentColor + spring) */}
      {subtitleStyle === "karaoke-pill" && (
        <div
          style={{
            maxWidth: 960,
            padding: "16px 26px",
            borderRadius: 24,
            backgroundColor: "rgba(12, 8, 12, 0.56)",
            border: `1px solid ${hexToRgba(palette.accentColor, 0.34)}`,
            boxShadow: "0 12px 32px rgba(0, 0, 0, 0.42)",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            columnGap: 10,
            rowGap: 8,
            opacity: baseOpacity,
            transform: `translateY(${interpolate(enterSpring, [0, 1], [16, 0])}px) scale(${interpolate(enterSpring, [0, 1], [0.95, 1])})`,
          }}
        >
          {lineWords.map((w, idx) => {
            const isSpokenNow =
              currentMs >= w.startMs && currentMs < w.endMs;
            const pillSpring = isSpokenNow
              ? spring({
                  frame: Math.max(0, frame - Math.round((w.startMs / 1000) * fps)),
                  fps,
                  config: { damping: 14, stiffness: 250, mass: 0.55 },
                })
              : 0;
            const pillScale = isSpokenNow
              ? interpolate(pillSpring, [0, 1], [0.96, 1.07])
              : 1;
            const activeColor = contrastTextForHex(palette.accentColor);

            return (
              <span
                key={`${idx}-${w.startSec}`}
                style={{
                  display: "inline-block",
                  padding: isSpokenNow ? "6px 16px" : "6px 6px",
                  borderRadius: 14,
                  backgroundColor: isSpokenNow
                    ? palette.accentColor
                    : "transparent",
                  boxShadow: isSpokenNow
                    ? `0 6px 20px ${hexToRgba(palette.accentColor, 0.48)}`
                    : "none",
                  fontFamily: subtitleFont,
                  fontSize: isHandwriting ? 48 : 40,
                  fontWeight: isSpokenNow ? 800 : 700,
                  lineHeight: 1.22,
                  color: isSpokenNow ? activeColor : "#FAF6F0",
                  textShadow: isSpokenNow
                    ? "none"
                    : "0 2px 10px rgba(0, 0, 0, 0.8)",
                  transform: `scale(${pillScale})`,
                }}
              >
                {w.word}
              </span>
            );
          })}
        </div>
      )}

      {/* 3. SMOOTH RISE (Muncul per baris halus dari bawah dalam kapsul gelap elegan) */}
      {subtitleStyle === "smooth-rise" && (
        <div
          style={{
            maxWidth: 920,
            padding: "18px 32px",
            borderRadius: 22,
            backgroundColor: palette.isDark
              ? "rgba(13, 7, 10, 0.82)"
              : "rgba(26, 22, 20, 0.86)",
            border: `1.5px solid ${hexToRgba(palette.accentColor, 0.48)}`,
            boxShadow: "0 14px 36px rgba(0, 0, 0, 0.52)",
            textAlign: "center",
            opacity: baseOpacity,
            transform: `translateY(${interpolate(enterSpring, [0, 1], [28, 0])}px) scale(${interpolate(enterSpring, [0, 1], [0.96, 1])})`,
          }}
        >
          <span
            style={{
              fontFamily: subtitleFont,
              fontSize: isHandwriting ? 48 : 38,
              fontWeight: 700,
              lineHeight: 1.3,
              letterSpacing: "-0.01em",
              color: "#FFFFFF",
              textShadow: "0 2px 10px rgba(0, 0, 0, 0.85)",
            }}
          >
            {activeCue.text}
          </span>
        </div>
      )}

      {/* 4. EDITORIAL SERIF (Serif halus tanpa kotak blok, bayangan lembut + fade anggun) */}
      {subtitleStyle === "editorial-serif" && (
        <div
          style={{
            maxWidth: 900,
            padding: "8px 20px",
            textAlign: "center",
            opacity:
              interpolate(localFrame, [0, 9], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.out(Easing.cubic),
              }) * exitOpacity,
            transform: `translateY(${interpolate(localFrame, [0, 10], [10, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.out(Easing.cubic),
            })}px)`,
          }}
        >
          <span
            style={{
              fontFamily: editorialFont,
              fontSize: 44,
              fontWeight: 600,
              fontStyle: "italic",
              lineHeight: 1.32,
              letterSpacing: "0.01em",
              color: "#FAF6F0",
              textShadow:
                "0 3px 16px rgba(0, 0, 0, 0.92), 0 1px 4px rgba(0, 0, 0, 0.95)",
            }}
          >
            {activeCue.text}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
