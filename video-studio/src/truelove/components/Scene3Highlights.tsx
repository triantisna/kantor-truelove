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
  ExtractedPalette,
  hexToRgba,
  ResolvedFontPair,
  THEME,
  VISUAL_THEME_PRESETS,
} from "../types";

type Scene3Props = {
  highlights: string[];
  templateCode: string;
  sceneDurationInFrames: number;
  palette?: ExtractedPalette;
  fonts?: ResolvedFontPair;
};

const HighlightIcon: React.FC<{ index: number; accent: string }> = ({
  index,
  accent,
}) => {
  const iconIndex = index % 3;

  if (iconIndex === 0) {
    return (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
        <rect
          x="4"
          y="10"
          width="16"
          height="11"
          rx="3"
          stroke={accent}
          strokeWidth="1.8"
        />
        <path
          d="M8 10V7.5C8 5.01 9.79 3 12 3C14.21 3 16 5.01 16 7.5V10"
          stroke={accent}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="12" cy="15.5" r="1.7" fill={accent} />
      </svg>
    );
  }

  if (iconIndex === 1) {
    return (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
        <path
          d="M9 18V6.5L19 4.5V16"
          stroke={accent}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="6.5" cy="18" r="2.5" stroke={accent} strokeWidth="1.8" />
        <circle cx="16.5" cy="16" r="2.5" stroke={accent} strokeWidth="1.8" />
      </svg>
    );
  }

  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2.5L14.4 9.2L21 11.5L14.4 13.8L12 20.5L9.6 13.8L3 11.5L9.6 9.2L12 2.5Z"
        stroke={accent}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="18.5" cy="5.5" r="1.3" fill={accent} />
    </svg>
  );
};

export const Scene3Highlights: React.FC<Scene3Props> = ({
  highlights,
  templateCode,
  sceneDurationInFrames,
  palette = VISUAL_THEME_PRESETS["cinema-velvet"],
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const headingFont = fonts?.heading ?? THEME.fonts.serif;
  const bodyFont = fonts?.body ?? THEME.fonts.sans;

  const headingSpring = spring({
    frame: frame - 4,
    fps,
    config: { damping: 16, stiffness: 165 },
  });

  const exitStart = Math.max(40, sceneDurationInFrames - 15);
  const exitProgress = interpolate(
    frame,
    [exitStart, sceneDurationInFrames],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );
  const exitOpacity = 1 - exitProgress;
  const exitScale = interpolate(exitProgress, [0, 1], [1, 0.95]);
  const cardGap = Math.max(16, Math.round(sceneDurationInFrames * 0.16));

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 500,
        paddingLeft: 66,
        paddingRight: 66,
        opacity: exitOpacity,
        transform: `scale(${exitScale})`,
      }}
    >
      {/* Adaptive bottom gradient scrim so cards remain high-contrast over phone */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 1420,
          background: `linear-gradient(180deg, transparent 0%, ${hexToRgba(palette.bgPrimary, 0.8)} 26%, ${hexToRgba(palette.bgPrimary, 0.96)} 58%, ${palette.bgPrimary} 100%)`,
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 940,
          display: "flex",
          flexDirection: "column",
          gap: 24,
          zIndex: 2,
        }}
      >
        {/* Section Kicker */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginBottom: 10,
            opacity: interpolate(headingSpring, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(headingSpring, [0, 1], [26, 0])}px)`,
          }}
        >
          <span
            style={{
              fontFamily: THEME.fonts.mono,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "0.26em",
              color: palette.accentColor,
              textTransform: "uppercase",
              marginBottom: 12,
            }}
          >
            FITUR SPESIAL • {templateCode.toUpperCase()}
          </span>
          <div
            style={{
              fontFamily: headingFont,
              fontSize: 54,
              fontWeight: 700,
              color: palette.textPrimary,
              textAlign: "center",
              lineHeight: 1.15,
            }}
          >
            Semua Momen dalam{" "}
            <span style={{ color: palette.accentColor, fontStyle: "italic" }}>
              Satu Link
            </span>
          </div>
        </div>

        {/* 3 Rhythm-Paced Highlight Cards */}
        {highlights.map((item, idx) => {
          const delay = 10 + idx * cardGap;
          const cardSpring = spring({
            frame: frame - delay,
            fps,
            config: { damping: 14, stiffness: 190, mass: 0.78 },
          });

          const lineExtend = interpolate(
            frame,
            [delay + 6, delay + 26],
            [0, 100],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.out(Easing.cubic),
            }
          );

          const cardShimmerX = interpolate(
            frame,
            [delay + 12, delay + 42],
            [-260, 1080],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );

          const fromRight = idx % 2 === 1;
          const slideX = interpolate(
            cardSpring,
            [0, 1],
            [fromRight ? 90 : -90, 0]
          );
          const slideY = interpolate(cardSpring, [0, 1], [44, 0]);

          return (
            <div
              key={idx}
              style={{
                position: "relative",
                overflow: "hidden",
                borderRadius: 24,
                padding: "30px 34px 30px 42px",
                background: `linear-gradient(135deg, ${hexToRgba(palette.bgSecondary, 0.96)} 0%, ${hexToRgba(palette.bgPrimary, 0.96)} 100%)`,
                border: `1.5px solid ${hexToRgba(palette.accentColor, 0.45)}`,
                boxShadow: palette.isDark
                  ? `0 20px 52px rgba(0, 0, 0, 0.62), inset 0 1px 0 ${hexToRgba(palette.accentColor, 0.2)}`
                  : `0 14px 36px ${hexToRgba(palette.accentColor, 0.14)}`,
                opacity: interpolate(cardSpring, [0, 0.5, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                transform: `translateX(${slideX}px) translateY(${slideY}px) scale(${interpolate(cardSpring, [0, 1], [0.94, 1])})`,
              }}
            >
              {/* Left Accent Bar */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: 8,
                  background: `linear-gradient(180deg, ${palette.accentColor} 0%, ${hexToRgba(palette.accentColor, 0.65)} 100%)`,
                }}
              />

              {/* Moving Sheen Across Card */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: cardShimmerX,
                  width: 180,
                  background: `linear-gradient(90deg, transparent, ${hexToRgba(palette.accentColor, 0.16)}, transparent)`,
                  transform: "skewX(-20deg)",
                  pointerEvents: "none",
                }}
              />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 26,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 18,
                    backgroundColor: hexToRgba(palette.accentColor, 0.14),
                    border: `1px solid ${hexToRgba(palette.accentColor, 0.45)}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <HighlightIcon index={idx} accent={palette.accentColor} />
                </div>

                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      marginBottom: 8,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: THEME.fonts.mono,
                        fontSize: 16,
                        fontWeight: 700,
                        letterSpacing: "0.18em",
                        color: palette.accentColor,
                      }}
                    >
                      0{idx + 1}
                    </span>
                    <div
                      style={{
                        width: `${lineExtend * 0.45}%`,
                        maxWidth: 110,
                        height: 1.5,
                        background: `linear-gradient(90deg, ${palette.accentColor}, transparent)`,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontFamily: bodyFont,
                      fontSize: 36,
                      fontWeight: 700,
                      color: palette.textPrimary,
                      letterSpacing: "-0.01em",
                      lineHeight: 1.2,
                    }}
                  >
                    {item}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
