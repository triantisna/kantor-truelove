import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { hexToRgba } from "../../truelove/types";
import { TRUELOVE_LUXURY_TOKENS } from "./tokens";

export type WhatsAppNotifCardProps = {
  senderName: string;
  messagePreview: string;
  linkPreview?: string;
  linkTitle?: string;
  timeLabel?: string;
  dateLabel?: string;
  showLockScreenClock?: boolean;
  startFrame?: number;
  appLabel?: string;
  accentColor?: string;
  style?: React.CSSProperties;
};

/**
 * 4a. WhatsAppNotifCard
 * Kartu notifikasi lock-screen (jam 23:59, ikon pesan SVG, preview link truelove.id/w/...)
 * dengan estetika glassmorphism Deep Midnight Velvet & Champagne Gold.
 */
export const WhatsAppNotifCard: React.FC<WhatsAppNotifCardProps> = ({
  senderName,
  messagePreview,
  linkPreview = "truelove.id/w/untuk-kamu",
  linkTitle = "Sebuah Kejutan Kecil Untukmu",
  timeLabel = "23:59",
  dateLabel = "Sabtu, 14 Februari",
  showLockScreenClock = true,
  startFrame = 0,
  appLabel = "WhatsApp",
  accentColor = TRUELOVE_LUXURY_TOKENS.colors.champagneGold,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - startFrame);
  const { colors, fonts } = TRUELOVE_LUXURY_TOKENS;

  const clockSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 20, stiffness: 130 },
  });
  const cardSpring = spring({
    frame: Math.max(0, localFrame - 8),
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.78 },
  });
  const linkSpring = spring({
    frame: Math.max(0, localFrame - 16),
    fps,
    config: { damping: 16, stiffness: 175 },
  });

  const floatY = Math.sin(localFrame * 0.05) * 4;

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 880,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 34,
        ...style,
      }}
    >
      {/* Jam Lock-Screen 23:59 */}
      {showLockScreenClock && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: interpolate(clockSpring, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(clockSpring, [0, 1], [-22, 0]).toFixed(1)}px)`,
          }}
        >
          <div
            style={{
              fontFamily: fonts.cleanSans,
              fontSize: 26,
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: colors.rosePearlMuted,
              textTransform: "uppercase",
              marginBottom: 4,
            }}
          >
            {dateLabel}
          </div>
          <div
            style={{
              fontFamily: fonts.cleanSans,
              fontSize: 136,
              fontWeight: 700,
              lineHeight: 0.96,
              letterSpacing: "-0.04em",
              color: colors.softRosePearl,
              textShadow: `0 12px 40px rgba(0, 0, 0, 0.55), 0 0 32px ${hexToRgba(accentColor, 0.22)}`,
            }}
          >
            {timeLabel}
          </div>
        </div>
      )}

      {/* Kartu Notifikasi Glassmorphism */}
      <div
        style={{
          width: "100%",
          borderRadius: 34,
          padding: "26px 30px",
          background: `linear-gradient(145deg, rgba(26, 20, 36, 0.9) 0%, rgba(13, 10, 18, 0.92) 100%)`,
          border: `1.5px solid ${hexToRgba(accentColor, 0.42)}`,
          boxShadow: `0 26px 64px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(247, 234, 235, 0.14)`,
          opacity: interpolate(cardSpring, [0, 0.45, 1], [0, 1, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${(interpolate(cardSpring, [0, 1], [56, 0]) + floatY).toFixed(2)}px) scale(${interpolate(cardSpring, [0, 1], [0.92, 1]).toFixed(4)})`,
        }}
      >
        {/* Baris Header Notifikasi */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 18,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* Ikon Pesan WhatsApp Vektor */}
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 14,
                background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 6px 18px rgba(37, 211, 102, 0.34)",
              }}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2.5C6.75 2.5 2.5 6.62 2.5 11.7C2.5 13.48 3.03 15.14 3.94 16.54L2.8 21.2L7.63 19.95C8.96 20.69 10.44 21.1 12 21.1C17.25 21.1 21.5 16.98 21.5 11.9C21.5 6.82 17.25 2.5 12 2.5Z"
                  fill="#FFFFFF"
                />
              </svg>
            </div>
            <div>
              <div
                style={{
                  fontFamily: fonts.cleanSans,
                  fontSize: 21,
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                  color: colors.rosePearlMuted,
                  textTransform: "uppercase",
                }}
              >
                {appLabel}
              </div>
              <div
                style={{
                  fontFamily: fonts.cleanSans,
                  fontSize: 30,
                  fontWeight: 800,
                  color: colors.softRosePearl,
                  lineHeight: 1.15,
                }}
              >
                {senderName}
              </div>
            </div>
          </div>

          <span
            style={{
              fontFamily: fonts.cleanSans,
              fontSize: 22,
              fontWeight: 600,
              color: accentColor,
            }}
          >
            sekarang
          </span>
        </div>

        {/* Teks Pesan Pembuka */}
        <div
          style={{
            fontFamily: fonts.cleanSans,
            fontSize: 29,
            fontWeight: 500,
            lineHeight: 1.35,
            color: colors.softRosePearl,
            marginBottom: 20,
          }}
        >
          {messagePreview}
        </div>

        {/* Kartu Preview Link truelove.id/w/... */}
        <div
          style={{
            borderRadius: 22,
            padding: "18px 22px",
            background: `linear-gradient(135deg, ${hexToRgba(accentColor, 0.16)} 0%, rgba(255, 255, 255, 0.05) 100%)`,
            border: `1.5px solid ${hexToRgba(accentColor, 0.5)}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 18,
            opacity: interpolate(linkSpring, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(linkSpring, [0, 1], [16, 0]).toFixed(1)}px)`,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontFamily: fonts.cleanSans,
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: accentColor,
                textTransform: "uppercase",
              }}
            >
              {linkPreview}
            </div>
            <div
              style={{
                marginTop: 4,
                fontFamily: fonts.editorialSerif,
                fontSize: 30,
                fontWeight: 700,
                fontStyle: "italic",
                color: colors.softRosePearl,
                lineHeight: 1.18,
              }}
            >
              {linkTitle}
            </div>
          </div>
          <div
            style={{
              padding: "12px 22px",
              borderRadius: 999,
              backgroundColor: accentColor,
              color: colors.deepMidnightVelvet,
              fontFamily: fonts.cleanSans,
              fontSize: 21,
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            Buka →
          </div>
        </div>
      </div>
    </div>
  );
};

