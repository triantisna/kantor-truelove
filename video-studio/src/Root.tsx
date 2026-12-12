import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import rawBrandMotionData from "./brand-motion-data.json";
import rawPricingMotionData from "./brand-motion-pricing-data.json";
import rawTransformMotionData from "./brand-motion-transform-data.json";
import { MyComposition } from "./Composition";
import {
  computeMidnightVowVoSchedule,
  DEFAULT_MIDNIGHT_VOW_PROPS,
  MidnightVowPov,
  MidnightVowPovProps,
} from "./remotion/compositions/brand-motion/MidnightVowPov";
import {
  computePricingVoSchedule,
  DEFAULT_PRICING_FLOW_PROPS,
  PricingAndOrderFlow,
  PricingAndOrderFlowProps,
} from "./remotion/compositions/brand-motion/PricingAndOrderFlow";
import {
  computeRawToLuxuryVoSchedule,
  DEFAULT_RAW_TO_LUXURY_PROPS,
  RawToLuxuryMorph,
  RawToLuxuryMorphProps,
} from "./remotion/compositions/brand-motion/RawToLuxuryMorph";
import rawTimelineData from "./timeline-data.json";
import { TrueloveShowcase } from "./truelove/TrueloveShowcase";
import {
  normalizeDemoSpeedMode,
  normalizeVideoStyle,
  TrueloveShowcaseProps,
} from "./truelove/types";

const FALLBACK_DEFAULT_PROPS: TrueloveShowcaseProps = {
  durationInSeconds: 23.2,
  ctaTailSec: 1.2,
  hookText: "Bosen kasih kado anniversary yang gitu-gitu aja?",
  templateTitle: "The Cinema of Us",
  templateCode: "anniversary-04",
  coupleNames: "Dimas & Nadia",
  anniversaryLabel: "2 Tahun Bersama",
  highlights: [
    "Link Privat Khusus Berdua",
    "Bisa Putar Lagu Favorit",
    "Mulai Rp15.000",
  ],
  ctaTitle: "Hadiah Digital yang Nggak Pernah Basi",
  ctaButton: "Cek 47+ Tema di Bio",
  demoVideoFile: "assets/demo-anniversary-04.mp4",
  demoPlaybackRate: 1,
  demoClipDurationSec: 16,
  demoSpeedMode: "natural-1x",
  bgmFile: "assets/bgm.mp3",
  bgmVolume: 0.35,
  voFile: "assets/vo.mp3",
  voVolume: 1,
  voStartSec: 0,
  voDurationSec: 22,
  segments: {
    hook: { startSec: 0, endSec: 3.6 },
    demo: { startSec: 3.6, endSec: 14.2 },
    highlights: { startSec: 14.2, endSec: 19.4 },
    cta: { startSec: 19.4, endSec: 23.2 },
  },
  words: [],
  subtitles: [],
  videoStyle: "fullbleed-instant",
  visualTheme: "auto",
  fontPreset: "montserrat",
  subtitleStyle: "capcut-pop",
  subtitlePosition: "bottom-safe",
  particleEffect: "auto",
};

const timelineInput = (rawTimelineData ?? {}) as Partial<TrueloveShowcaseProps>;

const mergedDefaultProps: TrueloveShowcaseProps = {
  ...FALLBACK_DEFAULT_PROPS,
  ...timelineInput,
  highlights:
    Array.isArray(timelineInput.highlights) && timelineInput.highlights.length > 0
      ? timelineInput.highlights
      : FALLBACK_DEFAULT_PROPS.highlights,
  words: Array.isArray(timelineInput.words)
    ? timelineInput.words
    : FALLBACK_DEFAULT_PROPS.words,
  subtitles: Array.isArray(timelineInput.subtitles)
    ? timelineInput.subtitles
    : FALLBACK_DEFAULT_PROPS.subtitles,
  segments: timelineInput.segments ?? FALLBACK_DEFAULT_PROPS.segments,
  videoStyle: normalizeVideoStyle(
    timelineInput.videoStyle ?? FALLBACK_DEFAULT_PROPS.videoStyle
  ),
  fontPreset: timelineInput.fontPreset ?? FALLBACK_DEFAULT_PROPS.fontPreset,
  subtitleStyle:
    timelineInput.subtitleStyle ?? FALLBACK_DEFAULT_PROPS.subtitleStyle,
  subtitlePosition:
    timelineInput.subtitlePosition ?? FALLBACK_DEFAULT_PROPS.subtitlePosition,
  particleEffect:
    timelineInput.particleEffect ?? FALLBACK_DEFAULT_PROPS.particleEffect,
  demoSpeedMode: normalizeDemoSpeedMode(
    timelineInput.demoSpeedMode ?? FALLBACK_DEFAULT_PROPS.demoSpeedMode
  ),
};

