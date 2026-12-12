import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { hexToRgba } from "../../truelove/types";
import { TRUELOVE_LUXURY_TOKENS } from "./tokens";

export type LuxuryMusicPillProps = {
  songTitle: string;
  artistName?: string;
  startFrame?: number;
  bpm?: number;
  accentColor?: string;
  barCount?: number;
  compact?: boolean;
  style?: React.CSSProperties;
};

/**
 * 5. LuxuryMusicPill
 * Pemutar musik mini melayang bergaya glassmorphism mewah dengan piringan vinyl
 * berputar, judul lagu kustom, dan visualizer batang audio deterministik mengikuti BPM/frame.
 */
export const LuxuryMusicPill: React.FC<LuxuryMusicPillProps> = ({
  songTitle,
  artistName = "Lagu Favorit Berdua",
  startFrame = 0,
  bpm = 96,
  accentColor = TRUELOVE_LUXURY_TOKENS.colors.champagneGold,
  barCount = 12,
  compact = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - startFrame;
  if (localFrame < 0) return null;

  const { colors, fonts } = TRUELOVE_LUXURY_TOKENS;

  const enterSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 175, mass: 0.78 },
  });

  const opacity = interpolate(enterSpring, [0, 0.4, 1], [0, 1, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const translateY = interpolate(enterSpring, [0, 1], [32, 0]);
  const scale = interpolate(enterSpring, [0, 1], [0.9, 1]);
  const floatY = Math.sin(localFrame * 0.055) * 3.5;

  // Fase ketukan deterministik sesuai BPM
  const sec = localFrame / fps;
  const beatsPerSec = Math.max(0.8, bpm / 60);
  const beatPhase = sec * beatsPerSec * Math.PI * 2;
  const beatKick = Math.pow(0.5 + 0.5 * Math.sin(beatPhase), 3);

  const vinylRotationDeg = localFrame * 3.6;
  const safeBarCount = Math.max(5, Math.min(20, Math.round(barCount)));
  const maxBarH = compact ? 32 : 42;
  const minBarH = compact ? 8 : 10;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: compact ? 16 : 22,
        padding: compact ? "14px 22px 14px 16px" : "18px 28px 18px 20px",
        borderRadius: 999,
        background: `linear-gradient(135deg, rgba(22, 17, 31, 0.92) 0%, rgba(9, 7, 12, 0.94) 100%)`,
        border: `1.5px solid ${hexToRgba(accentColor, 0.52)}`,
        boxShadow: `0 20px 52px rgba(0, 0, 0, 0.55), 0 0 ${Math.round(18 + beatKick * 18)}px ${hexToRgba(accentColor, 0.22 + beatKick * 0.14)}`,
        opacity,
        transform: `translateY(${(translateY + floatY).toFixed(2)}px) scale(${scale.toFixed(4)})`,
        ...style,
      }}
    >
      {/* Piringan Vinyl Mini Berputar */}
      <div
        style={{
          position: "relative",
          width: compact ? 50 : 62,
          height: compact ? 50 : 62,
          borderRadius: "50%",
          background: `conic-gradient(from 0deg, #17121F 0deg, #2D2338 75deg, #120E18 160deg, ${hexToRgba(accentColor, 0.45)} 225deg, #17121F 360deg)`,
          border: `2px solid ${hexToRgba(accentColor, 0.72)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `rotate(${vinylRotationDeg.toFixed(1)}deg)`,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: compact ? 16 : 20,
            height: compact ? 16 : 20,
            borderRadius: "50%",
            backgroundColor: accentColor,
            boxShadow: `0 0 10px ${hexToRgba(accentColor, 0.7)}`,
          }}
        />
      </div>

      {/* Info Judul Lagu & Artis */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 3,
          minWidth: compact ? 160 : 210,
          maxWidth: compact ? 290 : 380,
        }}
      >
        <div
          style={{
            fontFamily: fonts.editorialSerif,
            fontSize: compact ? 24 : 29,
            fontWeight: 700,
            fontStyle: "italic",
            color: colors.softRosePearl,
            lineHeight: 1.15,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {songTitle}
        </div>
        <div
          style={{
            fontFamily: fonts.cleanSans,
            fontSize: compact ? 17 : 20,
            fontWeight: 600,
            letterSpacing: "0.04em",
            color: accentColor,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          ♪ {artistName}
        </div>
      </div>

      {/* Visualizer Batang Audio Animasi Deterministik */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: compact ? 5 : 6,
          height: maxBarH,
          paddingLeft: 6,
          flexShrink: 0,
        }}
      >
        {Array.from({ length: safeBarCount }).map((_, idx) => {
          // Envelope lebih tinggi di tengah visualizer agar terlihat musikal & elegan
          const centerNorm =
            1 - Math.abs((idx / Math.max(1, safeBarCount - 1)) * 2 - 1) * 0.55;
          const wave1 = 0.5 + 0.5 * Math.sin(beatPhase * (1.1 + (idx % 4) * 0.38) + idx * 0.9);
          const wave2 = 0.5 + 0.5 * Math.cos(beatPhase * 0.72 + idx * 1.45);
          const energy = Math.min(1, (wave1 * 0.55 + wave2 * 0.25 + beatKick * 0.4) * centerNorm);
          const barH = Math.round(minBarH + energy * (maxBarH - minBarH));

          return (
            <div
              key={idx}
              style={{
                width: compact ? 5 : 6,
                height: barH,
                borderRadius: 999,
                background:
                  idx % 3 === 0
                    ? `linear-gradient(180deg, ${colors.softRosePearl} 0%, ${accentColor} 100%)`
                    : `linear-gradient(180deg, ${accentColor} 0%, ${colors.antiqueGold} 100%)`,
                boxShadow: `0 0 10px ${hexToRgba(accentColor, 0.32)}`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
