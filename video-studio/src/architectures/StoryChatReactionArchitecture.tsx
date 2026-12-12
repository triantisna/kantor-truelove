import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DemoScreenVideo } from "./DemoScreenVideo";
import {
  contrastTextForHex,
  ExtractedPalette,
  hexToRgba,
  ResolvedFontPair,
  THEME,
} from "../truelove/types";
import type { ArchitectureLayoutProps } from "./types";

const REACTION_EMOJIS = ["🥹", "❤️", "✨"];

const StoryChatHookScene: React.FC<{
  hookText: string;
  templateTitle: string;
  templateCode: string;
  coupleNames: string;
  duration: number;
  palette: ExtractedPalette;
  fonts: ResolvedFontPair;
}> = ({
  hookText,
  templateTitle,
  templateCode,
  coupleNames,
  duration,
  palette,
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const bubble1 = spring({
    frame: frame - 3,
    fps,
    config: { damping: 14, stiffness: 190 },
  });
  const bubble2 = spring({
    frame: frame - 15,
    fps,
    config: { damping: 14, stiffness: 185 },
  });
  const linkCard = spring({
    frame: frame - 27,
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  const tapFrame = Math.max(38, duration - 22);
  const cursorMove = interpolate(frame, [tapFrame - 14, tapFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const tapPulse = spring({
    frame: Math.max(0, frame - tapFrame),
    fps,
    config: { damping: 11, stiffness: 260 },
  });
  const zoomIntoTemplate = interpolate(
    frame,
    [tapFrame + 4, duration],
    [1, 1.32],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );
  const fadeOut = interpolate(frame, [duration - 9, duration], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const names = coupleNames.split("&").map((s) => s.trim());
  const receiverName = names[1] || names[0] || "Sayang";
  const incomingBg = palette.isDark ? palette.bgSecondary : "#FFFFFF";
  const outgoingBg = palette.accentColor;
  const outgoingText = contrastTextForHex(outgoingBg);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        padding: "96px 52px 140px",
        justifyContent: "flex-start",
        opacity: fadeOut,
        transform: `scale(${zoomIntoTemplate.toFixed(4)})`,
        zIndex: 4,
      }}
    >
      {/* Header Chat Realistis */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "20px 28px",
          borderRadius: 30,
          backgroundColor: hexToRgba(palette.bgSecondary, 0.94),
          border: `1.5px solid ${hexToRgba(palette.accentColor, 0.4)}`,
          marginBottom: 38,
          boxShadow: "0 14px 36px rgba(0, 0, 0, 0.22)",
        }}
      >
        <div
          style={{
            width: 68,
            height: 68,
            borderRadius: "50%",
            backgroundColor: palette.accentColor,
            color: outgoingText,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: fonts.heading,
            fontSize: 30,
            fontWeight: 900,
          }}
        >
          {receiverName.slice(0, 1).toUpperCase()}
        </div>
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontFamily: fonts.body,
              fontSize: 32,
              fontWeight: 800,
              color: palette.textPrimary,
            }}
          >
            {receiverName} 🤍
          </div>
          <div
            style={{
              fontFamily: fonts.body,
              fontSize: 21,
              color: palette.accentColor,
              fontWeight: 700,
            }}
          >
            ● online • sedang melihat chat
          </div>
        </div>
        <div
          style={{
            padding: "8px 16px",
            borderRadius: 999,
            backgroundColor: hexToRgba(palette.accentColor, 0.16),
            fontFamily: THEME.fonts.mono,
            fontSize: 18,
            fontWeight: 800,
            color: palette.accentColor,
          }}
        >
          20:00
        </div>
      </div>

      {/* Gelembung Chat Pengirim + Kartu Tautan */}
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            alignSelf: "flex-end",
            maxWidth: "82%",
            padding: "24px 30px",
            borderRadius: "28px 28px 8px 28px",
            backgroundColor: outgoingBg,
            color: outgoingText,
            fontFamily: fonts.body,
            fontSize: 33,
            fontWeight: 700,
            lineHeight: 1.32,
            boxShadow: `0 16px 38px ${hexToRgba(palette.accentColor, 0.34)}`,
            opacity: interpolate(bubble1, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(bubble1, [0, 1], [34, 0]).toFixed(2)}px) scale(${interpolate(bubble1, [0, 1], [0.92, 1]).toFixed(4)})`,
          }}
        >
          {hookText}
        </div>

        <div
          style={{
            alignSelf: "flex-end",
            maxWidth: "78%",
            padding: "20px 28px",
            borderRadius: "26px 26px 8px 26px",
            backgroundColor: incomingBg,
            border: `1.5px solid ${hexToRgba(palette.accentColor, 0.32)}`,
            color: palette.textPrimary,
            fontFamily: fonts.body,
            fontSize: 30,
            fontWeight: 600,
            lineHeight: 1.32,
            boxShadow: "0 12px 30px rgba(0, 0, 0, 0.18)",
            opacity: interpolate(bubble2, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(bubble2, [0, 1], [30, 0]).toFixed(2)}px)`,
          }}
        >
          Coba klik link ini deh, khusus buat kamu 👇
        </div>

        {/* Kartu Tautan TRUELOVE + Animasi Ketukan Jari */}
        <div
          style={{
            position: "relative",
            alignSelf: "flex-end",
            width: "92%",
            marginTop: 6,
            borderRadius: 32,
            overflow: "hidden",
            backgroundColor: incomingBg,
            border: `2.5px solid ${palette.accentColor}`,
            boxShadow: `0 22px 56px ${hexToRgba(palette.accentColor, 0.3)}`,
            opacity: interpolate(linkCard, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(linkCard, [0, 1], [44, 0]).toFixed(2)}px) scale(${(frame >= tapFrame ? interpolate(tapPulse, [0, 0.45, 1], [1, 0.94, 1.03]) : 1).toFixed(4)})`,
          }}
        >
          <div
            style={{
              padding: "26px 30px",
              background: `linear-gradient(135deg, ${palette.bgSecondary} 0%, ${hexToRgba(palette.accentColor, 0.24)} 100%)`,
              borderBottom: `1px solid ${hexToRgba(palette.accentColor, 0.32)}`,
            }}
          >
            <div
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 19,
                fontWeight: 800,
                letterSpacing: "0.2em",
                color: palette.accentColor,
                textTransform: "uppercase",
              }}
            >
              TRUELOVE.ID • {templateCode}
            </div>
            <div
              style={{
                marginTop: 10,
                fontFamily: fonts.heading,
                fontSize: 44,
                fontWeight: 800,
                color: palette.textPrimary,
                lineHeight: 1.15,
              }}
            >
              {templateTitle}
            </div>
          </div>
          <div
            style={{
              padding: "20px 30px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                fontFamily: fonts.body,
                fontSize: 25,
                color: palette.textMuted,
                fontWeight: 600,
              }}
            >
              truelove.id/{templateCode}
            </span>
            <span
              style={{
                padding: "10px 24px",
                borderRadius: 999,
                backgroundColor: palette.accentColor,
                color: outgoingText,
                fontFamily: fonts.body,
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              Buka Link →
            </span>
          </div>

          {/* Indikator Ketukan Jari / Tap Ripple Deterministik */}
          {cursorMove > 0.02 && (
            <div
              style={{
                position: "absolute",
                right: interpolate(cursorMove, [0, 1], [230, 72]),
                bottom: interpolate(cursorMove, [0, 1], [-70, 18]),
                width: 72,
                height: 72,
                borderRadius: "50%",
                border: `4px solid ${palette.accentColor}`,
                backgroundColor: hexToRgba(palette.accentColor, 0.28),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 34,
                transform: `scale(${(frame >= tapFrame ? interpolate(tapPulse, [0, 1], [0.82, 1.55]) : 1).toFixed(4)})`,
                opacity: interpolate(cursorMove, [0, 0.2, 1], [0, 1, 0.95]),
                pointerEvents: "none",
              }}
            >
              👆
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const StoryDemoWithReactionsAndCta: React.FC<{
  demoVideoFile: string;
  demoPlaybackRate: number;
  demoLoopDurationInFrames: number;
  demoStageStart: number;
  scene1Duration: number;
  templateTitle: string;
  templateCode: string;
  coupleNames: string;
  highlights: string[];
  ctaTitle: string;
  ctaButton: string;
  scene2Duration: number;
  scene3Duration: number;
  scene4Duration: number;
  palette: ExtractedPalette;
  fonts: ResolvedFontPair;
}> = ({
  demoVideoFile,
  demoPlaybackRate,
  demoLoopDurationInFrames,
  demoStageStart,
  scene1Duration,
  templateTitle,
  templateCode,
  coupleNames,
  highlights,
  ctaTitle,
  ctaButton,
  scene2Duration,
  scene3Duration,
  scene4Duration,
  palette,
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const stageFrame = Math.max(0, frame - demoStageStart);
  const s3Start = scene1Duration + scene2Duration;
  const s4Start = s3Start + scene3Duration;

  const enterSpring = spring({
    frame: stageFrame,
    fps,
    config: { damping: 16, stiffness: 155 },
  });
  const breathingFloat = Math.sin(stageFrame * 0.055) * 6;

  // Segmen 3: Balasan Chat Reaksi Emosional kiri-kanan di atas demo yang berjalan
  const hlFrame = Math.max(0, frame - s3Start);
  const reactionGap = Math.max(18, Math.round(scene3Duration * 0.25));
  const reactionsFadeOut = interpolate(
    frame,
    [s4Start - 10, s4Start + 2],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Segmen 4: Banner Kartu Ajakan Bersih di Bagian Bawah Layar
  const ctaLocal = Math.max(0, frame - s4Start);
  const ctaSpring = spring({
    frame: Math.max(0, ctaLocal - 2),
    fps,
    config: { damping: 15, stiffness: 180 },
  });
  const ctaPulse =
    ctaLocal > 14 ? 1 + Math.sin((ctaLocal - 14) * 0.18) * 0.03 : 1;
  const ctaBackdropDim = interpolate(frame, [s4Start - 4, s4Start + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const names = coupleNames.split("&").map((s) => s.trim());
  const senderName = names[0] || "Kamu";
  const receiverName = names[1] || "Doi";
  const btnContrast = contrastTextForHex(palette.accentColor);
  const scene4Safe = Math.max(1, scene4Duration);
  const progressBar = interpolate(ctaLocal, [0, scene4Safe], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        padding: "24px 22px 24px",
      }}
    >
      {/* Fokus Layar Template Besar (Browser Mobile Modern) */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: 48,
          padding: 10,
          backgroundColor: "#141016",
          border: `2px solid ${hexToRgba(palette.accentColor, 0.6)}`,
          boxShadow: `0 28px 80px rgba(0, 0, 0, 0.6), 0 0 38px ${hexToRgba(palette.accentColor, 0.22)}`,
          transform: `translateY(${breathingFloat.toFixed(2)}px) scale(${interpolate(enterSpring, [0, 1], [0.86, 1]).toFixed(4)})`,
          opacity: interpolate(enterSpring, [0, 0.45, 1], [0, 1, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: 40,
            overflow: "hidden",
            backgroundColor: palette.bgSecondary,
          }}
        >
          <DemoScreenVideo
            src={demoVideoFile}
            startFrame={demoStageStart}
            premountFor={30}
            playbackRate={demoPlaybackRate}
            clipDurationInFrames={demoLoopDurationInFrames}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />

          {/* Top Browser Bar tipis */}
          <div
            style={{
              position: "absolute",
              top: 24,
              left: 26,
              right: 26,
              padding: "12px 22px",
              borderRadius: 999,
              backgroundColor: "rgba(12, 8, 14, 0.72)",
              border: `1px solid ${hexToRgba(palette.accentColor, 0.45)}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 18,
                fontWeight: 700,
                color: palette.accentColor,
              }}
            >
              🔒 truelove.id/{templateCode}
            </span>
            <span
              style={{
                fontFamily: fonts.body,
                fontSize: 20,
                fontWeight: 700,
                color: "#FAF6F0",
              }}
            >
              {templateTitle}
            </span>
          </div>

          {/* Scrim halus saat balasan reaksi & CTA masuk */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background: `linear-gradient(180deg, rgba(10, 6, 12, ${frame >= s3Start && frame < s4Start ? 0.34 : 0.08}) 0%, rgba(10, 6, 12, 0.05) 52%, rgba(10, 6, 12, ${(0.24 + ctaBackdropDim * 0.56).toFixed(3)}) 100%)`,
            }}
          />

          {/* SEGMEN 3: Balasan Chat Reaksi Emosional (masuk kiri-kanan di atas demo) */}
          {frame >= s3Start && reactionsFadeOut > 0.01 && (
            <div
              style={{
                position: "absolute",
                top: 120,
                left: 28,
                right: 28,
                display: "flex",
                flexDirection: "column",
                gap: 24,
                opacity: reactionsFadeOut,
              }}
            >
              {highlights.slice(0, 3).map((item, idx) => {
                const startAt = idx * reactionGap;
                const localF = hlFrame - startAt;
                if (localF < 0) return null;

                const bubbleSpring = spring({
                  frame: localF,
                  fps,
                  config: { damping: 13, stiffness: 215, mass: 0.68 },
                });
                const emojiSpring = spring({
                  frame: Math.max(0, localF - 8),
                  fps,
                  config: { damping: 10, stiffness: 260 },
                });

                const isRight = idx % 2 === 1;
                const slideFrom = isRight ? 260 : -260;
                const author = isRight ? senderName : receiverName;
                const emoji = REACTION_EMOJIS[idx % REACTION_EMOJIS.length];

                return (
                  <div
                    key={idx}
                    style={{
                      position: "relative",
                      alignSelf: isRight ? "flex-end" : "flex-start",
                      maxWidth: "84%",
                      display: "flex",
                      flexDirection: isRight ? "row-reverse" : "row",
                      alignItems: "flex-end",
                      gap: 14,
                      opacity: interpolate(bubbleSpring, [0, 0.4, 1], [0, 1, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      }),
                      transform: `translateX(${interpolate(bubbleSpring, [0, 1], [slideFrom, 0]).toFixed(2)}px) scale(${interpolate(bubbleSpring, [0, 1], [0.86, 1]).toFixed(4)})`,
                    }}
                  >
                    {/* Avatar Mini */}
                    <div
                      style={{
                        width: 50,
                        height: 50,
                        borderRadius: "50%",
                        backgroundColor: isRight
                          ? palette.accentColor
                          : "rgba(250, 246, 240, 0.94)",
                        color: isRight ? btnContrast : "#1A1614",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: fonts.heading,
                        fontSize: 22,
                        fontWeight: 900,
                        flexShrink: 0,
                        boxShadow: "0 8px 20px rgba(0, 0, 0, 0.35)",
                      }}
                    >
                      {author.slice(0, 1).toUpperCase()}
                    </div>

                    {/* Gelembung Chat Reaksi */}
                    <div
                      style={{
                        position: "relative",
                        padding: "20px 26px",
                        borderRadius: isRight
                          ? "28px 28px 8px 28px"
                          : "28px 28px 28px 8px",
                        backgroundColor: isRight
                          ? palette.accentColor
                          : "rgba(18, 13, 22, 0.9)",
                        border: isRight
                          ? "2px solid rgba(255, 255, 255, 0.35)"
                          : `2px solid ${palette.accentColor}`,
                        boxShadow: "0 18px 44px rgba(0, 0, 0, 0.48)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 16,
                          marginBottom: 6,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: THEME.fonts.mono,
                            fontSize: 15,
                            fontWeight: 800,
                            letterSpacing: "0.1em",
                            color: isRight
                              ? hexToRgba(btnContrast, 0.8)
                              : palette.accentColor,
                            textTransform: "uppercase",
                          }}
                        >
                          {author} • baru saja
                        </span>
                      </div>
                      <div
                        style={{
                          fontFamily: fonts.body,
                          fontSize: 31,
                          fontWeight: 800,
                          lineHeight: 1.24,
                          color: isRight ? btnContrast : "#FFFFFF",
                        }}
                      >
                        {item}
                      </div>

                      {/* Badge Reaksi Emoji Melayang */}
                      <div
                        style={{
                          position: "absolute",
                          top: -18,
                          right: isRight ? undefined : -14,
                          left: isRight ? -14 : undefined,
                          width: 46,
                          height: 46,
                          borderRadius: "50%",
                          backgroundColor: "#FFFFFF",
                          boxShadow: "0 8px 22px rgba(0, 0, 0, 0.38)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 24,
                          transform: `scale(${interpolate(emojiSpring, [0, 1], [0.2, 1]).toFixed(4)})`,
                          opacity: interpolate(emojiSpring, [0, 0.4, 1], [0, 1, 1], {
                            extrapolateLeft: "clamp",
                            extrapolateRight: "clamp",
                          }),
                        }}
                      >
                        {emoji}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* SEGMEN 4: Banner Kartu Ajakan Bersih di Bagian Bawah Layar */}
          {frame >= s4Start && (
            <div
              style={{
                position: "absolute",
                left: 28,
                right: 28,
                bottom: 52,
                padding: "36px 34px 30px",
                borderRadius: 34,
                backgroundColor: palette.isDark
                  ? "rgba(16, 11, 20, 0.94)"
                  : "rgba(255, 252, 248, 0.96)",
                border: `2.5px solid ${palette.accentColor}`,
                boxShadow: `0 24px 64px rgba(0, 0, 0, 0.56), 0 0 38px ${hexToRgba(palette.accentColor, 0.28)}`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                opacity: interpolate(ctaSpring, [0, 0.5, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                transform: `translateY(${interpolate(ctaSpring, [0, 1], [120, 0]).toFixed(2)}px)`,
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
                  marginBottom: 12,
                }}
              >
                KIRIM LINK KE DOI • {templateCode}
              </div>
              <div
                style={{
                  fontFamily: fonts.heading,
                  fontSize: 46,
                  fontWeight: 900,
                  lineHeight: 1.16,
                  color: palette.textPrimary,
                  marginBottom: 26,
                }}
              >
                {ctaTitle}
              </div>
              <div
                style={{
                  padding: "22px 54px",
                  borderRadius: 999,
                  backgroundColor: palette.accentColor,
                  color: btnContrast,
                  fontFamily: fonts.body,
                  fontSize: 32,
                  fontWeight: 900,
                  boxShadow: `0 16px 40px ${hexToRgba(palette.accentColor, 0.44)}`,
                  transform: `scale(${ctaPulse.toFixed(4)})`,
                }}
              >
                {ctaButton} →
              </div>
              <div
                style={{
                  marginTop: 20,
                  width: "56%",
                  height: 4,
                  borderRadius: 999,
                  backgroundColor: hexToRgba(palette.textPrimary, 0.14),
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${progressBar.toFixed(1)}%`,
                    height: "100%",
                    borderRadius: 999,
                    backgroundColor: palette.accentColor,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Arsitektur 3: Story Chat Reaction (Alur Chat -> Tap Link -> Demo Fokus -> Balasan Reaksi Real-Time -> Banner CTA)
 */
export const StoryChatReactionArchitecture: React.FC<ArchitectureLayoutProps> = ({
  hookText,
  templateTitle,
  templateCode,
  coupleNames,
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
  const demoStageStart = Math.max(0, demoStartFrame - 8);

  return (
    <AbsoluteFill style={{ backgroundColor: palette.bgPrimary }}>
      {/* Lapisan Demo + Balasan Reaksi + CTA: video demo mulai tepat di demoStartFrame - 8 saat ketukan link selesai */}
      <StoryDemoWithReactionsAndCta
        demoVideoFile={demoVideoFile}
        demoPlaybackRate={demoPlaybackRate}
        demoLoopDurationInFrames={demoLoopDurationInFrames}
        demoStageStart={demoStageStart}
        scene1Duration={scene1Duration}
        templateTitle={templateTitle}
        templateCode={templateCode}
        coupleNames={coupleNames}
        highlights={highlights}
        ctaTitle={ctaTitle}
        ctaButton={ctaButton}
        scene2Duration={scene2Duration}
        scene3Duration={scene3Duration}
        scene4Duration={scene4Duration}
        palette={palette}
        fonts={fonts}
      />

      {/* Lapisan Chat Hook di atas: memudar tepat ketika layar HP demo terbuka */}
      <Sequence
        durationInFrames={scene1Duration}
        name="Story Chat — Adegan 1 Chat & Tap Link"
      >
        <StoryChatHookScene
          hookText={hookText}
          templateTitle={templateTitle}
          templateCode={templateCode}
          coupleNames={coupleNames}
          duration={scene1Duration}
          palette={palette}
          fonts={fonts}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
