import type { VideoStyleId } from "../truelove/types";

export type VideoCompositionCategory = "template-showcase" | "brand-motion";

export type BrandMotionCompositionId =
  | "brand-motion-pov-wa"
  | "brand-motion-transform"
  | "brand-motion-pricing";

export type RemotionRegistryEntry = {
  id: VideoStyleId | BrandMotionCompositionId;
  compositionId: string;
  category: VideoCompositionCategory;
  label: string;
  description: string;
};

/**
 * Registry resmi 2-kategori komposisi video TRUELOVE:
 * - 'template-showcase': 6 arsitektur katalog template aktif (TrueloveShowcase)
 * - 'brand-motion': fondasi iklan pemasaran mewah berbasis pustaka src/remotion/motion/
 */
export const REMOTION_COMPOSITION_REGISTRY: readonly RemotionRegistryEntry[] = [
  {
    id: "fullbleed-instant",
    compositionId: "TrueloveShowcase",
    category: "template-showcase",
    label: "Full-Bleed Instant",
    description: "Demo HP penuh edge-to-edge sejak frame 0 + floating glassmorphism pills.",
  },
  {
    id: "bento-camera-pan",
    compositionId: "TrueloveShowcase",
    category: "template-showcase",
    label: "Bento Camera Pan",
    description: "Kanvas kolase majalah 1600x2600 dengan kamera virtual pan & zoom.",
  },
  {
    id: "story-chat-reaction",
    compositionId: "TrueloveShowcase",
    category: "template-showcase",
    label: "Story Chat Reaction",
    description: "Alur chat interaktif, tap tautan, demo penuh, dan balasan reaksi emosional.",
  },
  {
    id: "classic-4step",
    compositionId: "TrueloveShowcase",
    category: "template-showcase",
    label: "Classic 4-Step",
    description: "Komposisi 4 babak berurutan klasik (pembuka -> HP -> 3 kartu -> CTA).",
  },
  {
    id: "product-tilt",
    compositionId: "TrueloveShowcase",
    category: "template-showcase",
    label: "Product Launch Tilt",
    description: "Editorial wipe + HP perspektif 3D tilt dan split kiri-kanan.",
  },
  {
    id: "kinetic-split",
    compositionId: "TrueloveShowcase",
    category: "template-showcase",
    label: "Kinetic Split-Screen",
    description: "Tipografi kinetik cepat + split atas-bawah dan kartu angka 01-03.",
  },
  {
    id: "brand-motion-pov-wa",
    compositionId: "brand-motion-pov-wa",
    category: "brand-motion",
    label: "Brand Motion 01: Midnight Vow POV",
    description:
      "Iklan vertikal 28 detik (840f @ 30fps): Lock-screen 23:59 WA -> segel amplop velvet & polaroid -> 3 reaksi pasangan -> Brand Lockup TRUELOVE.",
  },
  {
    id: "brand-motion-transform",
    compositionId: "brand-motion-transform",
    category: "brand-motion",
    label: "Brand Motion 02: Raw to Luxury Morph",
    description:
      "Iklan vertikal 28 detik (840f @ 30fps): 4 kartu bahan mentah -> Golden Portal Morph -> Website mewah interaktif di PhoneStage25D -> Brand Lockup TRUELOVE.",
  },
  {
    id: "brand-motion-pricing",
    compositionId: "brand-motion-pricing",
    category: "brand-motion",
    label: "Brand Motion 03: 3 Langkah & Daftar Harga",
    description:
      "Iklan vertikal 35 detik (1050f @ 30fps): Simulasi 3 langkah order di HP 2.5D -> Showcase 5 paket resmi TRUELOVE (Rp15rb–Rp99rb) & Add-on Premium -> Brand Lockup TRUELOVE.",
  },
];

export function getCompositionsByCategory(
  category: VideoCompositionCategory
): readonly RemotionRegistryEntry[] {
  return REMOTION_COMPOSITION_REGISTRY.filter(
    (entry) => entry.category === category
  );
}
