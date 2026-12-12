import React from "react";
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { hexToRgba } from "../../truelove/types";
import { TRUELOVE_LUXURY_TOKENS } from "./tokens";

export type KineticHeadlineProps = {
  lines: string[];
  startFrame?: number;
  mode?: "line" | "word";
  staggerFrames?: number;
  fontSize?: number;
  lineHeight?: number;
  color?: string;
  accentColor?: string;
  accentWords?: string[];
  fontFamily?: string;
  italic?: boolean;
  align?: "left" | "center" | "right";
  letterSpacing?: string;
  maxWidth?: number;
  showAccentRule?: boolean;
  style?: React.CSSProperties;
};

/**
 * 3. KineticHeadline
 * Tipografi besar editorial dengan animasi masked slide-up bertahap per baris atau per kata.
 * 100% deterministik berbasis spring() & interpolate().
 */
export const KineticHeadline: React.FC<KineticHeadlineProps> = ({
  lines,
  startFrame = 0,
  mode = "line",
  staggerFrames = 6,
  fontSize = 76,
  lineHeight = 1.12,
  color = TRUELOVE_LUXURY_TOKENS.colors.softRosePearl,
  accentColor = TRUELOVE_LUXURY_TOKENS.colors.champagneGold,
  accentWords = [],
  fontFamily = TRUELOVE_LUXURY_TOKENS.fonts.editorialSerif,
  italic = false,
  align = "center",
  letterSpacing = "-0.02em",
  maxWidth = 920,
  showAccentRule = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - startFrame;

  const normalizedAccentSet = new Set(
    accentWords.map((w) => w.trim().toLowerCase().replace(/[^a-z0-9]/gi, "")).filter(Boolean)
  );
  const isAccentWord = (word: string) => {
    if (normalizedAccentSet.size === 0) return false;
    const clean = word.trim().toLowerCase().replace(/[^a-z0-9]/gi, "");
    return normalizedAccentSet.has(clean);
  };

  const justifyContent =
    align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";

  const ruleProgress = interpolate(localFrame, [4, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  let globalWordIdx = 0;

  return (
    <div
      style={{
        width: "100%",
        maxWidth,
        display: "flex",
        flexDirection: "column",
        alignItems:
          align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center",
        textAlign: align,
        gap: Math.round(fontSize * 0.08),
        ...style,
      }}
    >
      {lines.map((rawLine, lineIdx) => {
        const lineText = rawLine.trim();
        if (!lineText) return null;

        if (mode === "word") {
          const words = lineText.split(/\s+/).filter(Boolean);
          return (
            <div
              key={lineIdx}
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent,
                columnGap: Math.round(fontSize * 0.24),
                rowGap: Math.round(fontSize * 0.06),
              }}
            >
              {words.map((word, wi) => {
                const idx = globalWordIdx++;
                const s = spring({
                  frame: Math.max(0, localFrame - idx * staggerFrames),
                  fps,
                  config: { damping: 18, stiffness: 175, mass: 0.75 },
                });
                const translateY = interpolate(s, [0, 1], [118, 0]);
                const rotateDeg = interpolate(s, [0, 1], [2.4, 0]);
                const opacity = interpolate(s, [0, 0.35, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const accent = isAccentWord(word);

                return (
                  <span
                    key={`${lineIdx}-${wi}`}
                    style={{
                      display: "inline-block",
                      overflow: "hidden",
                      paddingBottom: Math.round(fontSize * 0.08),
                      marginBottom: -Math.round(fontSize * 0.08),
                    }}
                  >
                    <span
                      style={{
                        display: "inline-block",
                        fontFamily,
                        fontSize,
                        fontWeight: 700,
                        fontStyle: italic || accent ? "italic" : "normal",
                        lineHeight,
                        letterSpacing,
                        color: accent ? accentColor : color,
                        textShadow: accent
                          ? `0 6px 28px ${hexToRgba(accentColor, 0.38)}`
                          : "0 8px 30px rgba(0, 0, 0, 0.55)",
                        opacity,
                        transform: `translateY(${translateY.toFixed(2)}%) rotate(${rotateDeg.toFixed(2)}deg)`,
                        transformOrigin: "left bottom",
                      }}
                    >
                      {word}
                    </span>
                  </span>
                );
              })}
            </div>
          );
        }

        // Mode 'line': masked slide-up presisi per baris
        const s = spring({
          frame: Math.max(0, localFrame - lineIdx * staggerFrames),
          fps,
          config: { damping: 18, stiffness: 160, mass: 0.8 },
        });
        const translateY = interpolate(s, [0, 1], [116, 0]);
        const rotateDeg = interpolate(s, [0, 1], [1.8, 0]);
        const opacity = interpolate(s, [0, 0.38, 1], [0, 1, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        const lineWords = lineText.split(/\s+/).filter(Boolean);

        return (
          <div
            key={lineIdx}
            style={{
              overflow: "hidden",
              paddingBottom: Math.round(fontSize * 0.1),
              marginBottom: -Math.round(fontSize * 0.1),
            }}
          >
            <div
              style={{
                fontFamily,
                fontSize,
                fontWeight: 700,
                fontStyle: italic ? "italic" : "normal",
                lineHeight,
                letterSpacing,
                color,
                textShadow: "0 8px 30px rgba(0, 0, 0, 0.55)",
                opacity,
                transform: `translateY(${translateY.toFixed(2)}%) rotate(${rotateDeg.toFixed(2)}deg)`,
                transformOrigin: "left bottom",
              }}
            >
              {lineWords.map((w, wi) => {
                const accent = isAccentWord(w);
                return (
                  <React.Fragment key={wi}>
                    {wi > 0 ? " " : ""}
                    <span
                      style={
                        accent
                          ? {
                              color: accentColor,
                              fontStyle: "italic",
                              textShadow: `0 6px 26px ${hexToRgba(accentColor, 0.4)}`,
                            }
                          : undefined
                      }
                    >
                      {w}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Garis Aksen Emas Tipis Editorial */}
      {showAccentRule && (
        <div
          style={{
            marginTop: 18,
            width: Math.round(140 * ruleProgress),
            height: 3,
            borderRadius: 999,
            background: `linear-gradient(90deg, transparent, ${accentColor}, ${TRUELOVE_LUXURY_TOKENS.colors.antiqueGold}, transparent)`,
            opacity: ruleProgress,
          }}
        />
      )}
    </div>
  );
};
