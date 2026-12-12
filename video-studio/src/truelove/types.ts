export type SubtitleCue = {
  startSec: number;
  endSec: number;
  startMs?: number;
  endMs?: number;
  text: string;
};

export type WordTiming = {
  word: string;
  startSec: number;
  endSec: number;
  startMs?: number;
  endMs?: number;
};

export type VideoStyleId =
  | "fullbleed-instant"
  | "bento-camera-pan"
  | "story-chat-reaction"
  | "classic-4step"
  | "product-tilt"
  | "kinetic-split";

export const LEGACY_VIDEO_STYLE_MAP: Record<string, VideoStyleId> = {
  "showcase-classic": "classic-4step",
  "chat-pov": "story-chat-reaction",
};

export function normalizeVideoStyle(raw?: string | null): VideoStyleId {
  const key = String(raw ?? "").trim();
  if (key in LEGACY_VIDEO_STYLE_MAP) {
    return LEGACY_VIDEO_STYLE_MAP[key];
  }
  if (
    key === "fullbleed-instant" ||
    key === "bento-camera-pan" ||
    key === "story-chat-reaction" ||
    key === "classic-4step" ||
    key === "product-tilt" ||
    key === "kinetic-split"
  ) {
    return key;
  }
  return "fullbleed-instant";
}

export type FontPresetId = "montserrat" | "jakarta" | "playfair" | "caveat";

export type SubtitleStyleId =
  | "capcut-pop"
  | "karaoke-pill"
  | "smooth-rise"
  | "editorial-serif";

export type SubtitlePositionId = "bottom-safe" | "center-dynamic";

export type ParticleEffectId =
  | "auto"
  | "petals"
  | "gold-dust"
  | "stars"
  | "confetti"
  | "none";

export type DemoSpeedModeId = "natural-1x" | "smart-fit";

export function normalizeDemoSpeedMode(raw?: string | null): DemoSpeedModeId {
  return String(raw ?? "").trim() === "smart-fit" ? "smart-fit" : "natural-1x";
}

export type ResolvedFontPair = {
  heading: string;
  subtitle: string;
  body: string;
  editorial: string;
};

export type SceneSegmentRange = {
  startSec: number;
  endSec: number;
};

export type TimelineSegments = {
  hook: SceneSegmentRange;
  demo: SceneSegmentRange;
  highlights: SceneSegmentRange;
  cta: SceneSegmentRange;
};

export type MotionArchetype =
  | "cinema-velvet"
  | "starlight-vow"
  | "warm-letter"
  | "playful-polaroid"
  | "minimal-luxury";

export type VisualThemeId = "auto" | MotionArchetype;

export type ExtractedPalette = {
  bgPrimary: string;
  bgSecondary: string;
  accentColor: string;
  textPrimary: string;
  textMuted: string;
  isDark: boolean;
  motionArchetype: MotionArchetype;
  source?: string;
};

export type ScriptSegments = {
  hook: string;
  demo: string;
  highlights: string;
  cta: string;
};

export type TrueloveShowcaseProps = {
  durationInSeconds: number;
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
  demoSpeedMode?: DemoSpeedModeId;
  bgmFile: string;
  bgmOriginalName?: string;
  bgmVolume: number;
  voFile: string;
  voOriginalName?: string;
  voVolume: number;
  voStartSec: number;
  voDurationSec: number;
  ctaTailSec?: number;
  segments?: TimelineSegments;
  words?: WordTiming[];
  subtitles: SubtitleCue[];
  videoStyle?: VideoStyleId;
  visualTheme?: VisualThemeId;
  fontPreset?: FontPresetId;
  subtitleStyle?: SubtitleStyleId;
  subtitlePosition?: SubtitlePositionId;
  particleEffect?: ParticleEffectId;
  extractedPalette?: ExtractedPalette;
  scriptSegments?: ScriptSegments;
};

export const VISUAL_THEME_PRESETS: Record<MotionArchetype, ExtractedPalette> = {
  "cinema-velvet": {
    bgPrimary: "#0D070A",
    bgSecondary: "#2A0E17",
    accentColor: "#D4AF37",
    textPrimary: "#FAF6F0",
    textMuted: "#D9CFC3",
    isDark: true,
    motionArchetype: "cinema-velvet",
  },
  "starlight-vow": {
    bgPrimary: "#080D1F",
    bgSecondary: "#141D3D",
    accentColor: "#C8A96E",
    textPrimary: "#FAF6F0",
    textMuted: "#C7D2FE",
    isDark: true,
    motionArchetype: "starlight-vow",
  },
  "warm-letter": {
    bgPrimary: "#FBF5EC",
    bgSecondary: "#F2E6D6",
    accentColor: "#B85D43",
    textPrimary: "#1A1614",
    textMuted: "#5E5148",
    isDark: false,
    motionArchetype: "warm-letter",
  },
  "playful-polaroid": {
    bgPrimary: "#FFF6F8",
    bgSecondary: "#FFE4EC",
    accentColor: "#E63963",
    textPrimary: "#1A1614",
    textMuted: "#6B4E57",
    isDark: false,
    motionArchetype: "playful-polaroid",
  },
  "minimal-luxury": {
    bgPrimary: "#151314",
    bgSecondary: "#242022",
    accentColor: "#D6B78A",
    textPrimary: "#FAF6F0",
    textMuted: "#CFC5BC",
    isDark: true,
    motionArchetype: "minimal-luxury",
  },
};

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = String(hex ?? "")
    .trim()
    .replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 13, g: 7, b: 10 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastTextForHex(hex: string): string {
  return relativeLuminance(hex) >= 0.36 ? "#1A1614" : "#FAF6F0";
}

export function resolveVisualPalette(
  visualTheme?: VisualThemeId,
  extractedPalette?: ExtractedPalette
): ExtractedPalette {
  if (visualTheme && visualTheme !== "auto" && visualTheme in VISUAL_THEME_PRESETS) {
    return VISUAL_THEME_PRESETS[visualTheme];
  }
  if (extractedPalette && extractedPalette.bgPrimary && extractedPalette.accentColor) {
    const isDark =
      typeof extractedPalette.isDark === "boolean"
        ? extractedPalette.isDark
        : relativeLuminance(extractedPalette.bgPrimary) < 0.36;
    const archetype: MotionArchetype =
      extractedPalette.motionArchetype in VISUAL_THEME_PRESETS
        ? extractedPalette.motionArchetype
        : "cinema-velvet";
    return {
      ...extractedPalette,
      isDark,
      textPrimary: extractedPalette.textPrimary || (isDark ? "#FAF6F0" : "#1A1614"),
      textMuted: extractedPalette.textMuted || (isDark ? "#D9CFC3" : "#5C524C"),
      motionArchetype: archetype,
    };
  }
  return VISUAL_THEME_PRESETS["cinema-velvet"];
}

export const THEME = {
  colors: {
    velvetBurgundy: "#1A0A0E",
    velvetMid: "#38111C",
    velvetHighlight: "#5C1B2D",
    deepCharcoal: "#0D070A",
    antiqueGold: "#D4AF37",
    goldLight: "#F3D97E",
    goldDark: "#94741B",
    warmCream: "#F7F1E5",
    warmCreamMuted: "rgba(247, 241, 229, 0.72)",
  },
  fonts: {
    serif:
      "'Didot', 'Bodoni MT', 'Playfair Display', 'Georgia', 'Times New Roman', serif",
    sans:
      "'-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Segoe UI', 'Helvetica Neue', 'Arial', sans-serif",
    mono: "'SF Mono', 'Menlo', 'Monaco', 'Consolas', monospace",
  },
} as const;