export type FloatingChatBubbleProps = {
  senderName?: string;
  message: string;
  side?: "left" | "right";
  timeLabel?: string;
  reactionEmoji?: string;
  startFrame?: number;
  accentColor?: string;
  showReadTicks?: boolean;
  style?: React.CSSProperties;
};

/**
 * 4b. FloatingChatBubble
 * Gelembung chat balasan pasangan dengan animasi pop-in pegas (spring),
 * avatar inisial Champagne Gold, centang baca SVG, dan badge reaksi opsional.
 */
export const FloatingChatBubble: React.FC<FloatingChatBubbleProps> = ({
  senderName = "Nadia",
  message,
  side = "left",
  timeLabel = "00:01",
  reactionEmoji,
  startFrame = 0,
  accentColor = TRUELOVE_LUXURY_TOKENS.colors.champagneGold,
  showReadTicks = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - startFrame;
  if (localFrame < 0) return null;

  const { colors, fonts } = TRUELOVE_LUXURY_TOKENS;

  const popSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 13, stiffness: 210, mass: 0.7 },
  });
  const reactSpring = spring({
    frame: Math.max(0, localFrame - 9),
    fps,
    config: { damping: 10, stiffness: 250 },
  });

  const isRight = side === "right";
  const slideX = interpolate(popSpring, [0, 1], [isRight ? 120 : -120, 0]);
  const scale = interpolate(popSpring, [0, 1], [0.82, 1]);
  const opacity = interpolate(popSpring, [0, 0.35, 1], [0, 1, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const gentleFloat = Math.sin(localFrame * 0.065) * 3.5;

  return (
    <div
      style={{
        position: "relative",
        display: "inline-flex",
        flexDirection: isRight ? "row-reverse" : "row",
        alignItems: "flex-end",
        gap: 14,
        maxWidth: 780,
        opacity,
        transform: `translate(${slideX.toFixed(1)}px, ${gentleFloat.toFixed(1)}px) scale(${scale.toFixed(4)})`,
        transformOrigin: isRight ? "right bottom" : "left bottom",
        ...style,
      }}
    >
      {/* Avatar Inisial */}
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: "50%",
          background: isRight
            ? `linear-gradient(135deg, ${accentColor}, ${colors.antiqueGold})`
            : `linear-gradient(135deg, #2D223B, #161020)`,
          border: `2px solid ${hexToRgba(accentColor, 0.65)}`,
          color: isRight ? colors.deepMidnightVelvet : colors.softRosePearl,
          fontFamily: fonts.editorialSerif,
          fontSize: 24,
          fontWeight: 700,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxShadow: "0 10px 24px rgba(0, 0, 0, 0.42)",
        }}
      >
        {senderName.slice(0, 1).toUpperCase()}
      </div>

      {/* Gelembung Pesan */}
      <div
        style={{
          position: "relative",
          padding: "20px 26px 16px",
          borderRadius: isRight
            ? "28px 28px 8px 28px"
            : "28px 28px 28px 8px",
          background: isRight
            ? `linear-gradient(135deg, ${accentColor} 0%, ${colors.antiqueGold} 100%)`
            : "linear-gradient(145deg, rgba(28, 22, 39, 0.94) 0%, rgba(14, 11, 20, 0.94) 100%)",
          border: isRight
            ? "1.5px solid rgba(255, 255, 255, 0.32)"
            : `1.5px solid ${hexToRgba(accentColor, 0.44)}`,
          boxShadow: isRight
            ? `0 18px 42px ${hexToRgba(accentColor, 0.3)}`
            : "0 18px 44px rgba(0, 0, 0, 0.5)",
        }}
      >
        <div
          style={{
            fontFamily: fonts.cleanSans,
            fontSize: 30,
            fontWeight: isRight ? 700 : 600,
            lineHeight: 1.3,
            color: isRight ? colors.deepMidnightVelvet : colors.softRosePearl,
          }}
        >
          {message}
        </div>
        <div
          style={{
            marginTop: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 8,
            fontFamily: fonts.cleanSans,
            fontSize: 18,
            fontWeight: 600,
            color: isRight
              ? "rgba(9, 7, 12, 0.68)"
              : colors.rosePearlMuted,
          }}
        >
          <span>{timeLabel}</span>
          {showReadTicks && (
            <svg width="20" height="14" viewBox="0 0 22 14" fill="none">
              <path
                d="M1.5 7.5L5.5 11.5L13 3"
                stroke={isRight ? colors.deepMidnightVelvet : accentColor}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M7.5 7.5L11.5 11.5L19 3"
                stroke={isRight ? colors.deepMidnightVelvet : accentColor}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>

        {/* Badge Reaksi Emoji Pop-In */}
        {reactionEmoji && (
          <div
            style={{
              position: "absolute",
              top: -18,
              right: isRight ? undefined : -14,
              left: isRight ? -14 : undefined,
              width: 44,
              height: 44,
              borderRadius: "50%",
              backgroundColor: colors.softRosePearl,
              border: `2px solid ${accentColor}`,
              boxShadow: "0 8px 20px rgba(0, 0, 0, 0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              transform: `scale(${interpolate(reactSpring, [0, 1], [0.15, 1]).toFixed(4)})`,
              opacity: interpolate(reactSpring, [0, 0.4, 1], [0, 1, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {reactionEmoji}
          </div>
        )}
      </div>
    </div>
  );
};
