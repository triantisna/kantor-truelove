import React from "react";
import {
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useVideoConfig,
} from "remotion";

type CinemaAudioTracksProps = {
  bgmFile: string;
  bgmVolume: number;
  voFile: string;
  voVolume: number;
  voStartSec: number;
  voDurationSec: number;
};

export const CinemaAudioTracks: React.FC<CinemaAudioTracksProps> = ({
  bgmFile,
  bgmVolume,
  voFile,
  voVolume,
  voStartSec,
  voDurationSec,
}) => {
  const { fps, durationInFrames } = useVideoConfig();

  const trimmedBgm = bgmFile.trim();
  const trimmedVo = voFile.trim();
  const hasBgm = trimmedBgm.length > 0;
  const hasVo = trimmedVo.length > 0;

  const voStartFrame = Math.max(0, Math.round(voStartSec * fps));
  const voEndFrame = Math.max(
    voStartFrame + 1,
    Math.round((voStartSec + Math.max(0, voDurationSec)) * fps)
  );

  const fadeInFrames = Math.max(1, Math.round(0.8 * fps));
  const fadeOutFrames = Math.max(1, Math.round(1.2 * fps));
  const fadeOutStart = Math.max(
    fadeInFrames + 1,
    durationInFrames - fadeOutFrames
  );
  const duckRampFrames = Math.max(1, Math.round(0.45 * fps));
  const duckLevelRatio = 0.28; // ~28% of bgmVolume (~0.10 when bgmVolume is 0.35)

  const computeBgmVolume = (f: number): number => {
    const safeBaseVolume = Math.max(0, Math.min(1, bgmVolume));
    if (safeBaseVolume === 0) {
      return 0;
    }

    // Smooth 0.8s fade-in at start
    const fadeIn = interpolate(f, [0, fadeInFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    // Smooth 1.2s fade-out before end
    const fadeOut = interpolate(f, [fadeOutStart, durationInFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    // Auto-ducking during voiceover window, smoothly lifting back up for CTA
    let duckMultiplier = 1;
    if (hasVo && voDurationSec > 0) {
      const duckDownStart = Math.max(0, voStartFrame - duckRampFrames);
      const duckDownEnd = Math.max(duckDownStart + 1, voStartFrame + 4);
      const duckUpStart = Math.max(duckDownEnd + 1, voEndFrame - 4);
      const duckUpEnd = duckUpStart + duckRampFrames;

      if (f < duckDownStart) {
        duckMultiplier = 1;
      } else if (f <= duckDownEnd) {
        duckMultiplier = interpolate(
          f,
          [duckDownStart, duckDownEnd],
          [1, duckLevelRatio],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        );
      } else if (f <= duckUpStart) {
        duckMultiplier = duckLevelRatio;
      } else if (f <= duckUpEnd) {
        duckMultiplier = interpolate(
          f,
          [duckUpStart, duckUpEnd],
          [duckLevelRatio, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        );
      } else {
        duckMultiplier = 1;
      }
    }

    return safeBaseVolume * fadeIn * fadeOut * duckMultiplier;
  };

  return (
    <>
      {hasBgm && (
        <Audio
          src={staticFile(trimmedBgm)}
          loop
          volume={computeBgmVolume}
        />
      )}

      {hasVo && (
        <Sequence from={voStartFrame} name="Audio — Voiceover">
          <Audio
            src={staticFile(trimmedVo)}
            volume={Math.max(0, Math.min(1, voVolume))}
          />
        </Sequence>
      )}
    </>
  );
};
