import { ExtractedPalette, ResolvedFontPair } from "../truelove/types";

export type ArchitectureLayoutProps = {
  hookText: string;
  templateTitle: string;
  templateCode: string;
  coupleNames: string;
  anniversaryLabel: string;
  highlights: string[];
  ctaTitle: string;
  ctaButton: string;
  demoVideoFile: string;
  demoPlaybackRate: number;
  demoClipDurationSec?: number;
  demoLoopDurationInFrames: number;
  demoStartFrame: number;
  scene1Duration: number;
  scene2Duration: number;
  scene3Duration: number;
  scene4Duration: number;
  palette: ExtractedPalette;
  fonts: ResolvedFontPair;
};
