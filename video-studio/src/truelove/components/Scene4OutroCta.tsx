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
  hexToRgba,
  ResolvedFontPair,
  THEME,
  VISUAL_THEME_PRESETS,
} from "../types";

type Scene4Props = {
  ctaTitle: string;
  ctaButton: string;
  templateCode: string;
  sceneDurationInFrames: number;
  palette?: ExtractedPalette;
  fonts?: ResolvedFontPair;
};

export const Scene4OutroCta: React.FC<Scene4Props> = ({
  ctaTitle,
  ctaButton,
  templateCode,
  sceneDurationInFrames,
  palette = VISUAL_THEME_PRESETS["cinema-velvet"],
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ctaBtnText = contrastTextForHex(palette.accentColor);
  const headingFont = fonts?.heading ?? THEME.fonts.serif;
  const bodyFont = fonts?.body ?? THEME.fonts.sans;

  const backdropFade = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const logoSpring = spring({
    frame: frame - 4,
    fps,
    config: { damping: 16, stiffness: 155, mass: 0.85 },
  });

  const titleSpring = spring({
    frame: frame - 14,
    fps,
    config: { damping: 15, stiffness: 150, mass: 0.9 },
  });

  const buttonSpring = spring({
    frame: frame - 24,
    fps,
    config: { damping: 13, stiffness: 175, mass: 0.85 },
  });

  const dividerWidth = interpolate(frame, [6, 30], [0, 260], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const buttonPulse =
    frame > 36 ? 1 + Math.sin((frame - 36) * 0.14) * 0.022 : 1;

  const sheen1 = interpolate(frame, [32, 66], [-220, 760], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });
  const secondSweepStart = Math.max(78, Math.round(sceneDurationInFrames * 0.62));
  const sheen2 = interpolate(
    frame,
    [secondSweepStart, secondSweepStart + 34],
    [-220, 760],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    }
  );
  const sheenPosition = frame < secondSweepStart ? sheen1 : sheen2;

  const haloScale = interpolate(frame, [0, 52], [0.65, 1.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 84px",
        opacity: backdropFade,
      }}
    >
      {/* Adaptive Finale Wash */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 80% 60% at 50% 48%, ${hexToRgba(palette.bgSecondary, 0.94)} 0%, ${hexToRgba(palette.bgPrimary, 0.98)} 60%, ${palette.bgPrimary} 100%)`,
        }}
      />

      {/* Accent Aperture Aura */}
      <div
        style={{
          position: "absolute",
          width: 780,
          height: 780,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${hexToRgba(palette.accentColor, 0.2)} 0%, ${hexToRgba(palette.accentColor, 0.05)} 44%, transparent 72%)`,
          transform: `scale(${haloScale})`,
        }}
      />

      {/* Centered Finale Stack */}
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          zIndex: 2,
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginBottom: 28,
            opacity: interpolate(logoSpring, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(logoSpring, [0, 1], [24, 0])}px)`,
          }}
        >
          <span style={{ color: palette.accentColor, fontSize: 18 }}>✦</span>
          <span
            style={{
              fontFamily: THEME.fonts.mono,
              fontSize: 20,
              letterSpacing: "0.3em",
              color: palette.accentColor,
              textTransform: "uppercase",
              fontWeight: 700,
            }}
          >
            {templateCode}
          </span>
          <span style={{ color: palette.accentColor, fontSize: 18 }}>✦</span>
        </div>

        {/* Typographic TRUELOVE Brand Logo */}
        <div
          style={{
            fontFamily: THEME.fonts.serif,
            fontSize: 108,
            fontWeight: 700,
            letterSpacing: "0.22em",
            paddingLeft: "0.22em",
            lineHeight: 1.05,
            backgroundImage: `linear-gradient(180deg, ${palette.textPrimary} 0%, ${palette.accentColor} 100%)`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            filter: `drop-shadow(0 10px 28px ${hexToRgba(palette.accentColor, 0.28)})`,
            opacity: interpolate(logoSpring, [0, 1], [0, 1]),
            transform: `scale(${interpolate(logoSpring, [0, 1], [0.88, 1])}) translateY(${interpolate(logoSpring, [0, 1], [30, 0])}px)`,
          }}
        >
          TRUELOVE
        </div>

        <div
          style={{
            marginTop: 14,
            fontFamily: THEME.fonts.sans,
            fontSize: 19,
            fontWeight: 600,
            letterSpacing: "0.36em",
            color: palette.textMuted,
            textTransform: "uppercase",
            opacity: interpolate(logoSpring, [0, 1], [0, 1]),
          }}
        >
          DIGITAL LOVE LETTERS &amp; ARCHIVES
        </div>

        <div
          style={{
            marginTop: 46,
            marginBottom: 46,
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              width: dividerWidth / 2,
              height: 1.5,
              background: `linear-gradient(90deg, transparent, ${palette.accentColor})`,
            }}
          />
          <div
            style={{
              width: 10,
              height: 10,
              backgroundColor: palette.accentColor,
              transform: "rotate(45deg)",
              opacity: interpolate(logoSpring, [0, 1], [0, 1]),
            }}
          />
          <div
            style={{
              width: dividerWidth / 2,
              height: 1.5,
              background: `linear-gradient(270deg, transparent, ${palette.accentColor})`,
            }}
          />
        </div>

        {/* CTA Headline */}
        <div
          style={{
            fontFamily: headingFont,
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.2,
            color: palette.textPrimary,
            maxWidth: 840,
            marginBottom: 64,
            textShadow: palette.isDark ? "0 10px 30px rgba(0, 0, 0, 0.65)" : "none",
            opacity: interpolate(titleSpring, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(titleSpring, [0, 1], [34, 0])}px)`,
          }}
        >
          {ctaTitle}
        </div>

        {/* Accent Pill CTA Button with Diagonal Light Sheen */}
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: 999,
            padding: "30px 68px",
            background: `linear-gradient(135deg, ${palette.accentColor} 0%, ${hexToRgba(palette.accentColor, 0.85)} 100%)`,
            boxShadow: `0 20px 52px ${hexToRgba(palette.accentColor, 0.42)}, 0 0 0 2px ${hexToRgba(palette.textPrimary, 0.25)} inset`,
            opacity: interpolate(buttonSpring, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(buttonSpring, [0, 1], [36, 0])}px) scale(${interpolate(buttonSpring, [0, 1], [0.86, 1]) * buttonPulse})`,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -40,
              bottom: -40,
              left: sheenPosition,
              width: 140,
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.65) 50%, transparent 100%)",
              transform: "skewX(-24deg)",
              pointerEvents: "none",
            }}
          />

          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 18,
              fontFamily: bodyFont,
              fontSize: 34,
              fontWeight: 800,
              letterSpacing: "0.02em",
              color: ctaBtnText,
            }}
          >
            <span>{ctaButton}</span>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12H19M19 12L13 6M19 12L13 18"
                stroke={ctaBtnText}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <div
          style={{
            marginTop: 34,
            fontFamily: THEME.fonts.sans,
            fontSize: 22,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: palette.textMuted,
            opacity: interpolate(frame, [34, 48], [0, 0.88], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          Instan • Link Privat • Siap Kirim Hari Ini
        </div>
      </div>
    </AbsoluteFill>
  );
};
