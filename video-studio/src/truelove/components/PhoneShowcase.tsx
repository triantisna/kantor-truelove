import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DemoScreenVideo } from "../../architectures/DemoScreenVideo";
import { THEME } from "../types";

type PhoneShowcaseProps = {
  templateTitle: string;
  templateCode: string;
  coupleNames: string;
  anniversaryLabel: string;
  demoVideoFile: string;
  demoPlaybackRate: number;
  demoLoopDurationInFrames?: number;
  activeShowcaseFrames: number;
  totalDurationInFrames: number;
};

const FilmSprocketColumn: React.FC<{ count: number }> = ({ count }) => (
  <div
    style={{
      width: 28,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "14px 0",
      backgroundColor: "#090406",
      flexShrink: 0,
    }}
  >
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        style={{
          width: 14,
          height: 19,
          borderRadius: 3,
          backgroundColor: "#231218",
          border: "1px solid rgba(212, 175, 55, 0.22)",
        }}
      />
    ))}
  </div>
);

const MemoryArtwork: React.FC<{ variant: 0 | 1 | 2; zoom: number }> = ({
  variant,
  zoom,
}) => {
  if (variant === 0) {
    return (
      <svg
        viewBox="0 0 420 260"
        width="100%"
        height="100%"
        style={{ display: "block", transform: `scale(${zoom})` }}
      >
        <defs>
          <linearGradient id="mem1-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A0E19" />
            <stop offset="48%" stopColor="#7A283B" />
            <stop offset="82%" stopColor="#D48B4B" />
            <stop offset="100%" stopColor="#F3D97E" />
          </linearGradient>
          <radialGradient id="mem1-sun" cx="50%" cy="68%" r="42%">
            <stop offset="0%" stopColor="#FFF2C6" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#D4AF37" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="420" height="260" fill="url(#mem1-sky)" />
        <rect width="420" height="260" fill="url(#mem1-sun)" />
        <circle cx="72" cy="64" r="24" fill="#F3D97E" opacity="0.16" />
        <circle cx="348" cy="52" r="32" fill="#F7F1E5" opacity="0.12" />
        <circle cx="312" cy="112" r="14" fill="#F3D97E" opacity="0.22" />
        <circle cx="112" cy="118" r="10" fill="#F7F1E5" opacity="0.18" />
        <path
          d="M0 260 L0 192 L40 192 L40 162 L78 162 L78 202 L116 202 L116 146 L158 146 L158 184 L268 184 L268 152 L310 152 L310 176 L362 176 L362 140 L420 140 L420 260 Z"
          fill="#16070B"
        />
        <circle cx="200" cy="176" r="11" fill="#120508" />
        <circle cx="222" cy="179" r="10" fill="#120508" />
        <path
          d="M182 260 C184 202, 192 190, 202 190 C210 190, 214 196, 222 192 C233 190, 240 206, 242 260 Z"
          fill="#120508"
        />
        <circle cx="211" cy="158" r="46" fill="#F3D97E" opacity="0.18" />
        <rect x="128" y="162" width="6" height="8" fill="#F3D97E" opacity="0.7" />
        <rect x="140" y="162" width="6" height="8" fill="#F3D97E" opacity="0.45" />
        <rect x="280" y="166" width="6" height="8" fill="#F3D97E" opacity="0.6" />
        <rect x="378" y="158" width="7" height="9" fill="#F3D97E" opacity="0.55" />
      </svg>
    );
  }

  if (variant === 1) {
    return (
      <svg
        viewBox="0 0 420 260"
        width="100%"
        height="100%"
        style={{ display: "block", transform: `scale(${zoom})` }}
      >
        <defs>
          <linearGradient id="mem2-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0E060B" />
            <stop offset="55%" stopColor="#2B0E1A" />
            <stop offset="100%" stopColor="#4B1927" />
          </linearGradient>
          <radialGradient id="mem2-glow" cx="50%" cy="54%" r="50%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.42" />
            <stop offset="65%" stopColor="#7C2638" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0D070A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="420" height="260" fill="url(#mem2-bg)" />
        <rect width="420" height="260" fill="url(#mem2-glow)" />
        <circle cx="332" cy="58" r="24" fill="#F3D97E" opacity="0.88" />
        <circle cx="342" cy="52" r="21" fill="#1F0A13" />
        {[
          [64, 48, 2.2],
          [118, 32, 1.8],
          [194, 44, 2.5],
          [258, 36, 1.6],
          [88, 92, 1.5],
          [372, 98, 2.1],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="#F7F1E5" opacity="0.8" />
        ))}
        <rect
          x="86"
          y="96"
          width="248"
          height="118"
          rx="12"
          fill="#18080D"
          stroke="#D4AF37"
          strokeWidth="2.5"
        />
        <rect
          x="100"
          y="110"
          width="220"
          height="90"
          rx="6"
          fill="#3E1420"
          stroke="rgba(243,217,126,0.4)"
          strokeWidth="1"
        />
        <polygon points="210,114 122,196 298,196" fill="#F3D97E" opacity="0.14" />
        <path
          d="M210 176 C210 176 178 156 178 139 C178 129 186 123 195 123 C202 123 207 127 210 132 C213 127 218 123 225 123 C234 123 242 129 242 139 C242 156 210 176 210 176 Z"
          fill="#D4AF37"
          opacity="0.92"
        />
        {Array.from({ length: 9 }).map((_, idx) => (
          <circle
            key={idx}
            cx={106 + idx * 26}
            cy={103}
            r="2.4"
            fill="#F7F1E5"
            opacity="0.9"
          />
        ))}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 420 260"
      width="100%"
      height="100%"
      style={{ display: "block", transform: `scale(${zoom})` }}
    >
      <defs>
        <linearGradient id="mem3-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#260D16" />
          <stop offset="46%" stopColor="#6D2637" />
          <stop offset="76%" stopColor="#C87E55" />
          <stop offset="100%" stopColor="#1D0A10" />
        </linearGradient>
        <radialGradient id="mem3-halo" cx="50%" cy="56%" r="44%">
          <stop offset="0%" stopColor="#F7F1E5" stopOpacity="0.65" />
          <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="420" height="260" fill="url(#mem3-bg)" />
      <rect width="420" height="260" fill="url(#mem3-halo)" />
      <path
        d="M0 172 Q105 138 210 162 T420 156 L420 260 L0 260 Z"
        fill="#19080E"
        opacity="0.88"
      />
      <line x1="150" y1="196" x2="270" y2="196" stroke="#F3D97E" strokeWidth="2" opacity="0.45" />
      <line x1="176" y1="210" x2="244" y2="210" stroke="#F3D97E" strokeWidth="1.5" opacity="0.32" />
      <line x1="192" y1="224" x2="228" y2="224" stroke="#F3D97E" strokeWidth="1.2" opacity="0.24" />
      <circle
        cx="190"
        cy="118"
        r="34"
        fill="none"
        stroke="#F3D97E"
        strokeWidth="4.5"
        opacity="0.92"
      />
      <circle
        cx="230"
        cy="118"
        r="34"
        fill="none"
        stroke="#D4AF37"
        strokeWidth="4.5"
        opacity="0.92"
      />
      <path
        d="M210 56 L213 68 L225 71 L213 74 L210 86 L207 74 L195 71 L207 68 Z"
        fill="#F7F1E5"
        opacity="0.92"
      />
    </svg>
  );
};

