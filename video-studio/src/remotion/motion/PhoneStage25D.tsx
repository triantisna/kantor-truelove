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

export type PhoneStage25DProps = {
  children: React.ReactNode;
  startFrame?: number;
  width?: number;
  height?: number;
  rotateX?: number;
  rotateY?: number;
  cameraDrift?: number;
  scale?: number;
  perspective?: number;
  accentColor?: string;
  showNotch?: boolean;
  showGlassReflection?: boolean;
  style?: React.CSSProperties;
};

/**
 * 1. PhoneStage25D
 * Mockup smartphone bezel tipis dengan perspektif 2.5D halus (rotasi X/Y dinamis
 * mengikuti kamera), pantulan cahaya kaca diagonal, dan bayangan lembut.
 * 100% deterministik berbasis useCurrentFrame() & spring().
 */
export const PhoneStage25D: React.FC<PhoneStage25DProps> = ({
  children,
  startFrame = 0,
  width = 540,
  height = 1100,
  rotateX = 5,
  rotateY = -9,
  cameraDrift = 1,
  scale = 1,
  perspective = 1450,
  accentColor = TRUELOVE_LUXURY_TOKENS.colors.champagneGold,
  showNotch = true,
  showGlassReflection = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - startFrame);

  const enterSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.95 },
  });

  const enterY = interpolate(enterSpring, [0, 1], [140, 0]);
  const enterScale = interpolate(enterSpring, [0, 1], [0.88, 1]) * scale;
  const enterOpacity = interpolate(enterSpring, [0, 0.45, 1], [0, 1, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Gerak kamera 2.5D halus & breathing float deterministik
  const floatY = Math.sin(localFrame * 0.046) * 7.5;
  const dynamicRotateY =
    interpolate(enterSpring, [0, 1], [rotateY - 12, rotateY]) +
    Math.sin(localFrame * 0.031) * 3.8 * cameraDrift;
  const dynamicRotateX =
    interpolate(enterSpring, [0, 1], [rotateX + 8, rotateX]) +
    Math.cos(localFrame * 0.025) * 2.2 * cameraDrift;
  const dynamicRotateZ = Math.sin(localFrame * 0.02) * 0.65 * cameraDrift;

  // Pantulan cahaya kaca diagonal berulang halus tiap 5 detik (150 frame @ 30fps)
  const sheenCycle = localFrame % 150;
  const sheenX = interpolate(sheenCycle, [0, 95, 150], [-width * 1.15, width * 1.35, width * 1.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const sheenOpacity = interpolate(sheenCycle, [0, 22, 72, 96, 150], [0, 0.24, 0.16, 0, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const shadowShiftX = -dynamicRotateY * 2.4;

  return (
    <div
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        perspective,
        opacity: enterOpacity,
        ...style,
      }}
    >
      {/* Soft Ambient Back-Halo & Contact Shadow */}
      <div
        style={{
          position: "absolute",
          width: width * 1.12,
          height: height * 0.94,
          borderRadius: "50%",
          background: `radial-gradient(ellipse at center, ${hexToRgba(accentColor, 0.2)} 0%, ${hexToRgba(TRUELOVE_LUXURY_TOKENS.colors.velvetElevated, 0.34)} 48%, transparent 74%)`,
          transform: `translate(${shadowShiftX.toFixed(1)}px, ${(enterY + floatY + 34).toFixed(1)}px) scale(${enterScale.toFixed(4)})`,
          pointerEvents: "none",
        }}
      />

      {/* Smartphone Frame Bezel Tipis 2.5D */}
      <div
        style={{
          position: "relative",
          width,
          height,
          borderRadius: 62,
          padding: 12,
          background: `linear-gradient(145deg, #2B2433 0%, #130F18 32%, #09070C 70%, ${hexToRgba(accentColor, 0.42)} 100%)`,
          boxShadow: [
            `${shadowShiftX.toFixed(1)}px 46px 96px rgba(0, 0, 0, 0.72)`,
            `0 12px 34px ${hexToRgba(accentColor, 0.18)}`,
            `inset 0 0 0 1.5px ${hexToRgba(accentColor, 0.46)}`,
          ].join(", "),
          transform: `translateY(${(enterY + floatY).toFixed(2)}px) scale(${enterScale.toFixed(4)}) rotateY(${dynamicRotateY.toFixed(2)}deg) rotateX(${dynamicRotateX.toFixed(2)}deg) rotateZ(${dynamicRotateZ.toFixed(2)}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Hardware Side Buttons Halus */}
        <div
          style={{
            position: "absolute",
            left: -4,
            top: Math.round(height * 0.2),
            width: 4,
            height: 56,
            borderRadius: "3px 0 0 3px",
            background: `linear-gradient(180deg, ${hexToRgba(accentColor, 0.7)}, #1C1624)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -4,
            top: Math.round(height * 0.27),
            width: 4,
            height: 92,
            borderRadius: "3px 0 0 3px",
            background: `linear-gradient(180deg, ${hexToRgba(accentColor, 0.7)}, #1C1624)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -4,
            top: Math.round(height * 0.24),
            width: 4,
            height: 112,
            borderRadius: "0 3px 3px 0",
            background: `linear-gradient(180deg, ${hexToRgba(accentColor, 0.7)}, #1C1624)`,
          }}
        />

        {/* Layar Kaca Dalam */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: 51,
            overflow: "hidden",
            backgroundColor: TRUELOVE_LUXURY_TOKENS.colors.deepMidnightVelvet,
            boxShadow: "inset 0 0 0 1px rgba(247, 234, 235, 0.12)",
          }}
        >
          {children}

          {/* Dynamic Island Minimalis */}
          {showNotch && (
            <div
              style={{
                position: "absolute",
                top: 16,
                left: "50%",
                transform: "translateX(-50%)",
                width: 132,
                height: 30,
                borderRadius: 999,
                backgroundColor: "#060508",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                zIndex: 12,
                pointerEvents: "none",
              }}
            />
          )}

          {/* Pantulan Cahaya Kaca Diagonal */}
          {showGlassReflection && (
            <div
              style={{
                position: "absolute",
                top: -height * 0.2,
                left: 0,
                width: width * 0.42,
                height: height * 1.45,
                transform: `translateX(${sheenX.toFixed(1)}px) rotate(22deg)`,
                background: `linear-gradient(90deg, transparent 0%, rgba(247, 234, 235, 0.42) 48%, ${hexToRgba(accentColor, 0.26)} 62%, transparent 100%)`,
                opacity: sheenOpacity,
                pointerEvents: "none",
                zIndex: 14,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
