import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DemoScreenVideo } from "./DemoScreenVideo";
import {
  contrastTextForHex,
  hexToRgba,
  THEME,
} from "../truelove/types";
import type { ArchitectureLayoutProps } from "./types";

const CANVAS_W = 1600;
const CANVAS_H = 2600;
const VIEWPORT_CENTER_X = 540;
const VIEWPORT_CENTER_Y = 960;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Arsitektur 2: Bento Camera Pan (Kanvas Kolase 1600×2600 + Virtual Camera Pan/Zoom)
 * 4 Zona terhubung pada satu papan kolase majalah:
 * - Zona A (Kiri Atas): Kartu Judul Hook & Kode Template
 * - Zona B (Kanan Atas–Tengah): Mockup HP Demo Utama (OffthreadVideo berjalan terus)
 * - Zona C (Kiri Tengah–Bawah): Grid Poin Keunggulan (01 / 02 / 03)
 * - Zona D (Bawah Penuh): Kartu Penutup Editorial & Tombol CTA
 * Kamera virtual menyapu mulus: Zona A (hook) -> Zoom-in Zona B (demo) -> Pan ke Zona C (highlights) -> Zoom-out kolase penuh & Zona D (cta).
 */
export const BentoCameraPanArchitecture: React.FC<ArchitectureLayoutProps> = ({
  hookText,
  templateTitle,
  templateCode,
  coupleNames,
  anniversaryLabel,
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
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const s1End = scene1Duration;
  const s2End = scene1Duration + scene2Duration;
  const s3End = s2End + scene3Duration;
  const bentoVideoStart = Math.max(0, demoStartFrame - 10);

  // --- Kamera Virtual 4 Keyframe berbasis spring() & interpolate() ---
  // Transisi 1: Zona A -> Zona B (Demo)
  const moveToB = spring({
    frame: Math.max(0, frame - (s1End - 6)),
    fps,
    config: { damping: 20, stiffness: 75, mass: 1.1 },
  });
  // Transisi 2: Zona B -> Zona C (Highlights)
  const moveToC = spring({
    frame: Math.max(0, frame - (s2End - 6)),
    fps,
    config: { damping: 20, stiffness: 78, mass: 1.05 },
  });
  // Transisi 3: Zona C -> Zoom-out Kolase Penuh + Zona D (CTA)
  const moveToD = spring({
    frame: Math.max(0, frame - (s3End - 6)),
    fps,
    config: { damping: 19, stiffness: 68, mass: 1.15 },
  });

  // Drift mikro lembut di dalam masing-masing segmen supaya kamera terasa "hidup"
  const driftA = interpolate(frame, [0, s1End], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });
  const driftB = interpolate(frame, [s1End, s2End], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });
  const driftC = interpolate(frame, [s2End, s3End], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });
  const driftD = interpolate(
    frame,
    [s3End, Math.max(s3End + 1, s3End + scene4Duration)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );

  // Titik target (x, y, scale, rotateDeg) untuk 4 zona di kanvas 1600×2600
  const posA = {
    x: lerp(465, 505, driftA),
    y: lerp(475, 495, driftA),
    scale: lerp(1.12, 1.19, driftA),
    rot: lerp(-0.8, 0.3, driftA),
  };
  const posB = {
    x: lerp(1200, 1200, driftB),
    y: lerp(790, 860, driftB),
    scale: lerp(1.22, 1.29, driftB),
    rot: lerp(0.5, -0.4, driftB),
  };
  const posC = {
    x: lerp(465, 480, driftC),
    y: lerp(1285, 1345, driftC),
    scale: lerp(1.13, 1.19, driftC),
    rot: lerp(-0.5, 0.4, driftC),
  };
  const posD = {
    x: 800,
    y: lerp(1360, 1440, driftD),
    scale: lerp(0.65, 0.68, driftD),
    rot: 0,
  };

  // Gabungkan keempat state kamera secara berantai & mulus
  const cam12X = lerp(posA.x, posB.x, moveToB);
  const cam12Y = lerp(posA.y, posB.y, moveToB);
  const cam12S = lerp(posA.scale, posB.scale, moveToB);
  const cam12R = lerp(posA.rot, posB.rot, moveToB);

  const cam123X = lerp(cam12X, posC.x, moveToC);
  const cam123Y = lerp(cam12Y, posC.y, moveToC);
  const cam123S = lerp(cam12S, posC.scale, moveToC);
  const cam123R = lerp(cam12R, posC.rot, moveToC);

  const camX = lerp(cam123X, posD.x, moveToD);
  const camY = lerp(cam123Y, posD.y, moveToD);
  const camScale = lerp(cam123S, posD.scale, moveToD);
  const camRot = lerp(cam123R, posD.rot, moveToD);

  // Animasi elemen internal masing-masing zona
  const zoneAIn = spring({
    frame: frame - 3,
    fps,
    config: { damping: 14, stiffness: 170 },
  });
  const hlLocal = Math.max(0, frame - s2End);
  const hlGap = Math.max(12, Math.round(scene3Duration * 0.2));
  const ctaLocal = Math.max(0, frame - s3End);
  const ctaPulse =
    ctaLocal > 12 ? 1 + Math.sin((ctaLocal - 12) * 0.18) * 0.03 : 1;

  const surfaceBg = palette.isDark
    ? hexToRgba(palette.bgSecondary, 0.94)
    : "#FFFFFF";
  const subtleGridColor = palette.isDark
    ? "rgba(255, 255, 255, 0.045)"
    : "rgba(26, 22, 20, 0.055)";
  const accentBorder = hexToRgba(palette.accentColor, 0.55);
  const btnContrast = contrastTextForHex(palette.accentColor);

  const isFocusA = frame < s1End;
  const isFocusB = frame >= s1End && frame < s2End;
  const isFocusC = frame >= s2End && frame < s3End;
  const isFocusD = frame >= s3End;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        overflow: "hidden",
      }}
    >
      {/* Kanvas Besar 1600×2600 digerakkan kamera virtual */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: CANVAS_W,
          height: CANVAS_H,
          transformOrigin: "0 0",
          transform: `translate(${VIEWPORT_CENTER_X}px, ${VIEWPORT_CENTER_Y}px) scale(${camScale.toFixed(4)}) rotate(${camRot.toFixed(3)}deg) translate(${(-camX).toFixed(2)}px, ${(-camY).toFixed(2)}px)`,
          backgroundColor: palette.bgPrimary,
          backgroundImage: `linear-gradient(${subtleGridColor} 1px, transparent 1px), linear-gradient(90deg, ${subtleGridColor} 1px, transparent 1px)`,
          backgroundSize: "64px 64px",
        }}
      >
        {/* Ambient Glow di belakang kolase */}
        <div
          style={{
            position: "absolute",
            left: 360,
            top: 420,
            width: 980,
            height: 980,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${hexToRgba(palette.accentColor, palette.isDark ? 0.2 : 0.16)} 0%, transparent 70%)`,
            pointerEvents: "none",
          }}
        />

        {/* ==================== ZONA A: KARTU JUDUL & KODE TEMPLATE ==================== */}
        <div
          style={{
            position: "absolute",
            left: 60,
            top: 76,
            width: 760,
            height: 700,
            borderRadius: 44,
            padding: "52px 48px",
            backgroundColor: surfaceBg,
            border: `2.5px solid ${isFocusA ? palette.accentColor : accentBorder}`,
            boxShadow: isFocusA
              ? `0 28px 72px rgba(0, 0, 0, 0.36), 0 0 38px ${hexToRgba(palette.accentColor, 0.28)}`
              : "0 18px 46px rgba(0, 0, 0, 0.24)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                padding: "10px 22px",
                borderRadius: 999,
                backgroundColor: palette.accentColor,
                color: btnContrast,
                fontFamily: THEME.fonts.mono,
                fontSize: 20,
                fontWeight: 900,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
              }}
            >
              ISSUE • {templateCode}
            </span>
            <span
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 18,
                fontWeight: 700,
                color: palette.textMuted,
                letterSpacing: "0.18em",
              }}
            >
              01 / BENTO
            </span>
          </div>

          <div
            style={{
              fontFamily: fonts.heading,
              fontSize: hookText.length > 48 ? 58 : 68,
              fontWeight: 900,
              lineHeight: 1.12,
              letterSpacing: "-0.025em",
              color: palette.textPrimary,
              opacity: interpolate(zoneAIn, [0, 0.5, 1], [0, 1, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              transform: `translateY(${interpolate(zoneAIn, [0, 1], [34, 0]).toFixed(2)}px)`,
            }}
          >
            {hookText}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 22,
              borderTop: `1.5px solid ${hexToRgba(palette.accentColor, 0.32)}`,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: 16,
                  fontWeight: 700,
                  color: palette.accentColor,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                }}
              >
                TEMPLATE FEATURED
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontFamily: fonts.body,
                  fontSize: 28,
                  fontWeight: 800,
                  color: palette.textPrimary,
                }}
              >
                {templateTitle}
              </div>
            </div>
            <div
              style={{
                textAlign: "right",
                fontFamily: fonts.body,
                fontSize: 22,
                fontWeight: 700,
                color: palette.textMuted,
              }}
            >
              <div>{coupleNames}</div>
              <div style={{ fontSize: 18, color: palette.accentColor }}>
                {anniversaryLabel}
              </div>
            </div>
          </div>
        </div>

        {/* ==================== ZONA B: MOCKUP HP DEMO UTAMA ==================== */}
        <div
          style={{
            position: "absolute",
            left: 860,
            top: 76,
            width: 680,
            height: 1684,
            borderRadius: 48,
            padding: "42px 44px 44px",
            backgroundColor: surfaceBg,
            border: `2.5px solid ${isFocusB ? palette.accentColor : accentBorder}`,
            boxShadow: isFocusB
              ? `0 34px 84px rgba(0, 0, 0, 0.44), 0 0 44px ${hexToRgba(palette.accentColor, 0.3)}`
              : "0 20px 54px rgba(0, 0, 0, 0.28)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Header Zona B */}
          <div
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                fontFamily: THEME.fonts.mono,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "0.18em",
                color: palette.accentColor,
                textTransform: "uppercase",
              }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: "50%",
                  backgroundColor: palette.accentColor,
                }}
              />
              LIVE DEMO PREVIEW
            </div>
            <span
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 18,
                fontWeight: 700,
                color: palette.textMuted,
              }}
            >
              02 / INTERACTIVE
            </span>
          </div>

          {/* Mockup HP Utama */}
          <div
            style={{
              width: 576,
              height: 1220,
              borderRadius: 60,
              padding: 14,
              backgroundColor: "#141016",
              border: `3px solid ${hexToRgba(palette.accentColor, 0.72)}`,
              boxShadow: `0 28px 72px rgba(0, 0, 0, 0.56)`,
              transform: `translateY(${(Math.sin(frame * 0.055) * 7).toFixed(2)}px)`,
            }}
          >
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                borderRadius: 48,
                overflow: "hidden",
                backgroundColor: palette.bgSecondary,
              }}
            >
              {/* Placeholder elegan sebelum kamera zoom-in ke Zona B (anti layar putih/blank) */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 36,
                  textAlign: "center",
                  background: `linear-gradient(160deg, ${palette.bgPrimary} 0%, ${palette.bgSecondary} 100%)`,
                }}
              >
                <div
                  style={{
                    fontFamily: THEME.fonts.mono,
                    fontSize: 18,
                    fontWeight: 800,
                    letterSpacing: "0.22em",
                    color: palette.accentColor,
                    textTransform: "uppercase",
                    marginBottom: 14,
                  }}
                >
                  TRUELOVE • {templateCode}
                </div>
                <div
                  style={{
                    fontFamily: fonts.heading,
                    fontSize: 42,
                    fontWeight: 800,
                    color: palette.textPrimary,
                    lineHeight: 1.2,
                  }}
                >
                  {templateTitle}
                </div>
              </div>
              <DemoScreenVideo
                src={demoVideoFile}
                startFrame={bentoVideoStart}
                premountFor={30}
                playbackRate={demoPlaybackRate}
                clipDurationInFrames={demoLoopDurationInFrames}
                style={{
                  position: "relative",
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
              {/* Notch tipis */}
              <div
                style={{
                  position: "absolute",
                  top: 14,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: 144,
                  height: 28,
                  borderRadius: 999,
                  backgroundColor: "rgba(10, 8, 12, 0.88)",
                }}
              />
            </div>
          </div>

          {/* Footer Meta Zona B */}
          <div
            style={{
              width: "100%",
              padding: "20px 26px",
              borderRadius: 24,
              backgroundColor: hexToRgba(palette.accentColor, 0.14),
              border: `1.5px solid ${hexToRgba(palette.accentColor, 0.34)}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                fontFamily: fonts.heading,
                fontSize: 30,
                fontWeight: 800,
                color: palette.textPrimary,
              }}
            >
              {templateTitle}
            </span>
            <span
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 20,
                fontWeight: 800,
                color: palette.accentColor,
              }}
            >
              truelove.id/{templateCode}
            </span>
          </div>
        </div>

        {/* ==================== ZONA C: GRID POIN KEUNGGULAN ==================== */}
        <div
          style={{
            position: "absolute",
            left: 60,
            top: 816,
            width: 760,
            height: 944,
            borderRadius: 44,
            padding: "44px 42px",
            backgroundColor: surfaceBg,
            border: `2.5px solid ${isFocusC ? palette.accentColor : accentBorder}`,
            boxShadow: isFocusC
              ? `0 28px 72px rgba(0, 0, 0, 0.36), 0 0 38px ${hexToRgba(palette.accentColor, 0.28)}`
              : "0 18px 46px rgba(0, 0, 0, 0.24)",
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "0.2em",
                color: palette.accentColor,
                textTransform: "uppercase",
              }}
            >
              KENAPA HARUS INI?
            </span>
            <span
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 18,
                fontWeight: 700,
                color: palette.textMuted,
              }}
            >
              03 / HIGHLIGHTS
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 22,
            }}
          >
            {highlights.slice(0, 3).map((item, idx) => {
              const pop =
                frame >= s2End
                  ? spring({
                      frame: Math.max(0, hlLocal - idx * hlGap),
                      fps,
                      config: { damping: 14, stiffness: 190 },
                    })
                  : 0.45;
              const isLit = frame >= s2End + idx * hlGap;

              return (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    padding: "28px 30px",
                    borderRadius: 30,
                    backgroundColor: isLit
                      ? hexToRgba(palette.accentColor, palette.isDark ? 0.2 : 0.14)
                      : hexToRgba(palette.bgPrimary, palette.isDark ? 0.55 : 0.68),
                    border: `2px solid ${isLit ? palette.accentColor : hexToRgba(palette.accentColor, 0.3)}`,
                    display: "flex",
                    alignItems: "center",
                    gap: 24,
                    transform: `scale(${interpolate(pop, [0, 1], [0.94, 1]).toFixed(4)})`,
                  }}
                >
                  <div
                    style={{
                      width: 74,
                      height: 74,
                      borderRadius: 24,
                      backgroundColor: isLit
                        ? palette.accentColor
                        : hexToRgba(palette.accentColor, 0.2),
                      color: isLit ? btnContrast : palette.accentColor,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: THEME.fonts.mono,
                      fontSize: 30,
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.body,
                      fontSize: 33,
                      fontWeight: 800,
                      lineHeight: 1.24,
                      color: palette.textPrimary,
                    }}
                  >
                    {item}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ==================== ZONA D: KARTU PENUTUP & TOMBOL CTA ==================== */}
        <div
          style={{
            position: "absolute",
            left: 60,
            top: 1800,
            width: 1480,
            height: 720,
            borderRadius: 48,
            padding: "56px 68px",
            background: `linear-gradient(135deg, ${surfaceBg} 0%, ${hexToRgba(palette.accentColor, palette.isDark ? 0.24 : 0.18)} 100%)`,
            border: `3px solid ${isFocusD ? palette.accentColor : accentBorder}`,
            boxShadow: isFocusD
              ? `0 34px 90px rgba(0, 0, 0, 0.48), 0 0 60px ${hexToRgba(palette.accentColor, 0.34)}`
              : "0 20px 54px rgba(0, 0, 0, 0.26)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 16,
              padding: "12px 28px",
              borderRadius: 999,
              backgroundColor: hexToRgba(palette.accentColor, 0.18),
              border: `1.5px solid ${palette.accentColor}`,
              fontFamily: THEME.fonts.mono,
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "0.24em",
              color: palette.accentColor,
              textTransform: "uppercase",
            }}
          >
            04 / READY TO ORDER • TRUELOVE.ID • {templateCode}
          </div>

          <div
            style={{
              fontFamily: fonts.heading,
              fontSize: 78,
              fontWeight: 900,
              lineHeight: 1.12,
              letterSpacing: "-0.025em",
              color: palette.textPrimary,
              maxWidth: 1220,
            }}
          >
            {ctaTitle}
          </div>

          <div
            style={{
              padding: "32px 76px",
              borderRadius: 999,
              backgroundColor: palette.accentColor,
              color: btnContrast,
              fontFamily: fonts.body,
              fontSize: 42,
              fontWeight: 900,
              boxShadow: `0 20px 54px ${hexToRgba(palette.accentColor, 0.45)}`,
              transform: `scale(${ctaPulse.toFixed(4)})`,
            }}
          >
            {ctaButton} →
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
