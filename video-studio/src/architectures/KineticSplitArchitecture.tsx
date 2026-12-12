import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DemoScreenVideo } from "./DemoScreenVideo";
import {
  contrastTextForHex,
  ExtractedPalette,
  hexToRgba,
  ResolvedFontPair,
  THEME,
} from "../truelove/types";
import type { ArchitectureLayoutProps } from "./types";

const KineticScene1Hook: React.FC<{
  hookText: string;
  templateCode: string;
  duration: number;
  palette: ExtractedPalette;
  headingFont: string;
}> = ({ hookText, templateCode, duration, palette, headingFont }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const words = hookText.trim().split(/\s+/).filter(Boolean);
  const wordGap = Math.max(
    3,
    Math.min(6, Math.floor((duration * 0.55) / Math.max(1, words.length)))
  );
  const exitOpacity = interpolate(
    frame,
    [Math.max(20, duration - 10), duration],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        justifyContent: "center",
        alignItems: "center",
        padding: "0 72px",
        opacity: exitOpacity,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 96,
          padding: "10px 24px",
          borderRadius: 12,
          backgroundColor: palette.accentColor,
          color: contrastTextForHex(palette.accentColor),
          fontFamily: THEME.fonts.mono,
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
        }}
      >
        TRUELOVE // {templateCode}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          columnGap: 24,
          rowGap: 18,
          textAlign: "center",
        }}
      >
        {words.map((word, idx) => {
          const s = spring({
            frame: frame - idx * wordGap,
            fps,
            config: { damping: 12, stiffness: 250, mass: 0.6 },
          });
          const highlight = idx % 3 === 2 || idx === words.length - 1;
          return (
            <span
              key={idx}
              style={{
                display: "inline-block",
                fontFamily: headingFont,
                fontSize: words.length > 7 ? 78 : 92,
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                textTransform: "uppercase",
                color: highlight ? palette.accentColor : palette.textPrimary,
                opacity: interpolate(s, [0, 0.4, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                transform: `translateY(${interpolate(s, [0, 1], [54, 0])}px) scale(${interpolate(s, [0, 1], [0.75, 1])})`,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const KineticScene2Split: React.FC<{
  templateTitle: string;
  templateCode: string;
  demoVideoFile: string;
  demoPlaybackRate: number;
  demoLoopDurationInFrames: number;
  duration: number;
  palette: ExtractedPalette;
  fonts: ResolvedFontPair;
}> = ({
  templateTitle,
  templateCode,
  demoVideoFile,
  demoPlaybackRate,
  demoLoopDurationInFrames,
  duration,
  palette,
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const topSpring = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 180 },
  });
  const cardSpring = spring({
    frame: frame - 6,
    fps,
    config: { damping: 15, stiffness: 165 },
  });
  const breathingFloat = Math.sin(frame * 0.06) * 6;
  const progressPct = interpolate(frame, [0, duration], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        padding: "76px 48px 250px",
        display: "flex",
        flexDirection: "column",
        gap: 30,
      }}
    >
      {/* Top Split Header Panel */}
      <div
        style={{
          padding: "36px 38px",
          borderRadius: 34,
          backgroundColor: palette.bgSecondary,
          border: `2px solid ${hexToRgba(palette.accentColor, 0.45)}`,
          opacity: interpolate(topSpring, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(topSpring, [0, 1], [-48, 0])}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <span
            style={{
              fontFamily: THEME.fonts.mono,
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: palette.accentColor,
              textTransform: "uppercase",
            }}
          >
            LIVE DEMO • {templateCode}
          </span>
          <span
            style={{
              fontFamily: THEME.fonts.mono,
              fontSize: 20,
              fontWeight: 700,
              color: palette.textMuted,
            }}
          >
            {Math.round(progressPct)}%
          </span>
        </div>
        <div
          style={{
            fontFamily: fonts.heading,
            fontSize: 52,
            fontWeight: 900,
            color: palette.textPrimary,
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
          }}
        >
          {templateTitle}
        </div>
        {/* Progress bar */}
        <div
          style={{
            marginTop: 22,
            height: 8,
            borderRadius: 999,
            backgroundColor: hexToRgba(palette.textPrimary, 0.14),
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: "100%",
              borderRadius: 999,
              backgroundColor: palette.accentColor,
            }}
          />
        </div>
      </div>

      {/* Bottom Split Rounded Video Card */}
      <div
        style={{
          flex: 1,
          borderRadius: 42,
          overflow: "hidden",
          border: `3px solid ${palette.accentColor}`,
          backgroundColor: palette.bgSecondary,
          boxShadow: `0 28px 72px rgba(0,0,0,0.45)`,
          opacity: interpolate(cardSpring, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(cardSpring, [0, 1], [70, 0]) + breathingFloat}px) scale(${interpolate(cardSpring, [0, 1], [0.94, 1])})`,
        }}
      >
        <DemoScreenVideo
          src={demoVideoFile}
          startFrame={0}
          premountFor={30}
          playbackRate={demoPlaybackRate}
          clipDurationInFrames={demoLoopDurationInFrames}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
    </AbsoluteFill>
  );
};

const KineticScene3Highlights: React.FC<{
  highlights: string[];
  duration: number;
  palette: ExtractedPalette;
  fonts: ResolvedFontPair;
}> = ({ highlights, duration, palette, fonts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardGap = Math.max(12, Math.round(duration * 0.16));
  const exitSlide = interpolate(
    frame,
    [Math.max(20, duration - 12), duration],
    [0, -1100],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        justifyContent: "center",
        padding: "0 58px 180px",
        transform: `translateX(${exitSlide}px)`,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        {highlights.map((item, idx) => {
          const s = spring({
            frame: frame - idx * cardGap,
            fps,
            config: { damping: 13, stiffness: 220, mass: 0.7 },
          });
          const fromDir = idx % 2 === 0 ? -960 : 960;
          return (
            <div
              key={idx}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 30,
                padding: "36px 38px",
                borderRadius: 32,
                backgroundColor: palette.bgSecondary,
                border: `2.5px solid ${palette.accentColor}`,
                boxShadow: "0 20px 54px rgba(0,0,0,0.35)",
                transform: `translateX(${interpolate(s, [0, 1], [fromDir, 0])}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: 82,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: palette.accentColor,
                  flexShrink: 0,
                }}
              >
                0{idx + 1}
              </div>
              <div
                style={{
                  fontFamily: fonts.body,
                  fontSize: 40,
                  fontWeight: 800,
                  lineHeight: 1.2,
                  color: palette.textPrimary,
                }}
              >
                {item}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const KineticScene4Cta: React.FC<{
  ctaTitle: string;
  ctaButton: string;
  templateCode: string;
  palette: ExtractedPalette;
  fonts: ResolvedFontPair;
}> = ({ ctaTitle, ctaButton, templateCode, palette, fonts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSpring = spring({
    frame: frame - 3,
    fps,
    config: { damping: 14, stiffness: 200 },
  });
  const btnSpring = spring({
    frame: frame - 12,
    fps,
    config: { damping: 12, stiffness: 210 },
  });
  const pulse = 1 + Math.sin(frame * 0.2) * 0.035;
  const btnText = contrastTextForHex(palette.accentColor);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        justifyContent: "center",
        alignItems: "center",
        padding: "0 72px",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontFamily: THEME.fonts.mono,
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: "0.28em",
          color: palette.accentColor,
          marginBottom: 24,
          opacity: interpolate(titleSpring, [0, 1], [0, 1]),
        }}
      >
        TRUELOVE // {templateCode.toUpperCase()}
      </div>
      <div
        style={{
          fontFamily: fonts.heading,
          fontSize: 74,
          fontWeight: 900,
          lineHeight: 1.12,
          letterSpacing: "-0.025em",
          color: palette.textPrimary,
          marginBottom: 56,
          opacity: interpolate(titleSpring, [0, 1], [0, 1]),
          transform: `scale(${interpolate(titleSpring, [0, 1], [0.88, 1])})`,
        }}
      >
        {ctaTitle}
      </div>
      <div
        style={{
          padding: "32px 68px",
          borderRadius: 999,
          backgroundColor: palette.accentColor,
          color: btnText,
          fontFamily: fonts.body,
          fontSize: 38,
          fontWeight: 900,
          boxShadow: `0 22px 60px ${hexToRgba(palette.accentColor, 0.48)}`,
          opacity: interpolate(btnSpring, [0, 1], [0, 1]),
          transform: `scale(${interpolate(btnSpring, [0, 1], [0.8, 1]) * pulse})`,
        }}
      >
        {ctaButton} →
      </div>
    </AbsoluteFill>
  );
};

/**
 * Arsitektur 6: Kinetic Split (Tipografi Kinetik Cepat + Split Atas-Bawah + Kartu Angka 01/02/03)
 */
export const KineticSplitArchitecture: React.FC<ArchitectureLayoutProps> = ({
  hookText,
  templateTitle,
  templateCode,
  highlights,
  ctaTitle,
  ctaButton,
  demoVideoFile,
  demoPlaybackRate,
  demoLoopDurationInFrames,
  demoStartFrame,
  scene1Duration,
  scene2Duration,
  scene3Duration,
  scene4Duration,
  palette,
  fonts,
}) => {
  const s2End = scene1Duration + scene2Duration;
  const s3End = s2End + scene3Duration;

  return (
    <AbsoluteFill style={{ backgroundColor: palette.bgPrimary }}>
      <Sequence
        durationInFrames={scene1Duration}
        name="Kinetic Split — Adegan 1 Kinetic Hook"
      >
        <KineticScene1Hook
          hookText={hookText}
          templateCode={templateCode}
          duration={scene1Duration}
          palette={palette}
          headingFont={fonts.heading}
        />
      </Sequence>
      <Sequence
        from={demoStartFrame}
        durationInFrames={scene2Duration}
        premountFor={30}
        name="Kinetic Split — Adegan 2 Split Atas-Bawah"
      >
        <KineticScene2Split
          templateTitle={templateTitle}
          templateCode={templateCode}
          demoVideoFile={demoVideoFile}
          demoPlaybackRate={demoPlaybackRate}
          demoLoopDurationInFrames={demoLoopDurationInFrames}
          duration={scene2Duration}
          palette={palette}
          fonts={fonts}
        />
      </Sequence>
      <Sequence
        from={s2End}
        durationInFrames={scene3Duration}
        name="Kinetic Split — Adegan 3 Highlights 01-03"
      >
        <KineticScene3Highlights
          highlights={highlights}
          duration={scene3Duration}
          palette={palette}
          fonts={fonts}
        />
      </Sequence>
      <Sequence
        from={s3End}
        durationInFrames={scene4Duration}
        name="Kinetic Split — Adegan 4 CTA"
      >
        <KineticScene4Cta
          ctaTitle={ctaTitle}
          ctaButton={ctaButton}
          templateCode={templateCode}
          palette={palette}
          fonts={fonts}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
