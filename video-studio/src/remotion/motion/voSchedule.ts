import type { VoSegmentTiming } from "./EditorialCaptionBar";

export type VoScheduleInputSegment = {
  idealFromFrame: number;
  timing?: VoSegmentTiming | null;
  fallbackDurationFrames: number;
  hasAudio?: boolean;
};

export type VoScheduledSegment = {
  fromFrame: number;
  durationFrames: number;
  endFrame: number;
};

export type SequentialVoScheduleResult = {
  segments: VoScheduledSegment[];
  totalEndFrame: number;
};

export type VisualActBounds = {
  act1Start: number;
  act1End: number;
  act1Duration: number;
  act2Start: number;
  act2End: number;
  act2Duration: number;
  act3Start: number;
  act3End: number;
  act3Duration: number;
  act4Start: number;
  act4End: number;
  act4Duration: number;
};

/**
 * Turunkan batas visual Babak 1–4 langsung dari hasil `computeSequentialVoSchedule`
 * sehingga pergantian scene, animasi lokal, dan SFX selalu mengikuti jadwal aktual audio AI.
 */
export function deriveVisualActBounds(
  schedule: SequentialVoScheduleResult,
  totalDurationFrames: number
): VisualActBounds {
  const segs = schedule.segments;
  const s1 = segs[1]?.fromFrame ?? 165;
  const s2 = segs[2]?.fromFrame ?? 435;
  const s3 = segs[3]?.fromFrame ?? 654;

  const act1Start = 0;
  const act1End = Math.max(45, s1);
  const act2Start = act1End;
  const act2End = Math.max(act2Start + 60, s2);
  const act3Start = act2End;
  const act3End = Math.max(act3Start + 60, s3);
  const act4Start = act3End;
  const act4End = Math.max(act4Start + 90, Math.round(totalDurationFrames));

  return {
    act1Start,
    act1End,
    act1Duration: act1End - act1Start,
    act2Start,
    act2End,
    act2Duration: act2End - act2Start,
    act3Start,
    act3End,
    act3Duration: act3End - act3Start,
    act4Start,
    act4End,
    act4Duration: act4End - act4Start,
  };
}

/**
 * Penjadwalan berurutan anti-tabrakan untuk klip Voiceover AI.
 *
 * Setiap segmen dimulai pada `Math.max(idealFromFrame, prevEndFrame + gapFrames)` dengan
 * `durationFrames` aktual dari `timing.durationMs` (`Math.ceil((durationMs / 1000) * fps)`),
 * sehingga mustahil dua klip suara berbunyi bersamaan meskipun `rate` diperlambat atau naskah diperpanjang.
 */
export function computeSequentialVoSchedule(
  segments: readonly VoScheduleInputSegment[],
  fps: number,
  gapFrames = 15
): SequentialVoScheduleResult {
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const safeGap = Math.max(0, Math.round(gapFrames));

  const scheduled: VoScheduledSegment[] = [];
  let prevEndFrame = -safeGap;
  let totalEndFrame = 0;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const idealFrom = Math.max(0, Math.round(seg.idealFromFrame));
    const timingMs = seg.timing?.durationMs;
    const durationFrames =
      typeof timingMs === "number" && Number.isFinite(timingMs) && timingMs > 0
        ? Math.max(12, Math.ceil((timingMs / 1000) * safeFps))
        : Math.max(12, Math.round(seg.fallbackDurationFrames));

    const fromFrame = i === 0 ? idealFrom : Math.max(idealFrom, prevEndFrame + safeGap);
    const endFrame = fromFrame + durationFrames;

    scheduled.push({ fromFrame, durationFrames, endFrame });

    if (seg.hasAudio !== false) {
      prevEndFrame = endFrame;
      if (endFrame > totalEndFrame) {
        totalEndFrame = endFrame;
      }
    }
  }

  return {
    segments: scheduled,
    totalEndFrame,
  };
}
