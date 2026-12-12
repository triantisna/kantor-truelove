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

const TiltScene1Editorial: React.FC<{
  hookText: string;
  templateCode: string;
  duration: number;
  palette: ExtractedPalette;
  headingFont: string;
}> = ({ hookText, templateCode, duration, palette, headingFont }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const lineWipe = interpolate(frame, [2, 24], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const textSpring = spring({
    frame: frame - 8,
    fps,
    config: { damping: 15, stiffness: 165 },
  });
  const exitOpacity = interpolate(
    frame,
    [Math.max(24, duration - 12), duration],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        justifyContent: "center",
        alignItems: "flex-start",
        padding: "0 82px",
        opacity: exitOpacity,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "10px 24px",
          borderRadius: 999,
          backgroundColor: hexToRgba(palette.accentColor, 0.16),
          border: `1.5px solid ${palette.accentColor}`,
          color: palette.accentColor,
          fontFamily: THEME.fonts.mono,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: "0.22em",
          textTransform: "uppercase",
          marginBottom: 34,
          opacity: interpolate(textSpring, [0, 1], [0, 1]),
        }}
      >
        LAUNCH • {templateCode}
      </div>

      {/* Editorial Wipe Accent Line */}
      <div
        style={{
          width: `${lineWipe}%`,
          height: 4,
          backgroundColor: palette.accentColor,
          marginBottom: 38,
          borderRadius: 999,
        }}
      />

      <div
        style={{
          fontFamily: headingFont,
          fontSize: 82,
          fontWeight: 700,
          lineHeight: 1.14,
          letterSpacing: "-0.02em",
          color: palette.textPrimary,
          opacity: interpolate(textSpring, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(textSpring, [0, 1], [48, 0])}px)`,
        }}
      >
        {hookText}
      </div>
    </AbsoluteFill>
  );
};

const TiltStagePhoneAndSplit: React.FC<{
  demoVideoFile: string;
  demoPlaybackRate: number;
  demoLoopDurationInFrames: number;
  templateTitle: string;
  templateCode: string;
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
  templateTitle,
  templateCode,
  highlights,
  ctaTitle,
  ctaButton,
  scene2Duration,
  scene3Duration,
  palette,
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const s3Start = scene2Duration;
  const s4Start = scene2Duration + scene3Duration;

  // Adegan 2: masuk dari bawah dengan perspektif 3D tilt lalu lurus menghadap depan
  const entryT = interpolate(frame, [0, 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const flattenT = interpolate(
    frame,
    [28, Math.min(scene2Duration - 10, 96)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    }
  );

  // Adegan 3: HP bergeser ke kiri (skala ~0.68) sementara 3 kartu masuk di kanan
  const toSplit = interpolate(frame, [s3Start, s3Start + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  // Adegan 4: HP kembali ke tengah bawah + CTA tampil di atas
  const toCta = interpolate(frame, [s4Start, s4Start + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const breathingFloat = Math.sin(frame * 0.06) * 8;
  const phoneTranslateY =
    interpolate(entryT, [0, 1], [520, 0]) +
    interpolate(toCta, [0, 1], [0, 360]) +
    breathingFloat;
  const phoneTranslateX =
    interpolate(toSplit, [0, 1], [0, -255]) +
    interpolate(toCta, [0, 1], [0, 255]);
  const phoneScale =
    interpolate(toSplit, [0, 1], [1, 0.68]) +
    interpolate(toCta, [0, 1], [0, 0.1]);

  const rotY =
    interpolate(flattenT, [0, 1], [-22, 0]) +
    interpolate(toSplit, [0, 1], [0, 14]) -
    interpolate(toCta, [0, 1], [0, 14]);
  const rotX =
    interpolate(flattenT, [0, 1], [14, 0]) +
    interpolate(toCta, [0, 1], [0, 10]);

  const hlFrame = Math.max(0, frame - s3Start);
  const hlExitOpacity = interpolate(frame, [s4Start - 10, s4Start + 4], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cardGap = Math.max(14, Math.round(scene3Duration * 0.18));

  const ctaFrame = Math.max(0, frame - s4Start);
  const ctaSpring = spring({
    frame: ctaFrame - 4,
    fps,
    config: { damping: 14, stiffness: 170 },
  });
  const btnPulse = ctaFrame > 20 ? 1 + Math.sin(ctaFrame * 0.15) * 0.025 : 1;
  const btnText = contrastTextForHex(palette.accentColor);
  const ctaGlow = interpolate(toCta, [0, 1], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.bgPrimary,
        overflow: "hidden",
      }}
    >
      {/* Background radial halo behind phone */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 880,
          height: 880,
          marginLeft: -440,
          marginTop: -440,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${hexToRgba(palette.accentColor, 0.24 + ctaGlow * 0.14)} 0%, ${hexToRgba(palette.bgSecondary, 0.3)} 48%, transparent 74%)`,
        }}
      />

      {/* Top Title Pill during Scene 2 */}
      <div
        style={{
          position: "absolute",
          top: 90,
          left: 0,
          right: 0,
          textAlign: "center",
          opacity:
            interpolate(entryT, [0.4, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) *
            (1 - toSplit),
        }}
      >
        <div
          style={{
            fontFamily: THEME.fonts.mono,
            fontSize: 20,
            letterSpacing: "0.24em",
            color: palette.accentColor,
            textTransform: "uppercase",
            fontWeight: 700,
          }}
        >
          LIVE PREVIEW • {templateCode}
        </div>
        <div
          style={{
            marginTop: 8,
            fontFamily: fonts.heading,
            fontSize: 48,
            fontWeight: 700,
            color: palette.textPrimary,
          }}
        >
          {templateTitle}
        </div>
      </div>

      {/* 3D Perspective Phone Mockup */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 540,
          height: 1120,
          marginLeft: -270,
          marginTop: -540,
          transform: `translate(${phoneTranslateX}px, ${phoneTranslateY}px) scale(${phoneScale}) perspective(1200px) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
          borderRadius: 62,
          padding: 14,
          backgroundColor: "#141016",
          border: `3px solid ${hexToRgba(palette.accentColor, 0.7)}`,
          boxShadow: `0 36px 96px rgba(0, 0, 0, 0.62), 0 0 54px ${hexToRgba(palette.accentColor, 0.22 + ctaGlow * 0.2)}`,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 50,
            overflow: "hidden",
            backgroundColor: palette.bgSecondary,
          }}
        >
          <DemoScreenVideo
            src={demoVideoFile}
            startFrame={0}
            premountFor={30}
            playbackRate={demoPlaybackRate}
            clipDurationInFrames={demoLoopDurationInFrames}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      </div>

      {/* Scene 3: Right-Side Highlight Cards (Split Layout) */}
      {frame >= s3Start && frame <= s4Start + 10 && (
        <div
          style={{
            position: "absolute",
            right: 48,
            top: 430,
            width: 500,
            display: "flex",
            flexDirection: "column",
            gap: 24,
            opacity: hlExitOpacity,
          }}
        >
          <div
            style={{
              fontFamily: THEME.fonts.mono,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "0.22em",
              color: palette.accentColor,
              textTransform: "uppercase",
            }}
          >
            KEUNGGULAN UTAMA
          </div>
          {highlights.map((item, idx) => {
            const s = spring({
              frame: hlFrame - 6 - idx * cardGap,
              fps,
              config: { damping: 14, stiffness: 185 },
            });
            return (
              <div
                key={idx}
                style={{
                  padding: "26px 28px",
                  borderRadius: 24,
                  backgroundColor: hexToRgba(palette.bgSecondary, 0.96),
                  border: `2px solid ${hexToRgba(palette.accentColor, 0.55)}`,
                  boxShadow: "0 18px 44px rgba(0,0,0,0.34)",
                  opacity: interpolate(s, [0, 0.5, 1], [0, 1, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                  transform: `translateX(${interpolate(s, [0, 1], [120, 0])}px)`,
                }}
              >
                <div
                  style={{
                    fontFamily: THEME.fonts.mono,
                    fontSize: 18,
                    fontWeight: 800,
                    color: palette.accentColor,
                    marginBottom: 8,
                  }}
                >
                  0{idx + 1}
                </div>
                <div
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 32,
                    fontWeight: 700,
                    color: palette.textPrimary,
                    lineHeight: 1.24,
                  }}
                >
                  {item}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Scene 4: Top CTA Header & Accent Pill Button above Glowing Phone */}
      {frame >= s4Start && (
        <div
          style={{
            position: "absolute",
            top: 120,
            left: 64,
            right: 64,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            opacity: interpolate(ctaSpring, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(ctaSpring, [0, 1], [-40, 0])}px)`,
          }}
        >
          <div
            style={{
              fontFamily: THEME.fonts.mono,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.28em",
              color: palette.accentColor,
              marginBottom: 16,
            }}
          >
            TRUELOVE • {templateCode.toUpperCase()}
          </div>
          <div
            style={{
              fontFamily: fonts.heading,
              fontSize: 60,
              fontWeight: 700,
              lineHeight: 1.18,
              color: palette.textPrimary,
              marginBottom: 38,
            }}
          >
            {ctaTitle}
          </div>
          <div
            style={{
              padding: "26px 60px",
              borderRadius: 999,
              backgroundColor: palette.accentColor,
              color: btnText,
              fontFamily: fonts.body,
              fontSize: 34,
              fontWeight: 800,
              boxShadow: `0 20px 52px ${hexToRgba(palette.accentColor, 0.45)}`,
              transform: `scale(${btnPulse})`,
            }}
          >
            {ctaButton} →
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/**
 * Arsitektur 5: Product Tilt 3D (Editorial Wipe + HP 3D Tilt + Split Kiri-Kanan)
 */
