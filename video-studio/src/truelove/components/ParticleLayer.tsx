import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  ExtractedPalette,
  hexToRgba,
  ParticleEffectId,
  VISUAL_THEME_PRESETS,
} from "../types";

type ActiveParticleKind = "petals" | "gold-dust" | "stars" | "confetti";

type ParticleLayerProps = {
  particleEffect?: ParticleEffectId;
  palette?: ExtractedPalette;
};

/** Fungsi hash deterministik [0..1) tanpa Math.random() agar render frame-by-frame bebas kedip */
function det(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function resolveParticleKind(
  effect: ParticleEffectId,
  palette: ExtractedPalette
): ActiveParticleKind | "none" {
  if (effect === "none") return "none";
  if (effect !== "auto") return effect;
  switch (palette.motionArchetype) {
    case "warm-letter":
      return "petals";
    case "starlight-vow":
      return "stars";
    case "playful-polaroid":
      return "confetti";
    case "cinema-velvet":
    case "minimal-luxury":
    default:
      return "gold-dust";
  }
}

const PETAL_ITEMS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  baseX: 60 + det(i * 11 + 1) * 960,
  startY: det(i * 17 + 3) * 1920,
  speedY: 1.8 + det(i * 23 + 5) * 2.4,
  swayAmp: 26 + det(i * 29 + 7) * 44,
  swayFreq: 0.025 + det(i * 31 + 9) * 0.025,
  phase: det(i * 37 + 11) * Math.PI * 2,
  size: 18 + det(i * 41 + 13) * 20,
  rotSpeed: (det(i * 43 + 15) > 0.5 ? 1 : -1) * (1.2 + det(i * 47 + 17) * 1.8),
  tiltFreq: 0.05 + det(i * 53 + 19) * 0.05,
  opacity: 0.36 + det(i * 59 + 21) * 0.38,
}));

const GOLD_ITEMS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  baseX: 50 + det(i * 13 + 2) * 980,
  startY: det(i * 19 + 4) * 1920,
  speedY: 0.9 + det(i * 23 + 6) * 1.6,
  driftAmp: 14 + det(i * 29 + 8) * 24,
  driftFreq: 0.02 + det(i * 31 + 10) * 0.025,
  phase: det(i * 37 + 12) * Math.PI * 2,
  size: 5 + det(i * 41 + 14) * 14,
  pulseFreq: 0.06 + det(i * 43 + 16) * 0.07,
  baseOpacity: 0.22 + det(i * 47 + 18) * 0.45,
}));

const STAR_ITEMS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  x: 40 + det(i * 17 + 5) * 1000,
  y: 40 + det(i * 23 + 9) * 1800,
  size: 4 + det(i * 29 + 13) * 12,
  twinkleFreq: 0.07 + det(i * 31 + 17) * 0.12,
  phase: det(i * 37 + 21) * Math.PI * 2,
  isFourPoint: i % 3 === 0,
}));

const CONFETTI_ITEMS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  baseX: 50 + det(i * 11 + 7) * 980,
  startY: det(i * 19 + 11) * 1920,
  speedY: 2.2 + det(i * 23 + 13) * 2.8,
  swayAmp: 18 + det(i * 29 + 17) * 32,
  swayFreq: 0.03 + det(i * 31 + 19) * 0.03,
  phase: det(i * 37 + 23) * Math.PI * 2,
  w: 10 + det(i * 41 + 29) * 14,
  h: 6 + det(i * 43 + 31) * 9,
  rotSpeed: (det(i * 47 + 37) > 0.5 ? 1 : -1) * (2.2 + det(i * 53 + 41) * 3.0),
  colorIdx: i % 5,
}));