const MEMORY_FRAMES: Array<{
  code: string;
  chapter: string;
  caption: string;
  variant: 0 | 1 | 2;
}> = [
  {
    code: "01A",
    chapter: "BABAK I",
    caption: "Senja Pertama yang Nggak Pernah Lupa",
    variant: 0,
  },
  {
    code: "02A",
    chapter: "BABAK II",
    caption: "Tawa Kecil di Malam Paling Hangat",
    variant: 1,
  },
  {
    code: "03A",
    chapter: "BABAK III",
    caption: "Babak Baru Menuju Selamanya",
    variant: 2,
  },
];

export const PhoneShowcase: React.FC<PhoneShowcaseProps> = ({
  templateTitle,
  templateCode,
  coupleNames,
  anniversaryLabel,
  demoVideoFile,
  demoPlaybackRate,
  demoLoopDurationInFrames,
  activeShowcaseFrames,
  totalDurationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const trimmedVideoFile = demoVideoFile.trim();
  const hasRealVideo = trimmedVideoFile.length > 0;

  // Phone entrance from bottom with crisp spring
  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 115, mass: 0.92 },
  });

  // Smooth transition into Scene 3 (phone shifts up & dims)
  const scene3Shift = spring({
    frame: frame - activeShowcaseFrames,
    fps,
    config: { damping: 20, stiffness: 115, mass: 0.92 },
  });

  // Clean fade out at end of Scene 3
  const exitStart = Math.max(activeShowcaseFrames + 10, totalDurationInFrames - 15);
  const finalExit = interpolate(frame, [exitStart, totalDurationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  // Header badge above phone (visible during Scene 2, fades smoothly into Scene 3)
  const headerSpring = spring({
    frame: frame - 4,
    fps,
    config: { damping: 16, stiffness: 150 },
  });
  const headerFadeOut = interpolate(
    frame,
    [Math.max(10, activeShowcaseFrames - 10), activeShowcaseFrames + 8],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  // Phone position, scale, and dynamic subtle 3D perspective
  const enterY = interpolate(enterSpring, [0, 1], [520, 0]);
  const scene3Y = interpolate(scene3Shift, [0, 1], [0, -355]);
  const gentleFloat = Math.sin(frame * 0.055) * 8 * (1 - scene3Shift);
  const phoneY = enterY + scene3Y + gentleFloat;

  // Very gentle cinematic zoom-in during Scene 2 showcase
  const showcaseZoomIn = interpolate(
    frame,
    [0, activeShowcaseFrames],
    [1.0, 1.045],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.quad),
    }
  );

  const phoneScale =
    interpolate(enterSpring, [0, 1], [0.88, 1]) *
    (1 - scene3Shift + scene3Shift * 0.78) *
    (1 + (showcaseZoomIn - 1) * (1 - scene3Shift));

  const dynamicRotateY =
    interpolate(enterSpring, [0, 1], [-12, -2.6]) * (1 - scene3Shift) +
    Math.sin(frame * 0.03) * 1.1 * (1 - scene3Shift);
  const dynamicRotateX =
    interpolate(enterSpring, [0, 1], [7, 1.4]) * (1 - scene3Shift);
  const dynamicRotateZ =
    interpolate(enterSpring, [0, 1], [-2.5, -0.4]) * (1 - scene3Shift);

  // Very subtle inner video zoom-in using interpolate
  const videoInnerZoom = interpolate(
    frame,
    [0, activeShowcaseFrames],
    [1.0, 1.06],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  // Fallback UI inner scroll adapted to activeShowcaseFrames
  const scrollStart = Math.round(activeShowcaseFrames * 0.24);
  const scrollEnd = Math.max(scrollStart + 30, activeShowcaseFrames - 10);
  const scrollMain = interpolate(frame, [scrollStart, scrollEnd], [0, -830], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const scrollDriftScene3 = interpolate(
    frame,
    [scrollEnd, totalDurationInFrames],
    [0, -90],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const innerScrollY = scrollMain + scrollDriftScene3;

  const ticketSpring = spring({
    frame: frame - 12,
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  // Dim overlay inside screen when Scene 3 highlights take focus
  const dimOverlayOpacity = interpolate(scene3Shift, [0, 1], [0, 0.64]);

  // Fallback music player animation values
  const vinylRotation = frame * 4.5;
  const musicProgress = interpolate(frame, [0, totalDurationInFrames], [14, 90], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Slow glass diagonal sheen sweep
  const glassGlintX = interpolate(frame, [0, activeShowcaseFrames], [-260, 520], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        opacity: finalExit,
        pointerEvents: "none",
      }}
    >
      {/* Elegant Badge & Title above Smartphone */}
      <div
        style={{
          position: "absolute",
          top: 94,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: interpolate(headerSpring, [0, 1], [0, 1]) * headerFadeOut,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [30, 0]) - (1 - headerFadeOut) * 34}px)`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 22px",
            borderRadius: 999,
            border: "1px solid rgba(212, 175, 55, 0.55)",
            backgroundColor: "rgba(26, 10, 14, 0.82)",
            marginBottom: 14,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              backgroundColor: THEME.colors.antiqueGold,
              boxShadow: "0 0 10px rgba(212, 175, 55, 0.8)",
            }}
          />
          <span
            style={{
              fontFamily: THEME.fonts.mono,
              fontSize: 20,
              fontWeight: 600,
              letterSpacing: "0.14em",
              color: THEME.colors.goldLight,
              textTransform: "uppercase",
            }}
          >
            TRUELOVE • {templateCode}
          </span>
        </div>

        <div
          style={{
            fontFamily: THEME.fonts.serif,
            fontSize: 58,
            fontWeight: 700,
            fontStyle: "italic",
            color: THEME.colors.warmCream,
            letterSpacing: "0.01em",
            textShadow: "0 10px 30px rgba(0, 0, 0, 0.7)",
          }}
        >
          “{templateTitle}”
        </div>
      </div>

      {/* Smartphone Mockup Stage (positioned cleanly above 18% bottom subtitle safe zone) */}
      <div
        style={{
          position: "absolute",
          top: 300,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          perspective: 1600,
        }}
      >
        {/* Warm back-halo glow */}
        <div
          style={{
            position: "absolute",
            width: 650,
            height: 1060,
            borderRadius: "50%",
            background:
              "radial-gradient(ellipse at center, rgba(212, 175, 55, 0.2) 0%, rgba(92, 27, 45, 0.28) 45%, transparent 72%)",
            transform: `translateY(${phoneY + 24}px) scale(${phoneScale})`,
            opacity:
              interpolate(enterSpring, [0, 1], [0, 0.9]) *
              (1 - scene3Shift * 0.4),
          }}
        />

        {/* Modern Smartphone Frame with Thin Bezel */}
        <div
          style={{
            width: 576,
            height: 1120,
            borderRadius: 68,
            padding: 13,
            background:
              "linear-gradient(145deg, #3A2A2D 0%, #171012 30%, #0B0608 72%, #3D2E20 100%)",
            boxShadow:
              "0 44px 110px rgba(0, 0, 0, 0.85), 0 12px 34px rgba(212, 175, 55, 0.14), inset 0 0 0 2px rgba(212, 175, 55, 0.34)",
            transform: `translateY(${phoneY}px) scale(${phoneScale}) rotateY(${dynamicRotateY}deg) rotateX(${dynamicRotateX}deg) rotateZ(${dynamicRotateZ}deg)`,
            position: "relative",
          }}
        >
          {/* Side hardware buttons */}
          <div
            style={{
              position: "absolute",
              left: -5,
              top: 205,
              width: 5,
              height: 58,
              borderRadius: "4px 0 0 4px",
              background: "linear-gradient(180deg, #5A4530, #23181A)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: -5,
              top: 282,
              width: 5,
              height: 102,
              borderRadius: "4px 0 0 4px",
              background: "linear-gradient(180deg, #5A4530, #23181A)",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: -5,
              top: 260,
              width: 5,
              height: 122,
              borderRadius: "0 4px 4px 0",
              background: "linear-gradient(180deg, #5A4530, #23181A)",
            }}
          />

          {/* Inner Screen Glass */}
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 56,
              backgroundColor: THEME.colors.velvetBurgundy,
              overflow: "hidden",
              position: "relative",
              boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.08)",
            }}
          >
            {hasRealVideo ? (
              /* REAL SCREEN RECORDING CLIP INSIDE PHONE */
              <AbsoluteFill
                style={{
                  overflow: "hidden",
                  backgroundColor: THEME.colors.deepCharcoal,
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    transform: `scale(${videoInnerZoom})`,
                    transformOrigin: "center center",
                  }}
                >
                  <DemoScreenVideo
                    src={trimmedVideoFile}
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
              </AbsoluteFill>
            ) : (
              /* FALLBACK SIMULATED "THE CINEMA OF US" INTERFACE */
              <>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(180deg, #1E0B10 0%, #12070A 55%, #1A0A0E 100%)",
                  }}
                />

                {/* Scrolling Template Content */}
                <div
                  style={{
                    position: "absolute",
                    top: 90,
                    left: 0,
                    right: 0,
                    padding: "16px 24px 140px",
                    transform: `translateY(${innerScrollY}px)`,
                  }}
                >
                  <div style={{ textAlign: "center", marginBottom: 20 }}>
                    <div
                      style={{
                        fontFamily: THEME.fonts.sans,
                        fontSize: 13,
                        fontWeight: 600,
                        letterSpacing: "0.32em",
                        color: THEME.colors.antiqueGold,
                        textTransform: "uppercase",
                        marginBottom: 6,
                      }}
                    >
                      A PRIVATE PREMIERE BY TRUELOVE
                    </div>
                    <div
                      style={{
                        fontFamily: THEME.fonts.serif,
                        fontSize: 32,
                        fontWeight: 700,
                        fontStyle: "italic",
                        color: THEME.colors.warmCream,
                      }}
                    >
                      {templateTitle}
                    </div>
                  </div>

                  {/* Opening Cinema Ticket Card */}
                  <div
                    style={{
                      position: "relative",
                      borderRadius: 24,
                      background:
                        "linear-gradient(160deg, #2C0E17 0%, #19080D 60%, #240B13 100%)",
                      border: "1.5px solid rgba(212, 175, 55, 0.65)",
                      padding: "26px 24px 22px",
                      boxShadow: "0 20px 50px rgba(0, 0, 0, 0.55)",
                      marginBottom: 34,
                      transform: `scale(${interpolate(ticketSpring, [0, 1], [0.94, 1])})`,
                      opacity: interpolate(ticketSpring, [0, 1], [0, 1]),
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: -13,
                        top: "64%",
                        width: 26,
                        height: 26,
                        borderRadius: "50%",
                        backgroundColor: "#14080B",
                        borderRight: "1.5px solid rgba(212, 175, 55, 0.55)",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        right: -13,
                        top: "64%",
                        width: 26,
                        height: 26,
                        borderRadius: "50%",
                        backgroundColor: "#14080B",
                        borderLeft: "1.5px solid rgba(212, 175, 55, 0.55)",
                      }}
                    />

                    <div
                      style={{
                        border: "1px solid rgba(212, 175, 55, 0.25)",
                        borderRadius: 16,
                        padding: "18px 16px 16px",
                        textAlign: "center",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontFamily: THEME.fonts.mono,
                          fontSize: 12,
                          letterSpacing: "0.18em",
                          color: THEME.colors.antiqueGold,
                          marginBottom: 14,
                        }}
                      >
                        <span>ADMIT TWO</span>
                        <span>★ VIP SEAT ★</span>
                        <span>NO. 0004</span>
                      </div>

                      <div
                        style={{
                          fontFamily: THEME.fonts.serif,
                          fontSize: 44,
                          fontWeight: 700,
                          color: THEME.colors.warmCream,
                          lineHeight: 1.15,
                          marginBottom: 14,
                          textShadow: "0 4px 18px rgba(212, 175, 55, 0.22)",
                        }}
                      >
                        {coupleNames}
                      </div>

                      <div
                        style={{
                          display: "inline-block",
                          padding: "8px 20px",
                          borderRadius: 999,
                          background: `linear-gradient(90deg, ${THEME.colors.goldDark}, ${THEME.colors.antiqueGold}, ${THEME.colors.goldLight})`,
                          color: THEME.colors.velvetBurgundy,
                          fontFamily: THEME.fonts.sans,
                          fontSize: 17,
                          fontWeight: 800,
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                          marginBottom: 18,
                        }}
                      >
                        {anniversaryLabel}
                      </div>

                      <div
                        style={{
                          borderTop: "1.5px dashed rgba(212, 175, 55, 0.45)",
                          margin: "8px 0 14px",
                        }}
                      />

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "0 4px",
                        }}
                      >
                        <div style={{ textAlign: "left" }}>
                          <div
                            style={{
                              fontFamily: THEME.fonts.mono,
                              fontSize: 11,
                              color: "rgba(247,241,229,0.52)",
                              letterSpacing: "0.12em",
                            }}
                          >
                            NOW SCREENING
                          </div>
                          <div
                            style={{
                              fontFamily: THEME.fonts.serif,
                              fontSize: 16,
                              fontStyle: "italic",
                              color: THEME.colors.goldLight,
                            }}
                          >
                            {templateTitle}
                          </div>
                        </div>

                        <svg width="88" height="30" viewBox="0 0 92 32">
                          {[2, 7, 11, 17, 21, 28, 33, 39, 44, 51, 56, 61, 68, 74, 80, 86].map(
                            (x, i) => (
                              <rect
                                key={i}
                                x={x}
                                y={2}
                                width={i % 3 === 0 ? 3 : 1.5}
                                height={28}
                                fill={THEME.colors.antiqueGold}
                                opacity={0.78}
                              />
                            )
                          )}
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Scroll Indicator Cue */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 12,
                      marginBottom: 24,
                      opacity: 0.85,
                    }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 1,
                        backgroundColor: "rgba(212, 175, 55, 0.45)",
                      }}
                    />
                    <span
                      style={{
                        fontFamily: THEME.fonts.mono,
                        fontSize: 12,
                        letterSpacing: "0.24em",
                        color: THEME.colors.antiqueGold,
                      }}
                    >
                      REEL 01 • OUR MEMORIES
                    </span>
                    <div
                      style={{
                        width: 44,
                        height: 1,
                        backgroundColor: "rgba(212, 175, 55, 0.45)",
                      }}
                    />
                  </div>

                  {/* 35mm Cinema Filmstrip */}
                  <div
                    style={{
                      display: "flex",
                      borderRadius: 14,
                      overflow: "hidden",
                      border: "1.5px solid rgba(212, 175, 55, 0.35)",
                      backgroundColor: "#090406",
                      boxShadow: "0 24px 60px rgba(0, 0, 0, 0.7)",
                    }}
                  >
                    <FilmSprocketColumn count={26} />

                    <div
                      style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        gap: 16,
                        padding: "14px 10px",
                        backgroundColor: "#11070A",
                      }}
                    >
                      {MEMORY_FRAMES.map((item, idx) => {
                        const startZoomFrame =
                          scrollStart + idx * Math.round(activeShowcaseFrames * 0.2);
                        const frameZoom = interpolate(
                          frame,
                          [startZoomFrame, startZoomFrame + 95],
                          [1.0, 1.09],
                          {
                            extrapolateLeft: "clamp",
                            extrapolateRight: "clamp",
                          }
                        );

                        return (
                          <div
                            key={item.code}
                            style={{
                              borderRadius: 10,
                              overflow: "hidden",
                              border: "1px solid rgba(212, 175, 55, 0.38)",
                              backgroundColor: "#1A0A0E",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                padding: "6px 12px",
                                backgroundColor: "#0D0608",
                                borderBottom: "1px solid rgba(212, 175, 55, 0.2)",
                                fontFamily: THEME.fonts.mono,
                                fontSize: 11,
                                letterSpacing: "0.14em",
                                color: THEME.colors.antiqueGold,
                              }}
                            >
                              <span>{item.chapter}</span>
                              <span>KODAK 35MM • {item.code}</span>
                            </div>

                            <div
                              style={{
                                width: "100%",
                                height: 235,
                                overflow: "hidden",
                                position: "relative",
                              }}
                            >
                              <MemoryArtwork variant={item.variant} zoom={frameZoom} />
                              <div
                                style={{
                                  position: "absolute",
                                  inset: 0,
                                  boxShadow: "inset 0 0 36px rgba(13, 7, 10, 0.65)",
                                }}
                              />
                            </div>

                            <div
                              style={{
                                padding: "11px 12px",
                                backgroundColor: "#17090D",
                                fontFamily: THEME.fonts.serif,
                                fontSize: 17,
                                fontStyle: "italic",
                                color: THEME.colors.warmCream,
                                textAlign: "center",
                              }}
                            >
                              “{item.caption}”
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <FilmSprocketColumn count={26} />
                  </div>
                </div>

                {/* Mini Music Player Indicator at bottom corner (fallback mode) */}
                <div
                  style={{
                    position: "absolute",
                    bottom: 24,
                    left: 20,
                    right: 20,
                    borderRadius: 22,
                    padding: "13px 16px",
                    backgroundColor: "rgba(17, 7, 11, 0.92)",
                    border: "1px solid rgba(212, 175, 55, 0.45)",
                    boxShadow: "0 14px 36px rgba(0, 0, 0, 0.72)",
                    zIndex: 6,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        background:
                          "conic-gradient(from 0deg, #1E1316, #3C242B, #160C0E, #4A331C, #1E1316)",
                        border: `1.5px solid ${THEME.colors.antiqueGold}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transform: `rotate(${vinylRotation}deg)`,
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: "50%",
                          backgroundColor: THEME.colors.antiqueGold,
                          border: "3px solid #1A0A0E",
                        }}
                      />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontFamily: THEME.fonts.sans,
                          fontSize: 16,
                          fontWeight: 700,
                          color: THEME.colors.warmCream,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        Our Song • Soundtrack
                      </div>
                      <div
                        style={{
                          fontFamily: THEME.fonts.sans,
                          fontSize: 13,
                          color: THEME.colors.goldLight,
                          opacity: 0.85,
                        }}
                      >
                        Now Playing for {coupleNames}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-end",
                        gap: 4,
                        height: 24,
                        paddingRight: 4,
                      }}
                    >
                      {[0, 1, 2, 3, 4].map((bar) => {
                        const barHeight =
                          7 + Math.abs(Math.sin(frame * 0.24 + bar * 1.15)) * 16;
                        return (
                          <div
                            key={bar}
                            style={{
                              width: 4,
                              height: barHeight,
                              borderRadius: 2,
                              backgroundColor: THEME.colors.antiqueGold,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 9,
                      height: 3,
                      borderRadius: 2,
                      backgroundColor: "rgba(247, 241, 229, 0.16)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${musicProgress}%`,
                        height: "100%",
                        background: `linear-gradient(90deg, ${THEME.colors.antiqueGold}, ${THEME.colors.goldLight})`,
                      }}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Dynamic Island / Top Notch Overlay (always visible on smartphone screen) */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 82,
                background: hasRealVideo
                  ? "linear-gradient(180deg, rgba(10, 5, 7, 0.45) 0%, transparent 100%)"
                  : "linear-gradient(180deg, rgba(13, 7, 10, 0.96) 0%, rgba(13, 7, 10, 0.72) 70%, transparent 100%)",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "center",
                paddingTop: 18,
                zIndex: 6,
                pointerEvents: "none",
              }}
            >
              {/* Dynamic Island Pill */}
              <div
                style={{
                  width: 146,
                  height: 34,
                  borderRadius: 999,
                  backgroundColor: "#050203",
                  border: "1px solid rgba(255, 255, 255, 0.09)",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.55)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  paddingRight: 13,
                }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background:
                      "radial-gradient(circle, #2D4059 20%, #090D16 80%)",
                  }}
                />
              </div>
            </div>

            {/* Subtle Glass Sheen Sweep */}
            <div
              style={{
                position: "absolute",
                top: -120,
                left: glassGlintX,
                width: 170,
                height: 1450,
                background:
                  "linear-gradient(90deg, transparent, rgba(247, 241, 229, 0.05), transparent)",
                transform: "rotate(18deg)",
                pointerEvents: "none",
                zIndex: 7,
              }}
            />

            {/* Scene 3 Dimming Velvet Overlay inside screen */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: THEME.colors.deepCharcoal,
                opacity: dimOverlayOpacity,
                zIndex: 8,
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