const brandMotionInput = (rawBrandMotionData ??
  {}) as Partial<MidnightVowPovProps>;

const mergedMidnightVowProps: MidnightVowPovProps = {
  ...DEFAULT_MIDNIGHT_VOW_PROPS,
  ...brandMotionInput,
};

const transformMotionInput = (rawTransformMotionData ??
  {}) as Partial<RawToLuxuryMorphProps>;

const mergedRawToLuxuryProps: RawToLuxuryMorphProps = {
  ...DEFAULT_RAW_TO_LUXURY_PROPS,
  ...transformMotionInput,
};

const pricingMotionInput = (rawPricingMotionData ??
  {}) as Partial<PricingAndOrderFlowProps>;

const mergedPricingFlowProps: PricingAndOrderFlowProps = {
  ...DEFAULT_PRICING_FLOW_PROPS,
  ...pricingMotionInput,
};

const computeAdaptiveDurationSec = (props: TrueloveShowcaseProps): number => {
  const ctaTailSec =
    typeof props.ctaTailSec === "number" && props.ctaTailSec >= 0
      ? props.ctaTailSec
      : 1.2;
  const hasVo = props.voFile.trim().length > 0 && props.voDurationSec > 0;
  if (hasVo) {
    const startOffset = Math.max(0, props.voStartSec || 0);
    return Math.max(8, startOffset + props.voDurationSec + ctaTailSec);
  }
  return Math.max(8, props.durationInSeconds || 24);
};

const calculateTrueloveMetadata: CalculateMetadataFunction<
  TrueloveShowcaseProps
> = ({ props }) => {
  const totalSec = computeAdaptiveDurationSec(props);
  return {
    durationInFrames: Math.round(totalSec * 30),
  };
};

const calculateMidnightVowMetadata: CalculateMetadataFunction<
  MidnightVowPovProps
> = ({ props }) => {
  const schedule = computeMidnightVowVoSchedule(props, 30);
  return {
    durationInFrames: Math.max(840, schedule.totalEndFrame + 45),
  };
};

const calculateRawToLuxuryMetadata: CalculateMetadataFunction<
  Partial<RawToLuxuryMorphProps>
> = ({ props }) => {
  const schedule = computeRawToLuxuryVoSchedule(props, 30);
  return {
    durationInFrames: Math.max(840, schedule.totalEndFrame + 45),
  };
};

const calculatePricingFlowMetadata: CalculateMetadataFunction<
  Partial<PricingAndOrderFlowProps>
> = ({ props }) => {
  const schedule = computePricingVoSchedule(props, 30);
  return {
    durationInFrames: Math.max(1050, schedule.totalEndFrame + 45),
  };
};

export const RemotionRoot: React.FC = () => {
  const initialFrames = Math.round(
    computeAdaptiveDurationSec(mergedDefaultProps) * 30,
  );

  return (
    <>
      <Composition
        id="TrueloveShowcase"
        component={TrueloveShowcase}
        durationInFrames={initialFrames}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateTrueloveMetadata}
        defaultProps={mergedDefaultProps}
      />
      <Composition
        id="brand-motion-pov-wa"
        component={MidnightVowPov}
        durationInFrames={840}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMidnightVowMetadata}
        defaultProps={mergedMidnightVowProps}
      />
      <Composition
        id="brand-motion-transform"
        component={RawToLuxuryMorph}
        durationInFrames={840}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateRawToLuxuryMetadata}
        defaultProps={mergedRawToLuxuryProps}
      />
      <Composition
        id="brand-motion-pricing"
        component={PricingAndOrderFlow}
        durationInFrames={1050}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculatePricingFlowMetadata}
        defaultProps={mergedPricingFlowProps}
      />
      <MyComposition />
    </>
  );
};
