import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import {
  CinemaBackdrop,
  FilmGrainOverlay,
} from "../truelove/components/CinemaBackdrop";
import { PhoneShowcase } from "../truelove/components/PhoneShowcase";
import { Scene1HookCurtains } from "../truelove/components/Scene1HookCurtains";
import { Scene3Highlights } from "../truelove/components/Scene3Highlights";
import { Scene4OutroCta } from "../truelove/components/Scene4OutroCta";
import type { ArchitectureLayoutProps } from "./types";

/**
 * Arsitektur 4: Classic 4-Step (Pembuka -> HP Tengah -> 3 Kartu -> CTA)
 * Mempertahankan komposisi 4 babak berurutan klasik dengan tirai/bintang/surat/polaroid.
 */
export const Classic4StepArchitecture: React.FC<ArchitectureLayoutProps> = ({
  hookText,
  templateTitle,
  templateCode,
  coupleNames,
  anniversaryLabel,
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
  const scene2End = scene1Duration + scene2Duration;
  const scene3End = scene2End + scene3Duration;
  const phoneTotalDuration = Math.max(1, scene2Duration + scene3Duration);

  return (
    <AbsoluteFill style={{ backgroundColor: palette.bgPrimary }}>
      <CinemaBackdrop palette={palette} />

      <Sequence
        durationInFrames={scene1Duration}
        name="Classic 4-Step — Adegan 1 Hook & Pembuka"
      >
        <Scene1HookCurtains
          hookText={hookText}
          templateCode={templateCode}
          sceneDurationInFrames={scene1Duration}
          palette={palette}
          fonts={fonts}
        />
      </Sequence>

      <Sequence
        from={demoStartFrame}
        durationInFrames={phoneTotalDuration}
        premountFor={30}
        name="Classic 4-Step — Adegan 2 Mockup HP Klip Asli"
      >
        <PhoneShowcase
          templateTitle={templateTitle}
          templateCode={templateCode}
          coupleNames={coupleNames}
          anniversaryLabel={anniversaryLabel}
          demoVideoFile={demoVideoFile}
          demoPlaybackRate={demoPlaybackRate}
          demoLoopDurationInFrames={demoLoopDurationInFrames}
          activeShowcaseFrames={scene2Duration}
          totalDurationInFrames={phoneTotalDuration}
        />
      </Sequence>

      <Sequence
        from={scene2End}
        durationInFrames={scene3Duration}
        name="Classic 4-Step — Adegan 3 3 Kartu Keunggulan"
      >
        <Scene3Highlights
          highlights={highlights}
          templateCode={templateCode}
          sceneDurationInFrames={scene3Duration}
          palette={palette}
          fonts={fonts}
        />
      </Sequence>

      <Sequence
        from={scene3End}
        durationInFrames={scene4Duration}
        name="Classic 4-Step — Adegan 4 Penutup & CTA"
      >
        <Scene4OutroCta
          ctaTitle={ctaTitle}
          ctaButton={ctaButton}
          templateCode={templateCode}
          sceneDurationInFrames={scene4Duration}
          palette={palette}
          fonts={fonts}
        />
      </Sequence>

      <FilmGrainOverlay
        intensity={palette.isDark ? 0.08 : 0.04}
        palette={palette}
      />
    </AbsoluteFill>
  );
};
