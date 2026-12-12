import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  ExtractedPalette,
  hexToRgba,
  ResolvedFontPair,
  THEME,
  VISUAL_THEME_PRESETS,
} from "../types";

type Scene1Props = {
  hookText: string;
  templateCode: string;
  sceneDurationInFrames: number;
  palette?: ExtractedPalette;
  fonts?: ResolvedFontPair;
};

const VelvetCurtainPanel: React.FC<{
  side: "left" | "right";
  openProgress: number;
  palette: ExtractedPalette;
}> = ({ side, openProgress, palette }) => {
  const isLeft = side === "left";
  const slidePercent = interpolate(openProgress, [0, 1], [0, 108], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const swaySkew = interpolate(
    openProgress,
    [0, 0.4, 1],
    [0, isLeft ? -2.4 : 2.4, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const foldsGradient = `repeating-linear-gradient(90deg, ${palette.bgPrimary} 0px, ${palette.bgSecondary} 34px, ${hexToRgba(palette.bgSecondary, 0.85)} 58px, ${palette.bgPrimary} 118px)`;

  return (
    <div
      style={{
        position: "absolute",
        top: -40,
        bottom: -40,
        width: "54%",
        left: isLeft ? "-2%" : undefined,
        right: isLeft ? undefined : "-2%",
        transform: `translateX(${isLeft ? -slidePercent : slidePercent}%) skewX(${swaySkew}deg)`,
        transformOrigin: isLeft ? "top left" : "top right",
        backgroundImage: foldsGradient,
        boxShadow: isLeft
          ? "24px 0 80px rgba(0, 0, 0, 0.72)"
          : "-24px 0 80px rgba(0, 0, 0, 0.72)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.58) 0%, transparent 32%, rgba(0,0,0,0.28) 70%, rgba(0,0,0,0.78) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          width: 10,
          right: isLeft ? 0 : undefined,
          left: isLeft ? undefined : 0,
          background: `linear-gradient(180deg, ${hexToRgba(palette.accentColor, 0.65)} 0%, ${palette.accentColor} 50%, ${hexToRgba(palette.accentColor, 0.65)} 100%)`,
          boxShadow: `0 0 18px ${hexToRgba(palette.accentColor, 0.48)}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          width: 2,
          right: isLeft ? 18 : undefined,
          left: isLeft ? undefined : 18,
          backgroundColor: hexToRgba(palette.accentColor, 0.45),
        }}
      />
    </div>
  );
};

const CONFETTI_BITS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: 100 + ((i * 157) % 880),
  startY: -40 - ((i * 73) % 180),
  speed: 6 + (i % 5) * 2.2,
  size: 12 + (i % 4) * 5,
  rot: (i * 47) % 360,
  isCircle: i % 3 === 0,
}));

const ARCHETYPE_KICKER: Record<ExtractedPalette["motionArchetype"], string> = {
  "cinema-velvet": "NOW SHOWING",
  "starlight-vow": "UNDER THE STARS",
  "warm-letter": "A LETTER FOR YOU",
  "playful-polaroid": "SPECIAL MOMENT",
  "minimal-luxury": "CURATED EDITION",
};

const ARCHETYPE_TEASER: Record<ExtractedPalette["motionArchetype"], string> = {
  "cinema-velvet": "Saatnya bikin momen kalian terasa seperti film layar lebar.",
  "starlight-vow": "Satu link privat untuk momen yang takkan pernah dilupakan.",
  "warm-letter": "Pesan hangat yang bisa dibuka ulang kapan pun rindu datang.",
  "playful-polaroid": "Kejutan manis penuh interaksi langsung dari layar HP.",
  "minimal-luxury": "Desain elegan, link privat, siap dikirim hari ini.",
};

export const Scene1HookCurtains: React.FC<Scene1Props> = ({
  hookText,
  templateCode,
  sceneDurationInFrames,
  palette = VISUAL_THEME_PRESETS["cinema-velvet"],
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const archetype = palette.motionArchetype;
  const headingFont = fonts?.heading ?? THEME.fonts.serif;
  const bodyFont = fonts?.body ?? THEME.fonts.sans;

  const exitStart = Math.max(40, sceneDurationInFrames - 15);
  const valanceLiftStart = Math.max(30, sceneDurationInFrames - 26);

  const curtainOpen = interpolate(
    frame,
    [2, Math.min(68, exitStart - 6)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    }
  );

  const valanceLift = interpolate(
    frame,
    [valanceLiftStart, sceneDurationInFrames - 2],
    [0, -140],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );

  const badgeSpring = spring({
    frame: frame - 8,
    fps,
    config: { damping: 16, stiffness: 160, mass: 0.8 },
  });

  const headlineSpring = spring({
    frame: frame - 14,
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.9 },
  });

  const ruleSpring = spring({
    frame: frame - 26,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const exitProgress = interpolate(
    frame,
    [exitStart, sceneDurationInFrames],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );
  const contentExitOpacity = 1 - exitProgress;
  const contentExitY = interpolate(exitProgress, [0, 1], [0, -56]);

  const stageGlow = interpolate(
    frame,
    [10, Math.round(sceneDurationInFrames * 0.5), exitStart],
    [0, 0.9, 0.35],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const words = hookText.trim().split(/\s+/);

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {/* Center spotlight glow adapted to palette */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 860,
          height: 860,
          marginLeft: -430,
          marginTop: -430,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${hexToRgba(palette.accentColor, palette.isDark ? 0.2 : 0.16)} 0%, ${hexToRgba(palette.bgSecondary, 0.28)} 42%, transparent 72%)`,
          opacity: stageGlow * contentExitOpacity,
        }}
      />

      {/* Archetype-specific background ornaments (100% frame-driven) */}
      {archetype === "starlight-vow" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: contentExitOpacity,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: 760,
              height: 760,
              marginLeft: -380,
              marginTop: -380,
              borderRadius: "50%",
              border: `1.5px solid ${hexToRgba(palette.accentColor, 0.32)}`,
              transform: `scale(${interpolate(badgeSpring, [0, 1], [0.55, 1.05])}) rotate(${frame * 0.18}deg)`,
              opacity: interpolate(badgeSpring, [0, 1], [0, 0.7]),
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: 580,
              height: 580,
              marginLeft: -290,
              marginTop: -290,
              borderRadius: "50%",
              border: `1px dashed ${hexToRgba(palette.accentColor, 0.28)}`,
              transform: `scale(${interpolate(headlineSpring, [0, 1], [0.7, 1])}) rotate(${-frame * 0.24}deg)`,
            }}
          />
        </div>
      )}

      {archetype === "playful-polaroid" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: contentExitOpacity,
            pointerEvents: "none",
          }}
        >
          {CONFETTI_BITS.map((c) => {
            const y = c.startY + frame * c.speed;
            const x = c.x + Math.sin(frame * 0.08 + c.id) * 18;
            return (
              <div
                key={c.id}
                style={{
                  position: "absolute",
                  left: x,
                  top: y,
                  width: c.size,
                  height: c.isCircle ? c.size : c.size * 0.55,
                  borderRadius: c.isCircle ? "50%" : 4,
                  backgroundColor:
                    c.id % 2 === 0
                      ? palette.accentColor
                      : hexToRgba(palette.textPrimary, 0.22),
                  transform: `rotate(${c.rot + frame * 3}deg)`,
                  opacity: interpolate(frame, [0, 12], [0, 0.72], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              />
            );
          })}
        </div>
      )}

      {archetype === "minimal-luxury" && (
        <div
          style={{
            position: "absolute",
            inset: 92,
            border: `1px solid ${hexToRgba(palette.accentColor, 0.35)}`,
            transform: `scale(${interpolate(badgeSpring, [0, 1], [1.08, 1])})`,
            opacity: interpolate(badgeSpring, [0, 1], [0, 0.75]) * contentExitOpacity,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Main Hook Content */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "0 86px",
          opacity: contentExitOpacity,
          transform: `translateY(${contentExitY}px)`,
        }}
      >
        {/* Kicker */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            marginBottom: 42,
            opacity: interpolate(badgeSpring, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(badgeSpring, [0, 1], [24, 0])}px) scale(${interpolate(badgeSpring, [0, 1], [0.9, 1])})`,
          }}
        >
          <div
            style={{
              width: 44,
              height: 1.5,
              backgroundColor: palette.accentColor,
              opacity: 0.8,
            }}
          />
          <span
            style={{
              fontFamily: THEME.fonts.sans,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.26em",
              textTransform: "uppercase",
              color: palette.accentColor,
            }}
          >
            {ARCHETYPE_KICKER[archetype]} • {templateCode.toUpperCase()}
          </span>
          <div
            style={{
              width: 44,
              height: 1.5,
              backgroundColor: palette.accentColor,
              opacity: 0.8,
            }}
          />
        </div>

        {/* Editorial Hook Headline */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "baseline",
            columnGap: 20,
            rowGap: 10,
            maxWidth: 900,
            textAlign: "center",
            padding:
              archetype === "playful-polaroid" || archetype === "warm-letter"
                ? "44px 40px"
                : undefined,
            borderRadius: archetype === "playful-polaroid" ? 28 : 14,
            backgroundColor:
              archetype === "playful-polaroid" || archetype === "warm-letter"
                ? hexToRgba(palette.bgSecondary, 0.88)
                : undefined,
            border:
              archetype === "playful-polaroid" || archetype === "warm-letter"
                ? `2px solid ${hexToRgba(palette.accentColor, 0.35)}`
                : undefined,
            boxShadow:
              archetype === "playful-polaroid"
                ? `0 24px 60px ${hexToRgba(palette.accentColor, 0.16)}`
                : undefined,
            transform: `scale(${interpolate(headlineSpring, [0, 1], [0.92, 1])}) rotate(${archetype === "playful-polaroid" ? interpolate(headlineSpring, [0, 1], [-3, -1]) : 0}deg)`,
          }}
        >
          {words.map((word, idx) => {
            const wordSpring = spring({
              frame: frame - (13 + idx * 2.5),
              fps,
              config: { damping: 14, stiffness: 195, mass: 0.75 },
            });
            const isAccentWord =
              idx >= words.length - 2 ||
              /anniversary|ultah|kado|proposal|surat/i.test(word);

            return (
              <span
                key={idx}
                style={{
                  display: "inline-block",
                  fontFamily: headingFont,
                  fontSize: words.length > 8 ? 68 : 80,
                  fontWeight: 700,
                  lineHeight: 1.16,
                  letterSpacing: "-0.015em",
                  color: isAccentWord ? palette.accentColor : palette.textPrimary,
                  fontStyle: isAccentWord ? "italic" : "normal",
                  textShadow: palette.isDark
                    ? isAccentWord
                      ? `0 8px 34px ${hexToRgba(palette.accentColor, 0.35)}`
                      : "0 10px 34px rgba(0, 0, 0, 0.65)"
                    : "none",
                  opacity: interpolate(wordSpring, [0, 0.6, 1], [0, 1, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                  transform: `translateY(${interpolate(wordSpring, [0, 1], [46, 0])}px) scale(${interpolate(wordSpring, [0, 1], [0.88, 1])})`,
                }}
              >
                {word}
              </span>
            );
          })}
        </div>

        {/* Ornamental Accent Divider */}
        <div
          style={{
            marginTop: 52,
            display: "flex",
            alignItems: "center",
            gap: 18,
            opacity: interpolate(ruleSpring, [0, 1], [0, 1]),
          }}
        >
          <div
            style={{
              width: interpolate(ruleSpring, [0, 1], [0, 140]),
              height: 1.5,
              background: `linear-gradient(90deg, transparent, ${palette.accentColor})`,
            }}
          />
          <div
            style={{
              width: 10,
              height: 10,
              backgroundColor: palette.accentColor,
              transform: "rotate(45deg)",
              boxShadow: `0 0 14px ${hexToRgba(palette.accentColor, 0.65)}`,
            }}
          />
          <div
            style={{
              width: interpolate(ruleSpring, [0, 1], [0, 140]),
              height: 1.5,
              background: `linear-gradient(270deg, transparent, ${palette.accentColor})`,
            }}
          />
        </div>

        {/* Subtle teaser prompt */}
        <div
          style={{
            marginTop: 28,
            fontFamily: bodyFont,
            fontSize: 26,
            fontWeight: 500,
            letterSpacing: "0.06em",
            textAlign: "center",
            color: palette.textMuted,
            opacity: interpolate(frame, [34, 48], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(frame, [34, 48], [14, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
          }}
        >
          {ARCHETYPE_TEASER[archetype]}
        </div>
      </AbsoluteFill>

      {/* Archetype 1: Classic Cinema Velvet Curtains */}
      {archetype === "cinema-velvet" && (
        <>
          <VelvetCurtainPanel
            side="left"
            openProgress={curtainOpen}
            palette={palette}
          />
          <VelvetCurtainPanel
            side="right"
            openProgress={curtainOpen}
            palette={palette}
          />
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 86,
              transform: `translateY(${valanceLift}px)`,
              background: `linear-gradient(180deg, ${palette.bgPrimary} 0%, ${palette.bgSecondary} 78%, ${palette.bgPrimary} 100%)`,
              borderBottom: `3px solid ${palette.accentColor}`,
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.65)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                fontFamily: THEME.fonts.serif,
                fontSize: 20,
                letterSpacing: "0.34em",
                color: palette.accentColor,
                opacity: 0.92,
              }}
            >
              TRUELOVE CINEMA
            </span>
          </div>
        </>
      )}

      {/* Archetype 3: Warm Letter Top Flap Reveal */}
      {archetype === "warm-letter" && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 440,
            background: `linear-gradient(180deg, ${palette.bgSecondary} 0%, ${hexToRgba(palette.bgSecondary, 0.92)} 100%)`,
            borderBottom: `3px solid ${hexToRgba(palette.accentColor, 0.45)}`,
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
            transformOrigin: "top center",
            transform: `translateY(${interpolate(curtainOpen, [0, 1], [0, -480])}px) scaleY(${interpolate(curtainOpen, [0, 1], [1, 0.2])})`,
            opacity: interpolate(curtainOpen, [0, 0.85, 1], [0.96, 0.6, 0]),
            pointerEvents: "none",
          }}
        />
      )}
    </AbsoluteFill>
  );
};