export const ProductTiltArchitecture: React.FC<ArchitectureLayoutProps> = ({
  hookText,
  templateTitle,
  templateCode,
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
  return (
    <AbsoluteFill style={{ backgroundColor: palette.bgPrimary }}>
      <Sequence
        durationInFrames={scene1Duration}
        name="Product Tilt — Adegan 1 Editorial Hook"
      >
        <TiltScene1Editorial
          hookText={hookText}
          templateCode={templateCode}
          duration={scene1Duration}
          palette={palette}
          headingFont={fonts.heading}
        />
      </Sequence>
      <Sequence
        from={demoStartFrame}
        durationInFrames={scene2Duration + scene3Duration + scene4Duration}
        premountFor={30}
        name="Product Tilt — Adegan 2/3/4 3D Tilt + Split + CTA"
      >
        <TiltStagePhoneAndSplit
          demoVideoFile={demoVideoFile}
          demoPlaybackRate={demoPlaybackRate}
          demoLoopDurationInFrames={demoLoopDurationInFrames}
          templateTitle={templateTitle}
          templateCode={templateCode}
          highlights={highlights}
          ctaTitle={ctaTitle}
          ctaButton={ctaButton}
          scene2Duration={scene2Duration}
          scene3Duration={scene3Duration}
          scene4Duration={scene4Duration}
          palette={palette}
          fonts={fonts}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
