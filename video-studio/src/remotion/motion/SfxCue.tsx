import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import sfxManifest from "./sfx-manifest.json";

export const ORGANIC_SFX_KEYS = [
  "phone-vibrate",
  "notif-chime",
  "tap-click",
  "paper-envelope",
  "camera-shutter",
  "pop-card",
  "whoosh-transition",
  "bass-drop-shimmer",
] as const;

export type SfxName = (typeof ORGANIC_SFX_KEYS)[number];

const DEFAULT_SFX_DURATION_FRAMES: Record<SfxName, number> = {
  "phone-vibrate": 20,
  "notif-chime": 22,
  "tap-click": 6,
  "paper-envelope": 19,
  "camera-shutter": 10,
  "pop-card": 8,
  "whoosh-transition": 16,
  "bass-drop-shimmer": 44,
};

export type SfxCueProps = {
  name: SfxName;
  frame: number;
  durationInFrames?: number;
  volume?: number;
  playbackRate?: number;
};

/** Resolve ekstensi file foley di public/audio/sfx/: prioritas custom `.mp3` jika ada, fallback ke `.wav` bawaan */
function resolveSfxPath(name: SfxName): string {
  const manifest = sfxManifest as Partial<Record<SfxName, "mp3" | "wav">>;
  const ext = manifest[name] === "mp3" ? "mp3" : "wav";
  return `audio/sfx/${name}.${ext}`;
}

/**
 * Helper deterministik untuk memicu efek suara foley organik dari `public/audio/sfx/<name>.(mp3|wav)`
 * tepat pada frame animasi yang diinginkan, dengan dukungan `playbackRate` progresif.
 * Jika `volume <= 0`, tag `<Audio>` tidak dirender agar aman saat render MP4.
 */
export const SfxCue: React.FC<SfxCueProps> = ({
  name,
  frame,
  durationInFrames,
  volume = 0.45,
  playbackRate = 1.0,
}) => {
  if (!Number.isFinite(volume) || volume <= 0) {
    return null;
  }

  const safeFrom = Math.max(0, Math.round(frame));
  const safeRate =
    Number.isFinite(playbackRate) && playbackRate > 0.25 && playbackRate <= 2.5
      ? playbackRate
      : 1.0;
  const baseDur = durationInFrames ?? DEFAULT_SFX_DURATION_FRAMES[name];
  const safeDuration = Math.max(4, Math.ceil(baseDur / Math.min(1, safeRate)));
  const safeVolume = Math.min(1, Math.max(0, volume));

  return (
    <Sequence from={safeFrom} durationInFrames={safeDuration} name={`SFX — ${name}`}>
      <Audio
        src={staticFile(resolveSfxPath(name))}
        volume={safeVolume}
        playbackRate={safeRate}
      />
    </Sequence>
  );
};
