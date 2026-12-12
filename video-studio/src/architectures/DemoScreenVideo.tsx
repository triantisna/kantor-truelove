import React from "react";
import {
  Loop,
  OffthreadVideo,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import type { DemoSpeedModeId } from "../truelove/types";

export const FALLBACK_DEMO_CLIP_SEC = 16;

/**
 * Menghitung playbackRate aman (1.0x pada natural-1x, maks 1.3x pada smart-fit,
 * DILARANG < 1.0x) dan panjang loop eksak (dalam frame) untuk <Loop>.
 */
export function computeSafeDemoPlayback(
  demoSpeedMode: DemoSpeedModeId,
  demoClipDurationSec: number | undefined,
  targetDemoSec: number,
  fps: number
): { playbackRate: number; loopDurationInFrames: number } {
  const rawClipSec =
    typeof demoClipDurationSec === "number" &&
    Number.isFinite(demoClipDurationSec) &&
    demoClipDurationSec > 0.5
      ? demoClipDurationSec
      : FALLBACK_DEMO_CLIP_SEC;

  const safeTargetSec = Math.max(1.5, targetDemoSec);

  const playbackRate =
    demoSpeedMode === "smart-fit"
      ? Number(
          Math.min(1.3, Math.max(1.0, rawClipSec / safeTargetSec)).toFixed(3)
        )
      : 1;

  const effectiveLoopSec = rawClipSec / playbackRate;
  const loopDurationInFrames = Math.max(
    30,
    Math.floor(effectiveLoopSec * fps)
  );

  return { playbackRate, loopDurationInFrames };
}

export type DemoScreenVideoProps = {
  src: string;
  /** Frame mulai lokal (di dalam konteks Sequence saat ini) sehingga video selalu mulai dari 0:00 tepat di startFrame */
  startFrame?: number;
  /** Frame premount sebelum startFrame agar decoder video siap tanpa blank frame */
  premountFor?: number;
  playbackRate?: number;
  clipDurationInFrames?: number;
  style?: React.CSSProperties;
};

/**
 * Komponen pembungkus standar pemutaran rekaman layar HP untuk seluruh 6 arsitektur:
 * - Membungkus <OffthreadVideo> di dalam <Sequence from={startFrame} premountFor={30}> + <Loop>
 * - Mengunci playbackRate ketat di rentang [1.0, 1.3] (tidak pernah slow-motion)
 * - Video selalu mulai dari detik 0:00 tepat di startFrame tanpa layar putih/blank frame
 */
export const DemoScreenVideo: React.FC<DemoScreenVideoProps> = ({
  src,
  startFrame = 0,
  premountFor = 30,
  playbackRate = 1,
  clipDurationInFrames,
  style,
}) => {
  const { fps } = useVideoConfig();
  const safeStartFrame = Math.max(0, Math.round(startFrame));
  const safePremount = Math.max(0, Math.round(premountFor));
  const safeRate = Math.max(
    1,
    Math.min(1.3, Number.isFinite(playbackRate) ? playbackRate : 1)
  );
  const safeLoopFrames = Math.max(
    30,
    typeof clipDurationInFrames === "number" &&
      Number.isFinite(clipDurationInFrames) &&
      clipDurationInFrames > 0
      ? Math.floor(clipDurationInFrames)
      : Math.round(FALLBACK_DEMO_CLIP_SEC * fps)
  );

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
      }}
    >
      <Sequence from={safeStartFrame} premountFor={safePremount}>
        <Loop durationInFrames={safeLoopFrames}>
          <OffthreadVideo
            src={staticFile(src)}
            playbackRate={safeRate}
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              ...style,
            }}
          />
        </Loop>
      </Sequence>
    </div>
  );
};