export const ParticleLayer: React.FC<ParticleLayerProps> = ({
  particleEffect = "auto",
  palette = VISUAL_THEME_PRESETS["cinema-velvet"],
}) => {
  const frame = useCurrentFrame();
  const kind = resolveParticleKind(particleEffect, palette);

  if (kind === "none") return null;

  const confettiColors = [
    palette.accentColor,
    "#FFD54F",
    "#FF6B8B",
    "#7BDFF2",
    palette.isDark ? "#FAF6F0" : "#8B5CF6",
  ];

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 12,
      }}
    >
      {/* 1. PETALS — Kelopak mawar melayang turun dengan ayunan sinusoidal & rotasi 3D */}
      {kind === "petals" &&
        PETAL_ITEMS.map((p) => {
          const y = ((p.startY + frame * p.speedY) % 2040) - 60;
          const x = p.baseX + Math.sin(frame * p.swayFreq + p.phase) * p.swayAmp;
          const rotZ = frame * p.rotSpeed + p.phase * 40;
          const rotY = Math.sin(frame * p.tiltFreq + p.phase) * 58;
          const petalFill =
            p.id % 3 === 0
              ? palette.accentColor
              : p.id % 2 === 0
                ? "#F48FB1"
                : "#F8BBD0";

          return (
            <div
              key={p.id}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: p.size,
                height: p.size * 1.25,
                opacity: p.opacity,
                transform: `perspective(400px) rotateZ(${rotZ}deg) rotateY(${rotY}deg)`,
              }}
            >
              <svg
                width="100%"
                height="100%"
                viewBox="0 0 24 30"
                fill="none"
              >
                <path
                  d="M12 2C18 6 22 13 20 21C18 27 12 29 12 29C12 29 6 27 4 21C2 13 6 6 12 2Z"
                  fill={petalFill}
                />
              </svg>
            </div>
          );
        })}

      {/* 2. GOLD-DUST — Bokeh emas mengambang naik dengan kilau opacity berdenyut */}
      {kind === "gold-dust" &&
        GOLD_ITEMS.map((g) => {
          const y =
            (((g.startY - frame * g.speedY) % 2020) + 2020) % 2020 - 50;
          const x =
            g.baseX + Math.sin(frame * g.driftFreq + g.phase) * g.driftAmp;
          const pulse = 0.45 + 0.55 * Math.sin(frame * g.pulseFreq + g.phase);
          const color = g.id % 3 === 0 ? "#FFD54F" : palette.accentColor;

          return (
            <div
              key={g.id}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: g.size,
                height: g.size,
                borderRadius: "50%",
                background: `radial-gradient(circle, ${hexToRgba(color, 0.95)} 0%, ${hexToRgba(color, 0.25)} 55%, transparent 100%)`,
                opacity: g.baseOpacity * pulse,
                boxShadow: `0 0 ${g.size * 1.6}px ${hexToRgba(color, 0.5)}`,
              }}
            />
          );
        })}

      {/* 3. STARS — Bintang berkilau (twinkle) di latar malam */}
      {kind === "stars" &&
        STAR_ITEMS.map((s) => {
          const twinkle =
            0.18 + 0.82 * Math.pow(0.5 + 0.5 * Math.sin(frame * s.twinkleFreq + s.phase), 2);
          const scale = 0.72 + 0.42 * twinkle;
          const starColor = s.id % 4 === 0 ? palette.accentColor : "#FFF8E1";

          if (s.isFourPoint) {
            return (
              <div
                key={s.id}
                style={{
                  position: "absolute",
                  left: s.x,
                  top: s.y,
                  width: s.size * 1.6,
                  height: s.size * 1.6,
                  opacity: twinkle * 0.85,
                  transform: `scale(${scale}) rotate(${frame * 0.35 + s.id * 12}deg)`,
                }}
              >
                <svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5L12 1Z"
                    fill={starColor}
                  />
                </svg>
              </div>
            );
          }

          return (
            <div
              key={s.id}
              style={{
                position: "absolute",
                left: s.x,
                top: s.y,
                width: s.size * 0.65,
                height: s.size * 0.65,
                borderRadius: "50%",
                backgroundColor: starColor,
                opacity: twinkle * 0.85,
                boxShadow: `0 0 ${s.size * 1.8}px ${hexToRgba(starColor, 0.7)}`,
                transform: `scale(${scale})`,
              }}
            />
          );
        })}

      {/* 4. CONFETTI — Pita warna-warni ceria melayang perlahan */}
      {kind === "confetti" &&
        CONFETTI_ITEMS.map((c) => {
          const y = ((c.startY + frame * c.speedY) % 2040) - 60;
          const x = c.baseX + Math.sin(frame * c.swayFreq + c.phase) * c.swayAmp;
          const rotZ = frame * c.rotSpeed + c.id * 27;
          const rotX = Math.sin(frame * 0.08 + c.phase) * 65;

          return (
            <div
              key={c.id}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: c.w,
                height: c.h,
                borderRadius: c.id % 4 === 0 ? "50%" : 3,
                backgroundColor: confettiColors[c.colorIdx],
                opacity: 0.72,
                transform: `perspective(360px) rotateZ(${rotZ}deg) rotateX(${rotX}deg)`,
              }}
            />
          );
        })}
    </AbsoluteFill>
  );
};
