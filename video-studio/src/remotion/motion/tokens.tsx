import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FONT_FAMILIES } from "../../truelove/fonts";
import { hexToRgba } from "../../truelove/types";

export const TRUELOVE_LUXURY_TOKENS = {
  colors: {
    deepMidnightVelvet: "#09070C",
    velvetSurface: "#14101B",
    velvetElevated: "#1D1727",
    champagneGold: "#E6C78B",
    antiqueGold: "#C59B48",
    softRosePearl: "#F7EAEB",
    rosePearlMuted: "rgba(247, 234, 235, 0.72)",
    glassDark: "rgba(18, 14, 25, 0.78)",
    glassLight: "rgba(247, 234, 235, 0.08)",
    glassBorderGold: "rgba(230, 199, 139, 0.34)",
    glassBorderPearl: "rgba(247, 234, 235, 0.18)",
  },
  fonts: {
    editorialSerif: FONT_FAMILIES.playfair,
    cleanSans: FONT_FAMILIES.jakarta,
    displaySans: FONT_FAMILIES.montserrat,
  },
} as const;

/** Hash deterministik [0..1) tanpa Math.random() */
export function det(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const BOKEH_PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  baseX: 60 + det(i * 13 + 3) * 960,
  startY: det(i * 19 + 7) * 1920,
  speedY: 0.75 + det(i * 23 + 11) * 1.15,
  driftAmp: 16 + det(i * 29 + 13) * 26,
  driftFreq: 0.018 + det(i * 31 + 17) * 0.02,
  phase: det(i * 37 + 19) * Math.PI * 2,
  size: 18 + det(i * 41 + 23) * 54,
  pulseFreq: 0.045 + det(i * 43 + 29) * 0.045,
  isGold: i % 3 !== 2,
}));

export type LuxuryAmbientBackdropProps = {
  showBokeh?: boolean;
  vignetteStrength?: number;
};

/**
 * Latar mewah Deep Midnight Velvet (#09070C) dengan kilau Champagne Gold
 * & ambient bokeh particles 100% deterministik (<= 14 partikel ringan).
 */
export const LuxuryAmbientBackdrop: React.FC<LuxuryAmbientBackdropProps> = ({
  showBokeh = true,
  vignetteStrength = 0.65,
}) => {
  const frame = useCurrentFrame();
  const { colors } = TRUELOVE_LUXURY_TOKENS;

  const haloShiftY = Math.sin(frame * 0.025) * 34;
  const haloShiftX = Math.cos(frame * 0.02) * 24;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.deepMidnightVelvet,
        overflow: "hidden",
      }}
    >
      {/* Ambient Radial Velvet Glows */}
      <div
        style={{
          position: "absolute",
          top: -180 + haloShiftY,
          left: -140 + haloShiftX,
          width: 920,
          height: 920,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${hexToRgba(colors.champagneGold, 0.16)} 0%, ${hexToRgba(colors.antiqueGold, 0.06)} 44%, transparent 72%)`,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -240 - haloShiftY,
          right: -180 - haloShiftX,
          width: 980,
          height: 980,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${hexToRgba(colors.softRosePearl, 0.11)} 0%, ${hexToRgba("#4A2135", 0.22)} 42%, transparent 74%)`,
          pointerEvents: "none",
        }}
      />

      {/* Ambient Bokeh Particles (100% Deterministik) */}
      {showBokeh &&
        BOKEH_PARTICLES.map((p) => {
          const y =
            (((p.startY - frame * p.speedY) % 2060) + 2060) % 2060 - 70;
          const x =
            p.baseX + Math.sin(frame * p.driftFreq + p.phase) * p.driftAmp;
          const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(frame * p.pulseFreq + p.phase));
          const tint = p.isGold ? colors.champagneGold : colors.softRosePearl;

          return (
            <div
              key={p.id}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: p.size,
                height: p.size,
                borderRadius: "50%",
                background: `radial-gradient(circle, ${hexToRgba(tint, 0.55)} 0%, ${hexToRgba(tint, 0.14)} 52%, transparent 100%)`,
                opacity: 0.26 * pulse,
                pointerEvents: "none",
              }}
            />
          );
        })}

      {/* Soft Editorial Vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: `radial-gradient(ellipse at 50% 48%, transparent 45%, rgba(4, 3, 7, ${vignetteStrength}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
