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

/**
 * Arsitektur 1: Full-Bleed Instant (Langsung Demo HP Penuh — Rekomendasi TikTok)
 * - Frame 0 (Hook): Video demo HP langsung memenuhi layar vertikal (edge-to-edge, sudut membulat tipis)
 *   disertai teks hookText raksasa kontras tinggi & badge kode template di bagian atas.
 * - Demo: Teks hook memudar, kamera melakukan slow pan/zoom halus menyorot isi layar template.
 * - Highlights: Tanpa layar kartu terpisah — demo HP terus berjalan penuh di belakang sementara poin
 *   keunggulan muncul bergantian sebagai floating glassmorphism pills di bagian atas/samping layar.
 * - CTA: Kartu overlay kaca elegan di sepertiga bawah layar tanpa memutus visual template.
 */
export const FullBleedInstantArchitecture: React.FC<ArchitectureLayoutProps> = ({
  hookText,
  templateTitle,
  templateCode,
  highlights,
  ctaTitle,
  ctaButton,
  demoVideoFile,
  demoPlaybackRate,
  demoLoopDurationInFrames,
  scene1Duration,
  scene2Duration,
  scene3Duration,
  scene4Duration,
  palette,
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const s1End = scene1Duration;
  const s2End = scene1Duration + scene2Duration;
  const s3End = s2End + scene3Duration;

  // --- Gerakan kamera slow pan & zoom halus pada layar demo full-bleed ---
  const hookZoom = interpolate(frame, [0, s1End], [1.06, 1.01], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const demoProgress = interpolate(frame, [s1End, s2End], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const demoSlowZoom = interpolate(
    demoProgress,
    [0, 0.5, 1],
    [1.01, 1.09, 1.03],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const demoPanY =
    interpolate(demoProgress, [0, 0.45, 0.85, 1], [0, -28, 22, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) +
    Math.sin(frame * 0.045) * 6;
  const demoPanX = interpolate(
    demoProgress,
    [0, 0.35, 0.75, 1],
    [0, 14, -14, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const ctaDimProgress = interpolate(frame, [s3End - 4, s3End + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const activeScale =
    frame < s1End
      ? hookZoom
      : frame < s2End
        ? demoSlowZoom
        : interpolate(frame, [s2End, durationInFrames], [1.03, 1.065], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

  // --- Segmen 1: Hook Raksasa & Badge di Atas ---
  const badgeSpring = spring({
    frame: frame - 2,
    fps,
    config: { damping: 14, stiffness: 210 },
  });
  const hookSpring = spring({
    frame: frame - 6,
    fps,
    config: { damping: 13, stiffness: 190, mass: 0.75 },
  });
  const hookFadeOut = interpolate(frame, [s1End - 12, s1End + 2], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  // --- Segmen 2: Live Pill tipis saat Demo ---
  const liveBadgeIn = interpolate(frame, [s1End - 2, s1End + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const liveDotPulse = 0.65 + Math.sin(frame * 0.22) * 0.35;

  // --- Segmen 3: Floating Glassmorphism Pills (tanpa layar kartu terpisah) ---
  const hlFrame = Math.max(0, frame - s2End);
  const hlFadeOut = interpolate(frame, [s3End - 10, s3End + 2], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const pillCount = Math.max(1, highlights.length);
  const perPillFrames = Math.max(24, Math.floor(scene3Duration / pillCount));

  // --- Segmen 4: Kartu Overlay CTA Sepertiga Bawah ---
  const ctaLocal = Math.max(0, frame - s3End);
  const ctaCardSpring = spring({
    frame: ctaLocal - 2,
    fps,
    config: { damping: 15, stiffness: 175, mass: 0.75 },
  });
  const ctaBtnSpring = spring({
    frame: ctaLocal - 10,
    fps,
    config: { damping: 12, stiffness: 210 },
  });
  const ctaPulse =
    ctaLocal > 14 ? 1 + Math.sin((ctaLocal - 14) * 0.18) * 0.032 : 1;

  const btnContrast = contrastTextForHex(palette.accentColor);
  const accentGlow = hexToRgba(palette.accentColor, 0.45);
  const scene4Safe = Math.max(1, scene4Duration);
  const ctaProgressBar = interpolate(ctaLocal, [0, scene4Safe], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        padding: 18,
      }}
    >
      {/* Frame Full-Bleed Demo HP: langsung tampil sejak frame 0 sampai akhir */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: 40,
          overflow: "hidden",
          border: `2px solid ${hexToRgba(palette.accentColor, 0.48)}`,
          boxShadow: `0 24px 72px rgba(0, 0, 0, 0.55), 0 0 36px ${hexToRgba(palette.accentColor, 0.18)}`,
          backgroundColor: palette.bgSecondary,
        }}
      >
        {/* Video Demo Full-Bleed dengan Slow Pan / Zoom */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `translate(${demoPanX.toFixed(2)}px, ${demoPanY.toFixed(2)}px) scale(${activeScale.toFixed(4)})`,
          }}
        >
          <DemoScreenVideo
            src={demoVideoFile}
            startFrame={0}
            premountFor={30}
            playbackRate={demoPlaybackRate}
            clipDurationInFrames={demoLoopDurationInFrames}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </div>

        {/* Scrim halus atas & bawah agar teks hook, pill, dan subtitle terbaca jernih */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: `linear-gradient(
              180deg,
              rgba(8, 5, 10, ${(0.72 * hookFadeOut + 0.24).toFixed(3)}) 0%,
              rgba(8, 5, 10, ${(0.42 * hookFadeOut + 0.04).toFixed(3)}) 34%,
              rgba(8, 5, 10, 0.02) 55%,
              rgba(8, 5, 10, ${(0.36 + ctaDimProgress * 0.48).toFixed(3)}) 100%
            )`,
          }}
        />

        {/* SEGMEN 1 (HOOK): Badge Kode Template + Teks Hook Raksasa Kontras Tinggi */}
        {hookFadeOut > 0.01 && (
          <div
            style={{
              position: "absolute",
              top: 76,
              left: 48,
              right: 48,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 24,
              opacity: hookFadeOut,
              transform: `translateY(${interpolate(hookFadeOut, [0, 1], [-36, 0])}px)`,
            }}
          >
            {/* Badge Kode Template */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 14,
                padding: "12px 26px",
                borderRadius: 999,
                backgroundColor: "rgba(10, 7, 12, 0.72)",
                border: `2px solid ${palette.accentColor}`,
                boxShadow: `0 12px 32px rgba(0, 0, 0, 0.48), 0 0 22px ${accentGlow}`,
                transform: `scale(${interpolate(badgeSpring, [0, 1], [0.82, 1])})`,
                opacity: interpolate(badgeSpring, [0, 0.6, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  backgroundColor: palette.accentColor,
                  boxShadow: `0 0 12px ${palette.accentColor}`,
                }}
              />
              <span
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.18em",
                  color: "#FFFFFF",
                  textTransform: "uppercase",
                }}
              >
                TRUELOVE • {templateCode}
              </span>
            </div>

            {/* Teks Hook Raksasa Kontras Tinggi */}
            <div
              style={{
                fontFamily: fonts.heading,
                fontSize: hookText.length > 48 ? 68 : 82,
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: "-0.025em",
                color: "#FFFFFF",
                WebkitTextStroke: "2.5px rgba(8, 5, 10, 0.92)",
                paintOrder: "stroke fill",
                textShadow:
                  "0 8px 0 rgba(8, 5, 10, 0.85), 0 18px 44px rgba(0, 0, 0, 0.88)",
                opacity: interpolate(hookSpring, [0, 0.45, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                transform: `translateY(${interpolate(hookSpring, [0, 1], [48, 0])}px) scale(${interpolate(hookSpring, [0, 1], [0.92, 1])})`,
              }}
            >
              {hookText}
            </div>

            {/* Aksen Bar Penegas */}
            <div
              style={{
                width: interpolate(hookSpring, [0, 1], [0, 210]),
                height: 8,
                borderRadius: 999,
                backgroundColor: palette.accentColor,
                boxShadow: `0 0 20px ${accentGlow}`,
              }}
            />
          </div>
        )}

        {/* SEGMEN 2-4: Mini Live Pill Halus di Pojok Kiri Atas */}
        {liveBadgeIn > 0.01 && (
          <div
            style={{
              position: "absolute",
              top: 48,
              left: 38,
              right: 38,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: liveBadgeIn,
              transform: `translateY(${interpolate(liveBadgeIn, [0, 1], [-18, 0])}px)`,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 22px",
                borderRadius: 999,
                backgroundColor: "rgba(12, 8, 14, 0.68)",
                border: `1.5px solid ${hexToRgba(palette.accentColor, 0.62)}`,
                boxShadow: "0 10px 28px rgba(0, 0, 0, 0.42)",
              }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: "50%",
                  backgroundColor: palette.accentColor,
                  opacity: liveDotPulse,
                }}
              />
              <span
                style={{
                  fontFamily: fonts.body,
                  fontSize: 22,
                  fontWeight: 800,
                  color: "#FFFFFF",
                }}
              >
                {templateTitle}
              </span>
            </div>

            <div
              style={{
                padding: "9px 18px",
                borderRadius: 999,
                backgroundColor: "rgba(12, 8, 14, 0.62)",
                border: "1px solid rgba(255, 255, 255, 0.22)",
                fontFamily: THEME.fonts.mono,
                fontSize: 18,
                fontWeight: 700,
                color: "#FAF6F0",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              {templateCode}
            </div>
          </div>
        )}

        {/* SEGMEN 3 (HIGHLIGHTS): Floating Glassmorphism Notification Pills di Atas/Samping */}
        {frame >= s2End && hlFadeOut > 0.01 && (
          <div
            style={{
              position: "absolute",
              top: 138,
              left: 34,
              right: 34,
              display: "flex",
              flexDirection: "column",
              gap: 20,
              opacity: hlFadeOut,
            }}
          >
            {highlights.map((item, idx) => {
              const enterAt = idx * Math.max(16, Math.round(perPillFrames * 0.72));
              const localPillFrame = hlFrame - enterAt;
              if (localPillFrame < 0) return null;

              const pSpring = spring({
                frame: localPillFrame,
                fps,
                config: { damping: 14, stiffness: 210, mass: 0.7 },
              });
              const isActive =
                hlFrame >= enterAt &&
                (idx === pillCount - 1 ||
                  hlFrame < (idx + 1) * Math.max(16, Math.round(perPillFrames * 0.72)));
              const alignRight = idx % 2 === 1;
              const slideFromX = alignRight ? 180 : -180;
              const floatY = Math.sin((hlFrame + idx * 17) * 0.09) * 4;

              return (
                <div
                  key={idx}
                  style={{
                    alignSelf: alignRight ? "flex-end" : "flex-start",
                    maxWidth: "88%",
                    display: "flex",
                    alignItems: "center",
                    gap: 18,
                    padding: "20px 26px",
                    borderRadius: 28,
                    background: isActive
                      ? `linear-gradient(135deg, rgba(16, 11, 20, 0.86) 0%, ${hexToRgba(palette.bgSecondary, 0.84)} 100%)`
                      : "rgba(14, 10, 18, 0.66)",
                    border: isActive
                      ? `2px solid ${palette.accentColor}`
                      : "1.5px solid rgba(255, 255, 255, 0.24)",
                    boxShadow: isActive
                      ? `0 20px 46px rgba(0, 0, 0, 0.52), 0 0 26px ${hexToRgba(palette.accentColor, 0.34)}`
                      : "0 12px 30px rgba(0, 0, 0, 0.36)",
                    opacity:
                      interpolate(pSpring, [0, 0.4, 1], [0, 1, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      }) * (isActive ? 1 : 0.86),
                    transform: `translate(${interpolate(pSpring, [0, 1], [slideFromX, 0]).toFixed(2)}px, ${floatY.toFixed(2)}px) scale(${interpolate(pSpring, [0, 1], [0.88, isActive ? 1.02 : 0.96]).toFixed(4)})`,
                  }}
                >
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 18,
                      backgroundColor: palette.accentColor,
                      color: btnContrast,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: THEME.fonts.mono,
                      fontSize: 22,
                      fontWeight: 900,
                      flexShrink: 0,
                      boxShadow: `0 6px 18px ${accentGlow}`,
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: THEME.fonts.mono,
                        fontSize: 15,
                        fontWeight: 700,
                        letterSpacing: "0.16em",
                        color: palette.accentColor,
                        textTransform: "uppercase",
                      }}
                    >
                      FITUR UNGGULAN
                    </span>
                    <span
                      style={{
                        fontFamily: fonts.body,
                        fontSize: 30,
                        fontWeight: 800,
                        lineHeight: 1.22,
                        color: "#FFFFFF",
                        textShadow: "0 2px 10px rgba(0, 0, 0, 0.65)",
                      }}
                    >
                      {item}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SEGMEN 4 (CTA): Kartu Overlay Kaca Elegan di Sepertiga Bawah Layar */}
        {frame >= s3End && (
          <div
            style={{
              position: "absolute",
              left: 34,
              right: 34,
              bottom: 64,
              padding: "38px 36px 34px",
              borderRadius: 36,
              background: `linear-gradient(155deg, rgba(14, 9, 18, 0.9) 0%, ${hexToRgba(palette.bgSecondary, 0.92)} 100%)`,
              border: `2px solid ${hexToRgba(palette.accentColor, 0.72)}`,
              boxShadow: `0 26px 68px rgba(0, 0, 0, 0.65), 0 0 42px ${hexToRgba(palette.accentColor, 0.28)}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              opacity: interpolate(ctaCardSpring, [0, 0.45, 1], [0, 1, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              transform: `translateY(${interpolate(ctaCardSpring, [0, 1], [140, 0]).toFixed(2)}px) scale(${interpolate(ctaCardSpring, [0, 1], [0.92, 1]).toFixed(4)})`,
            }}
          >
            <div
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: "0.24em",
                color: palette.accentColor,
                textTransform: "uppercase",
                marginBottom: 14,
              }}
            >
              TRUELOVE.ID • {templateCode}
            </div>
            <div
              style={{
                fontFamily: fonts.heading,
                fontSize: 48,
                fontWeight: 900,
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
                color: "#FFFFFF",
                marginBottom: 28,
              }}
            >
              {ctaTitle}
            </div>
            <div
              style={{
                padding: "22px 52px",
                borderRadius: 999,
                backgroundColor: palette.accentColor,
                color: btnContrast,
                fontFamily: fonts.body,
                fontSize: 32,
                fontWeight: 900,
                boxShadow: `0 16px 40px ${accentGlow}`,
                opacity: interpolate(ctaBtnSpring, [0, 1], [0, 1]),
                transform: `scale(${(interpolate(ctaBtnSpring, [0, 1], [0.85, 1]) * ctaPulse).toFixed(4)})`,
              }}
            >
              {ctaButton} →
            </div>
            {/* Garis progres halus di dasar kartu CTA */}
            <div
              style={{
                marginTop: 22,
                width: "60%",
                height: 5,
                borderRadius: 999,
                backgroundColor: "rgba(255, 255, 255, 0.16)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${ctaProgressBar.toFixed(1)}%`,
                  height: "100%",
                  borderRadius: 999,
                  backgroundColor: palette.accentColor,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
