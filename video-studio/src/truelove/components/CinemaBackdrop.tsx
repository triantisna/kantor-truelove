import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  ExtractedPalette,
  hexToRgba,
  VISUAL_THEME_PRESETS,
} from "../types";

const DUST_PARTICLES = Array.from({ length: 24 }, (_, idx) => {
  const seed = (idx + 1) * 9301 + 49297;
  const x = ((seed * 17) % 940) + 70;
  const y = ((seed * 31) % 1760) + 80;
  const size = ((idx * 7) % 5) + 2.5;
  const speedY = 0.25 + ((idx * 13) % 10) * 0.06;
  const driftAmp = 8 + ((idx * 11) % 16);
  const phase = (idx * 0.7) % (Math.PI * 2);
  const baseOpacity = 0.14 + ((idx * 5) % 10) * 0.035;
  return { id: idx, x, y, size, speedY, driftAmp, phase, baseOpacity };
});

export const CinemaBackdrop: React.FC<{ palette?: ExtractedPalette }> = ({
  palette = VISUAL_THEME_PRESETS["cinema-velvet"],
}) => {
  const frame = useCurrentFrame();

  const spotlightPulse = 1 + Math.sin(frame * 0.04) * 0.04;
  const spotlightY = interpolate(frame, [0, 270, 450], [42, 48, 45], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const isStarlight = palette.motionArchetype === "starlight-vow";
  const moteOpacityScale = isStarlight ? 1.55 : palette.isDark ? 1 : 0.75;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        overflow: "hidden",
      }}
    >
      {/* Adaptive radial stage spotlight */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 82% 62% at 50% ${spotlightY}%, ${hexToRgba(palette.bgSecondary, palette.isDark ? 0.88 : 0.72)} 0%, ${hexToRgba(palette.bgPrimary, 0.96)} 62%, ${palette.bgPrimary} 100%)`,
          transform: `scale(${spotlightPulse})`,
        }}
      />

      {/* Top accent warm glow cone */}
      <div
        style={{
          position: "absolute",
          top: -180,
          left: "50%",
          width: 980,
          height: 820,
          marginLeft: -490,
          background: `radial-gradient(ellipse at 50% 0%, ${hexToRgba(palette.accentColor, palette.isDark ? 0.18 : 0.14)} 0%, ${hexToRgba(palette.accentColor, 0.04)} 45%, transparent 72%)`,
          opacity: 0.75 + Math.sin(frame * 0.09) * 0.12,
        }}
      />

      {/* Ambient floating motes / stars */}
      {DUST_PARTICLES.map((p) => {
        const yPos = ((p.y - frame * p.speedY) % 1920 + 1920) % 1920;
        const xPos = p.x + Math.sin(frame * 0.03 + p.phase) * p.driftAmp;
        const twinkle =
          Math.min(
            0.92,
            p.baseOpacity *
              moteOpacityScale *
              (0.65 + 0.35 * Math.sin(frame * (isStarlight ? 0.14 : 0.08) + p.phase))
          );

        return (
          <div
            key={p.id}
            style={{
              position: "absolute",
              left: xPos,
              top: yPos,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              backgroundColor: palette.accentColor,
              opacity: twinkle,
              boxShadow: `0 0 ${p.size * 3}px ${hexToRgba(palette.accentColor, 0.55)}`,
            }}
          />
        );
      })}

      {/* Subtle architectural accent frame border */}
      <div
        style={{
          position: "absolute",
          inset: 34,
          border: `1px solid ${hexToRgba(palette.accentColor, palette.isDark ? 0.2 : 0.28)}`,
          borderRadius: palette.motionArchetype === "playful-polaroid" ? 18 : 6,
          pointerEvents: "none",
        }}
      />

      {/* Corner accent brackets */}
      {[
        { top: 28, left: 28, borderTop: true, borderLeft: true },
        { top: 28, right: 28, borderTop: true, borderRight: true },
        { bottom: 28, left: 28, borderBottom: true, borderLeft: true },
        { bottom: 28, right: 28, borderBottom: true, borderRight: true },
      ].map((corner, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 28,
            height: 28,
            top: corner.top,
            bottom: corner.bottom,
            left: corner.left,
            right: corner.right,
            borderTop: corner.borderTop
              ? `2px solid ${hexToRgba(palette.accentColor, 0.55)}`
              : undefined,
            borderBottom: corner.borderBottom
              ? `2px solid ${hexToRgba(palette.accentColor, 0.55)}`
              : undefined,
            borderLeft: corner.borderLeft
              ? `2px solid ${hexToRgba(palette.accentColor, 0.55)}`
              : undefined,
            borderRight: corner.borderRight
              ? `2px solid ${hexToRgba(palette.accentColor, 0.55)}`
              : undefined,
            pointerEvents: "none",
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

// Deterministic procedural film speckle points for crisp, lightweight grain
const GRAIN_SPECKS = Array.from({ length: 140 }, (_, i) => {
  const a = (i * 2654435761) >>> 0;
  const b = ((i + 73) * 2246822519) >>> 0;
  return {
    x: a % 240,
    y: b % 240,
    r: (i % 3) * 0.45 + 0.55,
    o: ((i * 19) % 10) * 0.045 + 0.15,
    light: i % 2 === 0,
  };
});

export const FilmGrainOverlay: React.FC<{
  intensity?: number;
  palette?: ExtractedPalette;
}> = ({ intensity = 0.09, palette = VISUAL_THEME_PRESETS["cinema-velvet"] }) => {
  const frame = useCurrentFrame();
  // Step grain every 2 frames (~15fps organic cinema feel) using deterministic offsets
  const grainStep = Math.floor(frame / 2);
  const shiftX = -((grainStep * 73) % 160);
  const shiftY = -((grainStep * 47) % 160);
  const scratchX = ((grainStep * 193 + 310) % 940) + 70;
  const showScratch = palette.isDark && grainStep % 17 === 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* Soft vignette adapted to dark/light theme */}
      <AbsoluteFill
        style={{
          background: palette.isDark
            ? "radial-gradient(ellipse 75% 75% at 50% 50%, transparent 52%, rgba(7, 3, 5, 0.58) 100%)"
            : `radial-gradient(ellipse 78% 78% at 50% 50%, transparent 62%, ${hexToRgba(palette.accentColor, 0.14)} 100%)`,
        }}
      />

      {/* Deterministic repeating film grain tile */}
      <svg
        width={1080 + 240}
        height={1920 + 240}
        style={{
          position: "absolute",
          left: shiftX,
          top: shiftY,
          opacity: intensity,
          mixBlendMode: palette.isDark ? "screen" : "multiply",
        }}
      >
        <defs>
          <pattern
            id="truelove-film-grain"
            width="240"
            height="240"
            patternUnits="userSpaceOnUse"
          >
            {GRAIN_SPECKS.map((s, idx) => (
              <circle
                key={idx}
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill={s.light ? palette.textPrimary : palette.accentColor}
                fillOpacity={s.o}
              />
            ))}
          </pattern>
        </defs>
        <rect
          width={1080 + 240}
          height={1920 + 240}
          fill="url(#truelove-film-grain)"
        />
      </svg>

      {/* Occasional subtle vertical cinema hairline dust */}
      {showScratch && (
        <div
          style={{
            position: "absolute",
            left: scratchX,
            top: 0,
            bottom: 0,
            width: 1,
            background: `linear-gradient(180deg, transparent 10%, ${hexToRgba(palette.textPrimary, 0.14)} 45%, ${hexToRgba(palette.accentColor, 0.1)} 70%, transparent 95%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
