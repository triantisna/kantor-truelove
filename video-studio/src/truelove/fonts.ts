import { loadFont as loadCaveat } from "@remotion/google-fonts/Caveat";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadPlusJakartaSans } from "@remotion/google-fonts/PlusJakartaSans";
import type { FontPresetId, ResolvedFontPair } from "./types";

const montserrat = loadMontserrat("normal", {
  weights: ["700", "800", "900"],
  subsets: ["latin"],
});

const jakarta = loadPlusJakartaSans("normal", {
  weights: ["600", "700", "800"],
  subsets: ["latin"],
});

const playfairNormal = loadPlayfair("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

// Muat varian italic Playfair Display untuk aksen editorial romantis
loadPlayfair("italic", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

const caveat = loadCaveat("normal", {
  weights: ["700"],
  subsets: ["latin"],
});

export const FONT_FAMILIES = {
  montserrat: montserrat.fontFamily,
  jakarta: jakarta.fontFamily,
  playfair: playfairNormal.fontFamily,
  caveat: caveat.fontFamily,
} as const;

/** Pasangan font harmonis untuk judul/hook, subtitle, teks pendukung, dan mode editorial serif */
export function resolveFontPair(preset?: FontPresetId): ResolvedFontPair {
  switch (preset) {
    case "jakarta":
      return {
        heading: FONT_FAMILIES.jakarta,
        subtitle: FONT_FAMILIES.jakarta,
        body: FONT_FAMILIES.jakarta,
        editorial: FONT_FAMILIES.playfair,
      };
    case "playfair":
      return {
        heading: FONT_FAMILIES.playfair,
        subtitle: FONT_FAMILIES.playfair,
        body: FONT_FAMILIES.jakarta,
        editorial: FONT_FAMILIES.playfair,
      };
    case "caveat":
      return {
        heading: FONT_FAMILIES.caveat,
        subtitle: FONT_FAMILIES.caveat,
        body: FONT_FAMILIES.jakarta,
        editorial: FONT_FAMILIES.playfair,
      };
    case "montserrat":
    default:
      return {
        heading: FONT_FAMILIES.montserrat,
        subtitle: FONT_FAMILIES.montserrat,
        body: FONT_FAMILIES.jakarta,
        editorial: FONT_FAMILIES.playfair,
      };
  }
}
