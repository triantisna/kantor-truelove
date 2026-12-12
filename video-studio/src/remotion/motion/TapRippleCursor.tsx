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

export type TapRippleCursorProps = {
  fromX: number;
  fromY: number;
  targetX: number;
  targetY: number;
  moveStartFrame?: number;
  tapFrame: number;
  accentColor?: string;
  rippleColor?: string;
  size?: number;
  fadeOutAfterTapFrames?: number;
};

/**
 * 2. TapRippleCursor
 * Indikator sentuhan jari/kursor melayang yang bergerak dengan kurva spring(),
 * menekan target dengan efek skala tekan, lalu memancarkan 2 gelombang ripple emas/putih.
 */
export const TapRippleCursor: React.FC<TapRippleCursorProps> = ({
  fromX,
  fromY,
  targetX,
  targetY,
  moveStartFrame = 0,
  tapFrame,
  accentColor = TRUELOVE_LUXURY_TOKENS.colors.champagneGold,
  rippleColor = TRUELOVE_LUXURY_TOKENS.colors.softRosePearl,
  size = 54,
  fadeOutAfterTapFrames = 26,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < moveStartFrame) return null;

  const moveSpring = spring({
    frame: Math.max(0, frame - moveStartFrame),
    fps,
    config: { damping: 16, stiffness: 135, mass: 0.85 },
  });

  // Gerak melengkung halus (parabolic arc) dari titik awal ke target
  const x = interpolate(moveSpring, [0, 1], [fromX, targetX]);
  const arcOffset = -Math.sin(Math.min(1, moveSpring) * Math.PI) * 36;
  const y = interpolate(moveSpring, [0, 1], [fromY, targetY]) + arcOffset;

  const enterOpacity = interpolate(frame, [moveStartFrame, moveStartFrame + 7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const exitOpacity = interpolate(
    frame,
    [tapFrame + fadeOutAfterTapFrames - 10, tapFrame + fadeOutAfterTapFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.quad),
    }
  );
  const overallOpacity = enterOpacity * exitOpacity;
  if (overallOpacity <= 0.005) return null;

  // Efek skala tekan tepat saat tapFrame
  const tapLocal = frame - tapFrame;
  const pressScale =
    tapLocal < 0
      ? 1
      : interpolate(tapLocal, [0, 3, 7, 13], [1, 0.76, 1.06, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });

  // Gelombang Ripple 1 (Emas Champagne) & Ripple 2 (Rose Pearl Putih)
  const ripple1Progress = interpolate(tapLocal, [0, 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const ripple2Progress = interpolate(tapLocal, [3, 25], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const ripple1Scale = interpolate(ripple1Progress, [0, 1], [0.45, 2.55]);
  const ripple1Opacity = interpolate(ripple1Progress, [0, 0.15, 1], [0, 0.92, 0]);

  const ripple2Scale = interpolate(ripple2Progress, [0, 1], [0.35, 1.95]);
  const ripple2Opacity = interpolate(ripple2Progress, [0, 0.2, 1], [0, 0.8, 0]);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 0,
        height: 0,
        pointerEvents: "none",
        zIndex: 30,
      }}
    >
      {/* Ripple Ring 1 — Champagne Gold */}
      {tapLocal >= 0 && ripple1Opacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: targetX - size / 2,
            top: targetY - size / 2,
            width: size,
            height: size,
            borderRadius: "50%",
            border: `3px solid ${accentColor}`,
            backgroundColor: hexToRgba(accentColor, 0.16),
            boxShadow: `0 0 24px ${hexToRgba(accentColor, 0.45)}`,
            transform: `scale(${ripple1Scale.toFixed(3)})`,
            opacity: ripple1Opacity,
          }}
        />
      )}

      {/* Ripple Ring 2 — Soft Rose Pearl */}
      {tapLocal >= 3 && ripple2Opacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: targetX - size / 2,
            top: targetY - size / 2,
            width: size,
            height: size,
            borderRadius: "50%",
            border: `2px solid ${rippleColor}`,
            backgroundColor: hexToRgba(rippleColor, 0.12),
            transform: `scale(${ripple2Scale.toFixed(3)})`,
            opacity: ripple2Opacity,
          }}
        />
      )}

      {/* Indikator Sentuhan Kursor Glassmorphism */}
      <div
        style={{
          position: "absolute",
          left: x - size / 2,
          top: y - size / 2,
          width: size,
          height: size,
          borderRadius: "50%",
          background: `radial-gradient(circle at 35% 35%, ${hexToRgba(rippleColor, 0.92)} 0%, ${hexToRgba(accentColor, 0.55)} 56%, ${hexToRgba(accentColor, 0.22)} 100%)`,
          border: `2.5px solid ${rippleColor}`,
          boxShadow: `0 12px 28px rgba(0, 0, 0, 0.48), 0 0 22px ${hexToRgba(accentColor, 0.52)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: overallOpacity,
          transform: `scale(${pressScale.toFixed(4)})`,
        }}
      >
        <div
          style={{
            width: Math.round(size * 0.34),
            height: Math.round(size * 0.34),
            borderRadius: "50%",
            backgroundColor: "#FFFFFF",
            boxShadow: `0 0 10px ${accentColor}`,
          }}
        />
      </div>
    </div>
  );
};
