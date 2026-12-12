import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { AgentOutput } from '../lib/outputs';
import {
  BRAND_MOTION_COMPOSITIONS,
  BRAND_VO_MOOD_PRESETS,
  BRAND_VO_PITCH_OPTIONS,
  BRAND_VO_RATE_OPTIONS,
  BRAND_VO_VOICE_OPTIONS,
  DEFAULT_BRAND_MOTION_PROPS_BY_ID,
  DEFAULT_MIDNIGHT_VOW_PROPS,
  DEFAULT_PRICING_FLOW_PROPS,
  DEFAULT_RAW_TO_LUXURY_PROPS,
  MIDNIGHT_VOW_FIELD_SCHEMA,
  MOTION_LIBRARY_COMPONENTS,
  ORGANIC_FOLEY_CATALOG,
  TEMPLATE_SHOWCASE_COMPOSITIONS,
  VIDEO_CATEGORY_TABS,
  type BrandMotionFieldSchema,
  type BrandMotionPresetId,
  type BrandMotionPropsMap,
  type BrandMotionPropsUnion,
  type BrandVoMoodPresetId,
  type BrandVoVoiceId,
  type MidnightVowPovProps,
  type TemplateShowcaseStyleId,
  type VideoCompositionCategory,
  type VoSegmentTiming,
} from '../lib/videoRegistry';
import type { CatalogTemplateItem } from './WorkspaceDrawer';

interface SegmentRange {
  startSec: number;
  endSec: number;
}

interface TimelineSegments {
  hook: SegmentRange;
  demo: SegmentRange;
  highlights: SegmentRange;
  cta: SegmentRange;
}

interface SubtitleCue {
  startSec: number;
  endSec: number;
  startMs?: number;
  endMs?: number;
  text: string;
}

type MotionArchetype =
  | 'cinema-velvet'
  | 'starlight-vow'
  | 'warm-letter'
  | 'playful-polaroid'
  | 'minimal-luxury';

type VisualThemeId = 'auto' | MotionArchetype;

type VideoStyleId = TemplateShowcaseStyleId;

type FontPresetId = 'montserrat' | 'jakarta' | 'playfair' | 'caveat';

type SubtitleStyleId = 'capcut-pop' | 'karaoke-pill' | 'smooth-rise' | 'editorial-serif';

type SubtitlePositionId = 'bottom-safe' | 'center-dynamic';

type ParticleEffectId = 'auto' | 'petals' | 'gold-dust' | 'stars' | 'confetti' | 'none';

type DemoSpeedModeId = 'natural-1x' | 'smart-fit';

type VoiceProfileId = 'pria-intim' | 'pria-antusias' | 'wanita-intim' | 'wanita-antusias';
type VoiceProfileSelection = 'auto' | VoiceProfileId;

interface ExtractedPalette {
  bgPrimary: string;
  bgSecondary: string;
  accentColor: string;
  textPrimary: string;
  textMuted: string;
  isDark: boolean;
  motionArchetype: MotionArchetype;
  source?: string;
}

interface TimelineData {
  durationInSeconds: number;
  ctaTailSec?: number;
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
  voFile: string;
  voOriginalName?: string;
  voDurationSec: number;
  videoStyle?: VideoStyleId;
  visualTheme?: VisualThemeId;
  fontPreset?: FontPresetId;
  subtitleStyle?: SubtitleStyleId;
  subtitlePosition?: SubtitlePositionId;
  particleEffect?: ParticleEffectId;
  extractedPalette?: ExtractedPalette;
  scriptSegments?: StudioVnCues;
  segments?: TimelineSegments;
  subtitles: SubtitleCue[];
}

const VIDEO_STYLE_OPTIONS: { value: VideoStyleId; label: string }[] = TEMPLATE_SHOWCASE_COMPOSITIONS.map(
  (item) => ({
    value: item.id,
    label: item.label,
  }),
);

function normalizeClientVideoStyle(raw?: string): VideoStyleId {
  if (raw === 'showcase-classic') return 'classic-4step';
  if (raw === 'chat-pov') return 'story-chat-reaction';
  if (
    raw === 'fullbleed-instant' ||
    raw === 'bento-camera-pan' ||
    raw === 'story-chat-reaction' ||
    raw === 'classic-4step' ||
    raw === 'product-tilt' ||
    raw === 'kinetic-split'
  ) {
    return raw;
  }
  return 'fullbleed-instant';
}

const SUBTITLE_STYLE_OPTIONS: { value: SubtitleStyleId; label: string }[] = [
  { value: 'capcut-pop', label: 'CapCut Pop-Up (Membal + Outline)' },
  { value: 'karaoke-pill', label: 'Karaoke Pill (Stabilo Kata)' },
  { value: 'smooth-rise', label: 'Smooth Rise (Halus)' },
  { value: 'editorial-serif', label: 'Editorial Serif (Klasik)' },
];

const FONT_PRESET_OPTIONS: { value: FontPresetId; label: string }[] = [
  { value: 'montserrat', label: 'Montserrat (Tegas TikTok)' },
  { value: 'jakarta', label: 'Plus Jakarta Sans (Modern)' },
  { value: 'playfair', label: 'Playfair Display (Romantis Serif)' },
  { value: 'caveat', label: 'Caveat (Tulisan Tangan)' },
];

const SUBTITLE_POSITION_OPTIONS: { value: SubtitlePositionId; label: string }[] = [
  { value: 'bottom-safe', label: 'Bawah Aman (17%)' },
  { value: 'center-dynamic', label: 'Tengah Dinamis (Naik saat Hook/CTA)' },
];

const PARTICLE_EFFECT_OPTIONS: { value: ParticleEffectId; label: string }[] = [
  { value: 'auto', label: 'Otomatis Ikut Template' },
  { value: 'petals', label: 'Kelopak Bunga' },
  { value: 'gold-dust', label: 'Kilau Emas' },
  { value: 'stars', label: 'Bintang Berkilau' },
  { value: 'confetti', label: 'Confetti Ceria' },
  { value: 'none', label: 'Tanpa Partikel' },
];

const DEMO_SPEED_MODE_OPTIONS: { value: DemoSpeedModeId; label: string }[] = [
  { value: 'natural-1x', label: '1.0x Normal + Auto Loop (Paling Mulus — Rekomendasi)' },
  { value: 'smart-fit', label: 'Smart Fit 1.0x–1.3x (Percepat Ringan Ikut VN)' },
];

const VOICE_PROFILE_OPTIONS: { value: VoiceProfileSelection; label: string }[] = [
  { value: 'auto', label: 'Otomatis Ikut Angle' },
  { value: 'pria-intim', label: 'Pria Hangat & Intim (Ardi)' },
  { value: 'pria-antusias', label: 'Pria Antusias & Ceria (Ardi)' },
  { value: 'wanita-intim', label: 'Wanita Lembut & Intim (Gadis)' },
  { value: 'wanita-antusias', label: 'Wanita Antusias & Ceria (Gadis)' },
];

const VISUAL_THEME_OPTIONS: { value: VisualThemeId; label: string }[] = [
  { value: 'auto', label: 'Otomatis Ikut Template (Recommended)' },
  { value: 'cinema-velvet', label: 'Cinema Velvet — Tirai Bioskop' },
  { value: 'starlight-vow', label: 'Starlight Vow — Langit Malam' },
  { value: 'warm-letter', label: 'Warm Letter — Surat Hangat' },
  { value: 'playful-polaroid', label: 'Playful Polaroid — Ceria & Konfeti' },
  { value: 'minimal-luxury', label: 'Minimal Luxury — Elegan Minimalis' },
];

const ARCHETYPE_LABELS: Record<MotionArchetype, string> = {
  'cinema-velvet': 'Cinema Velvet',
  'starlight-vow': 'Starlight Vow',
  'warm-letter': 'Warm Letter',
  'playful-polaroid': 'Playful Polaroid',
  'minimal-luxury': 'Minimal Luxury',
};

interface ActiveAudioInfo {
  exists: boolean;
  filename: string;
  originalName: string;
  relativePath: string;
  sizeBytes: number;
  updatedAt: string | null;
}

interface DemoAssetItem {
  templateId: string;
  file: string;
  sizeBytes: number;
  updatedAt: string;
}

interface RenderedVideoItem {
  filename: string;
  url: string;
  sizeBytes: number;
  updatedAt: string;
}

interface BrandImageAssetItem {
  filename: string;
  relativePath: string;
  sizeBytes: number;
  updatedAt: string;
}

interface SfxFileStatusItem {
  key: string;
  activeExt: 'mp3' | 'wav';
  hasCustomMp3: boolean;
  hasDefaultWav: boolean;
}

interface VideoStatePayload {
  ok: boolean;
  timeline: TimelineData;
  brandMotionProps?: MidnightVowPovProps;
  brandMotionPropsById?: Partial<BrandMotionPropsMap>;
  brandImages?: BrandImageAssetItem[];
  sfxFiles?: SfxFileStatusItem[];
  demos: DemoAssetItem[];
  assets: {
    hasVo: boolean;
    voFile: string;
    hasBgm: boolean;
    bgmFile: string;
  };
  activeVn?: ActiveAudioInfo;
  activeBgm?: ActiveAudioInfo;
  studioRunning: boolean;
  studioUrl: string;
  renders: RenderedVideoItem[];
}

export interface StudioVnCues {
  hook: string;
  demo: string;
  highlights: string;
  cta: string;
}

export interface StudioHandoffPayload {
  token: number;
  templateId?: string;
  sourceTitle: string;
  sourceFilename: string;
  cues: StudioVnCues;
}

interface VideoStudioTabProps {
  templates: readonly CatalogTemplateItem[];
  outputs: readonly AgentOutput[];
  onNotify: (msg: string, kind?: 'ok' | 'err') => void;
  handoff?: StudioHandoffPayload | null;
  onClearHandoff?: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  anniversary: 'Anniversary',
  'love-letter': 'Love Letter',
  birthday: 'Birthday',
  'our-story': 'Our Story',
  apology: 'Apology',
  'date-invitation': 'Date Invitation',
  proposal: 'Proposal',
};

function formatCategoryLabel(cat: string): string {
  return CATEGORY_LABELS[cat.toLowerCase()] ?? cat.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      resolve(res);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file audio dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

async function postVideoApi<T>(endpoint: string, payload: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('Endpoint Studio Video hanya aktif saat dijalankan lewat npm run dev.');
  }
  const data = (await res.json()) as T & { ok?: boolean; error?: string };
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Permintaan gagal (${res.status}).`);
  }
  return data;
}

function extractCopyFromAgentDoc(doc: AgentOutput): {
  hookText?: string;
  highlights?: string[];
  ctaTitle?: string;
  ctaButton?: string;
} {
  const lines = doc.body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const cleanText = (s: string) => s.replace(/^[-*>\d.)\s#]+/, '').replace(/\*\*/g, '').replace(/`/g, '').trim();

  let hookText: string | undefined;
  const highlights: string[] = [];
  let ctaTitle: string | undefined;
  let ctaButton: string | undefined;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!hookText && /(hook|pembuka|segmen 1)/i.test(line)) {
      const inline = line.split(/[:—–]/).slice(1).join(':').trim();
      const candidate = cleanText(inline || lines[i + 1] || '');
      if (candidate.length >= 8) hookText = candidate.slice(0, 120);
    }
    if (/(cta|penutup|segmen 4)/i.test(line)) {
      const inline = line.split(/[:—–]/).slice(1).join(':').trim();
      const candidate = cleanText(inline || lines[i + 1] || '');
      if (candidate.length >= 6 && !ctaTitle) ctaTitle = candidate.slice(0, 90);
    }
    if (/^(?:[-*]|\d+[.)])\s+/.test(line) && highlights.length < 3) {
      const bullet = cleanText(line);
      if (
        bullet.length >= 6 &&
        bullet.length <= 68 &&
        !/^(templateCode|templateTitle|hookText|highlights|ctaTitle|ctaButton|visual|audio|teks on-screen|disusun oleh|referensi|occasion)\s*:/i.test(bullet)
      ) {
        highlights.push(bullet);
      }
    }
  }

  if (!hookText && doc.summary) {
    hookText = doc.summary.slice(0, 110);
  }
  if (!ctaButton && /bio|explore/i.test(doc.body)) {
    ctaButton = 'Cek Tema di Link Bio';
  }

  return {
    hookText,
    highlights: highlights.length > 0 ? highlights : undefined,
    ctaTitle,
    ctaButton,
  };
}

export default function VideoStudioTab({ templates, outputs, onNotify, handoff, onClearHandoff }: VideoStudioTabProps) {
  const [state, setState] = useState<VideoStatePayload | null>(null);
  const [loadingState, setLoadingState] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(handoff?.templateId || 'anniversary-04');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoName, setActiveVideoName] = useState<string | null>(null);
  const [pulledSourceLabel, setPulledSourceLabel] = useState<string | null>(
    handoff ? `ADAM · ${handoff.sourceTitle}` : null,
  );
  const [editableSubtitles, setEditableSubtitles] = useState<SubtitleCue[]>([]);
  const [subtitlesDirty, setSubtitlesDirty] = useState(false);
  const [videoStyle, setVideoStyle] = useState<VideoStyleId>('fullbleed-instant');
  const [visualTheme, setVisualTheme] = useState<VisualThemeId>('auto');
  const [fontPreset, setFontPreset] = useState<FontPresetId>('montserrat');
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyleId>('capcut-pop');
  const [subtitlePosition, setSubtitlePosition] = useState<SubtitlePositionId>('bottom-safe');
  const [particleEffect, setParticleEffect] = useState<ParticleEffectId>('auto');
  const [demoSpeedMode, setDemoSpeedMode] = useState<DemoSpeedModeId>('natural-1x');
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfileSelection>('auto');
  const [activeCategory, setActiveCategory] = useState<VideoCompositionCategory>('template-showcase');
  const [selectedBrandPreset, setSelectedBrandPreset] = useState<BrandMotionPresetId>('brand-motion-pov-wa');
  const [brandPropsById, setBrandPropsById] = useState<BrandMotionPropsMap>(DEFAULT_BRAND_MOTION_PROPS_BY_ID);
  const [brandDirtyById, setBrandDirtyById] = useState<Record<BrandMotionPresetId, boolean>>({
    'brand-motion-pov-wa': false,
    'brand-motion-transform': false,
    'brand-motion-pricing': false,
  });
  const [brandVoStatus, setBrandVoStatus] = useState<string | null>(null);
  const [showSafeZoneOverlay, setShowSafeZoneOverlay] = useState(true);
  const [scriptSegments, setScriptSegments] = useState<StudioVnCues>(
    handoff?.cues ?? { hook: '', demo: '', highlights: '', cta: '' },
  );
  const [scriptDirty, setScriptDirty] = useState(false);
  const subtitlesDirtyRef = useRef(subtitlesDirty);
  subtitlesDirtyRef.current = subtitlesDirty;
  const scriptDirtyRef = useRef(scriptDirty);
  scriptDirtyRef.current = scriptDirty;
  const brandDirtyByIdRef = useRef(brandDirtyById);
  brandDirtyByIdRef.current = brandDirtyById;

  const brandProps = brandPropsById[selectedBrandPreset];
  const brandPropsDirty = brandDirtyById[selectedBrandPreset];

  const loadState = useCallback(async (fromFocus = false) => {
    if (!fromFocus) setLoadingState(true);
    try {
      const res = await fetch('/api/local/video/state');
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) return;
      const data = (await res.json()) as VideoStatePayload;
      setState(data);
      if (!fromFocus || !subtitlesDirtyRef.current) {
        setEditableSubtitles(data.timeline?.subtitles ?? []);
        setSubtitlesDirty(false);
      }
      if (data.timeline?.videoStyle) {
        setVideoStyle(normalizeClientVideoStyle(data.timeline.videoStyle));
      }
      if (data.timeline?.visualTheme) {
        setVisualTheme(data.timeline.visualTheme);
      }
      if (data.timeline?.fontPreset) {
        setFontPreset(data.timeline.fontPreset);
      }
      if (data.timeline?.subtitleStyle) {
        setSubtitleStyle(data.timeline.subtitleStyle);
      }
      if (data.timeline?.subtitlePosition) {
        setSubtitlePosition(data.timeline.subtitlePosition);
      }
      if (data.timeline?.particleEffect) {
        setParticleEffect(data.timeline.particleEffect);
      }
      if (data.timeline?.demoSpeedMode) {
        setDemoSpeedMode(data.timeline.demoSpeedMode === 'smart-fit' ? 'smart-fit' : 'natural-1x');
      }
      if (data.timeline?.scriptSegments && (!fromFocus || !scriptDirtyRef.current)) {
        setScriptSegments((cur) => {
          const incoming = data.timeline.scriptSegments!;
          const hasIncoming = Boolean(incoming.hook || incoming.demo || incoming.highlights || incoming.cta);
          return hasIncoming ? incoming : cur;
        });
        setScriptDirty(false);
      }
      if (data.timeline?.templateCode) {
        setSelectedTemplateId((cur) => cur || data.timeline.templateCode);
      }
      if (data.brandMotionPropsById || data.brandMotionProps) {
        const incomingPov = data.brandMotionPropsById?.['brand-motion-pov-wa'] ?? data.brandMotionProps;
        const incomingTransform = data.brandMotionPropsById?.['brand-motion-transform'];
        const incomingPricing = data.brandMotionPropsById?.['brand-motion-pricing'];
        setBrandPropsById((prev) => ({
          'brand-motion-pov-wa':
            incomingPov && (!fromFocus || !brandDirtyByIdRef.current['brand-motion-pov-wa'])
              ? { ...DEFAULT_MIDNIGHT_VOW_PROPS, ...incomingPov }
              : prev['brand-motion-pov-wa'],
          'brand-motion-transform':
            incomingTransform && (!fromFocus || !brandDirtyByIdRef.current['brand-motion-transform'])
              ? { ...DEFAULT_RAW_TO_LUXURY_PROPS, ...incomingTransform }
              : prev['brand-motion-transform'],
          'brand-motion-pricing':
            incomingPricing && (!fromFocus || !brandDirtyByIdRef.current['brand-motion-pricing'])
              ? { ...DEFAULT_PRICING_FLOW_PROPS, ...incomingPricing }
              : prev['brand-motion-pricing'],
        }));
        if (!fromFocus) {
          setBrandDirtyById({
            'brand-motion-pov-wa': false,
            'brand-motion-transform': false,
            'brand-motion-pricing': false,
          });
        }
      }
      if (data.renders.length > 0 && !activeVideoUrl) {
        setActiveVideoUrl(data.renders[0]!.url);
        setActiveVideoName(data.renders[0]!.filename);
      }
    } catch {
      /* abaikan saat preview statis */
    } finally {
      if (!fromFocus) setLoadingState(false);
    }
  }, [activeVideoUrl]);

  useEffect(() => {
    void loadState(false);
  }, [loadState]);

  // Sinkronisasi 2 arah: muat ulang state saat tab browser difokuskan kembali dari Remotion Studio (localhost:3002)
  useEffect(() => {
    const onFocus = () => {
      void loadState(true);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadState]);

  // Saat datang dari "Approve & Lanjut ke Studio Video" (Adam), otomatis pilih template, isi 4 kotak naskah, & muat ulang timeline
  useEffect(() => {
    if (!handoff) return;
    if (handoff.templateId) {
      setSelectedTemplateId(handoff.templateId);
    }
    if (handoff.cues) {
      setScriptSegments(handoff.cues);
      setScriptDirty(false);
    }
    setPulledSourceLabel(`ADAM · ${handoff.sourceTitle}`);
    void loadState();
  }, [handoff, loadState]);

  const groupedTemplates = useMemo(() => {
    const groups = new Map<string, CatalogTemplateItem[]>();
    for (const t of templates) {
      const cat = t.category || 'general';
      const list = groups.get(cat) ?? [];
      list.push(t);
      groups.set(cat, list);
    }
    return [...groups.entries()];
  }, [templates]);

  const selectedTemplateObj = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) ?? null,
    [templates, selectedTemplateId],
  );

  const cachedDemoForTemplate = useMemo(
    () => (state?.demos ?? []).find((d) => d.templateId === selectedTemplateId) ?? null,
    [state?.demos, selectedTemplateId],
  );

  const handleTemplateChange = async (nextId: string) => {
    setSelectedTemplateId(nextId);
    const tpl = templates.find((t) => t.id === nextId);
    setBusyAction('select-template');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{
        ok: true;
        templateId: string;
        extractedPalette: ExtractedPalette;
        visualTheme: VisualThemeId;
        timeline: TimelineData;
      }>('/api/local/video/select-template', {
        templateId: nextId,
        templateTitle: tpl?.name,
        visualTheme,
      });
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      setVisualTheme(res.visualTheme);
      onNotify(
        `🎨 Palet ${nextId} dimuat (${ARCHETYPE_LABELS[res.extractedPalette.motionArchetype] ?? res.extractedPalette.motionArchetype})!`,
      );
    } catch {
      /* opsional saat statis */
    } finally {
      setBusyAction(null);
    }
  };

  const handleVideoStyleChange = async (nextStyle: VideoStyleId) => {
    setVideoStyle(nextStyle);
    try {
      const res = await postVideoApi<{ ok: true; timeline: TimelineData }>('/api/local/video/update-timeline', {
        videoStyle: nextStyle,
      });
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      onNotify(`✓ Gaya video diatur ke "${VIDEO_STYLE_OPTIONS.find((o) => o.value === nextStyle)?.label ?? nextStyle}".`);
    } catch {
      /* opsional saat statis */
    }
  };

  const handleVisualThemeChange = async (nextTheme: VisualThemeId) => {
    setVisualTheme(nextTheme);
    try {
      const res = await postVideoApi<{ ok: true; timeline: TimelineData }>('/api/local/video/update-timeline', {
        visualTheme: nextTheme,
      });
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      onNotify(`✓ Tema visual diatur ke "${VISUAL_THEME_OPTIONS.find((o) => o.value === nextTheme)?.label ?? nextTheme}".`);
    } catch {
      /* opsional saat statis */
    }
  };

  const handleVisualSettingUpdate = async (
    patch: Partial<{
      fontPreset: FontPresetId;
      subtitleStyle: SubtitleStyleId;
      subtitlePosition: SubtitlePositionId;
      particleEffect: ParticleEffectId;
      demoSpeedMode: DemoSpeedModeId;
    }>,
    label: string,
  ) => {
    if (patch.fontPreset) setFontPreset(patch.fontPreset);
    if (patch.subtitleStyle) setSubtitleStyle(patch.subtitleStyle);
    if (patch.subtitlePosition) setSubtitlePosition(patch.subtitlePosition);
    if (patch.particleEffect) setParticleEffect(patch.particleEffect);
    if (patch.demoSpeedMode) setDemoSpeedMode(patch.demoSpeedMode);
    try {
      const res = await postVideoApi<{ ok: true; timeline: TimelineData }>('/api/local/video/update-timeline', patch);
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      onNotify(`✓ ${label} disimpan ke timeline-data.json.`);
    } catch {
      /* opsional saat statis */
    }
  };

  const handleScriptSegmentChange = (key: keyof StudioVnCues, val: string) => {
    setScriptSegments((prev) => ({ ...prev, [key]: val }));
    setScriptDirty(true);
  };

  const handleSaveScriptSegments = async () => {
    setBusyAction('save-script');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{ ok: true; timeline: TimelineData }>('/api/local/video/update-timeline', {
        scriptSegments,
      });
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      setScriptDirty(false);
      onNotify('✓ Naskah 4 adegan tersimpan ke timeline-data.json!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan naskah 4 adegan.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePullFromAgent = async () => {
    const relevantDocs = outputs.filter((o) => ['adam', 'salsa', 'rivan'].includes(o.agent));
    if (relevantDocs.length === 0) {
      onNotify('Belum ada dokumen hasil Rivan/Salsa/Adam di outputs/.', 'err');
      return;
    }
    const matching =
      relevantDocs.find((d) => d.body.toLowerCase().includes(selectedTemplateId) || d.title.toLowerCase().includes(selectedTemplateId)) ??
      relevantDocs.find((d) => d.agent === 'adam') ??
      relevantDocs[0]!;

    const extracted = extractCopyFromAgentDoc(matching);
    setBusyAction('pull-copy');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{ ok: true; timeline: TimelineData }>('/api/local/video/update-timeline', {
        templateCode: selectedTemplateId,
        templateTitle: selectedTemplateObj?.name,
        ...extracted,
      });
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      setPulledSourceLabel(`${matching.agent.toUpperCase()} · ${matching.title}`);
      onNotify(`✓ Teks video ditarik dari ${matching.filename}!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menarik teks dari dokumen agen.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCaptureDemo = async () => {
    setBusyAction('capture');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{ ok: true; templateId: string; demoVideoFile: string; durationSec: number; timeline: TimelineData }>(
        '/api/local/video/capture-demo',
        { templateId: selectedTemplateId },
      );
      onNotify(`✓ Klip demo ${res.templateId} (${res.durationSec}s) siap!`);
      await loadState();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal merekam demo HP otomatis.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadAudio = async (type: 'vn' | 'bgm', e: ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    // Reset value segera agar user selalu bisa mengunggah ulang file yang sama
    inputEl.value = '';
    if (!file) return;
    setBusyAction(`upload-${type}`);
    setErrorMsg(null);
    try {
      const dataBase64 = await readFileAsBase64(file);
      const response = await fetch('/api/local/video/upload-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          kind: type,
          filename: file.name,
          dataBase64,
        }),
      });
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Endpoint upload audio hanya aktif saat dijalankan lewat npm run dev.');
      }
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        type?: 'vn' | 'bgm';
        filename?: string;
        originalName?: string;
        relativePath?: string;
        sizeBytes?: number;
        updatedAt?: string;
        timeline?: TimelineData;
      };
      if (!response.ok || data.ok !== true || !data.relativePath) {
        throw new Error(data.error || `Upload ${type.toUpperCase()} gagal (HTTP ${response.status}).`);
      }

      const uploadedInfo: ActiveAudioInfo = {
        exists: true,
        filename: data.filename || file.name,
        originalName: data.originalName || file.name,
        relativePath: data.relativePath,
        sizeBytes: Number(data.sizeBytes ?? file.size),
        updatedAt: data.updatedAt ?? new Date().toISOString(),
      };

      setState((prev) =>
        prev
          ? {
              ...prev,
              ...(data.timeline ? { timeline: data.timeline } : {}),
              assets: {
                ...prev.assets,
                ...(type === 'vn'
                  ? { hasVo: true, voFile: uploadedInfo.relativePath }
                  : { hasBgm: true, bgmFile: uploadedInfo.relativePath }),
              },
              ...(type === 'vn' ? { activeVn: uploadedInfo } : { activeBgm: uploadedInfo }),
            }
          : prev,
      );

      // Sinkronkan ulang state dari server agar 100% cocok dengan kondisi file di disk
      await loadState();
      onNotify(
        `✓ ${type === 'vn' ? 'VN CEO' : 'BGM'} "${uploadedInfo.originalName}" tersimpan ke ${uploadedInfo.relativePath} (${formatBytes(uploadedInfo.sizeBytes)})!`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Gagal mengunggah file ${type.toUpperCase()}.`;
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleGenerateCloneVn = async () => {
    setBusyAction('clone-vn');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{
        ok: true;
        profile: VoiceProfileId;
        profileLabel: string;
        voiceName?: string;
        voDurationSec: number;
        durationInSeconds: number;
        segments: TimelineSegments;
        subtitles: SubtitleCue[];
        whisperAligned: boolean;
        timeline: TimelineData;
      }>('/api/local/video/generate-clone-vn', {
        voiceProfile,
        scriptSegments,
      });
      setEditableSubtitles(res.subtitles);
      setSubtitlesDirty(false);
      setScriptDirty(false);
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      await loadState();
      onNotify(
        `✓ Suara AI (${res.profileLabel}) selesai (${res.voDurationSec}s · ${res.subtitles.length} baris subtitle seimbang · siap edit)!`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjalankan Generate Suara AI.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncVn = async () => {
    setBusyAction('sync-vn');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{
        ok: true;
        voDurationSec: number;
        durationInSeconds: number;
        segments: TimelineSegments;
        subtitles: SubtitleCue[];
        breathPauseCount?: number;
        alignmentMode?: string;
        timeline: TimelineData;
      }>('/api/local/video/sync-vn', {
        templateCode: selectedTemplateId,
        templateTitle: selectedTemplateObj?.name,
        visualTheme,
        scriptSegments,
        ...(cachedDemoForTemplate ? { demoVideoFile: cachedDemoForTemplate.file } : {}),
      });
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      setEditableSubtitles(res.timeline.subtitles ?? res.subtitles ?? []);
      setSubtitlesDirty(false);
      setScriptDirty(false);
      const modeHint = res.alignmentMode === 'anchor-script-breath' ? ' · Anchor + Jeda Napas ✓' : '';
      onNotify(`✓ Whisper lokal selesai! ${res.subtitles.length} subtitle · total ${res.durationInSeconds}s${modeHint}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal sinkronisasi VN dengan Whisper lokal.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubtitleTextChange = (index: number, nextText: string) => {
    setEditableSubtitles((prev) =>
      prev.map((cue, idx) => (idx === index ? { ...cue, text: nextText } : cue)),
    );
    setSubtitlesDirty(true);
  };

  const handleSaveSubtitles = async () => {
    setBusyAction('save-subtitles');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{ ok: true; timeline: TimelineData }>('/api/local/video/update-timeline', {
        subtitles: editableSubtitles,
      });
      setState((prev) => (prev ? { ...prev, timeline: res.timeline } : prev));
      setEditableSubtitles(res.timeline.subtitles ?? []);
      setSubtitlesDirty(false);
      onNotify(`✓ ${res.timeline.subtitles.length} baris subtitle & highlight kata disimpan ke timeline-data.json!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan perubahan subtitle.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetSubtitles = () => {
    setEditableSubtitles(state?.timeline.subtitles ?? []);
    setSubtitlesDirty(false);
  };

  const handleOpenStudio = async () => {
    setBusyAction('open-studio');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{ ok: true; running: boolean; url: string }>('/api/local/video/open-studio');
      setState((prev) => (prev ? { ...prev, studioRunning: res.running } : prev));
      window.open(res.url, '_blank', 'noopener,noreferrer');
      onNotify(`✓ Remotion Editor dibuka di ${res.url}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyalakan Remotion Studio.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRenderVideo = async () => {
    setBusyAction('render');
    setErrorMsg(null);
    try {
      const res = await postVideoApi<{ ok: true; filename: string; url: string; sizeBytes: number }>(
        '/api/local/video/render',
        { templateId: selectedTemplateId },
      );
      setActiveVideoUrl(`${res.url}?t=${Date.now()}`);
      setActiveVideoName(res.filename);
      onNotify(`✓ Render selesai: ${res.filename} (${formatBytes(res.sizeBytes)})!`);
      await loadState();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal merender video MP4.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const selectedBrandItem = useMemo(
    () => BRAND_MOTION_COMPOSITIONS.find((item) => item.id === selectedBrandPreset) ?? BRAND_MOTION_COMPOSITIONS[0],
    [selectedBrandPreset],
  );

  const handleBrandPropChange = (key: string, value: string | number | boolean) => {
    setBrandPropsById((prev) => ({
      ...prev,
      [selectedBrandPreset]: {
        ...prev[selectedBrandPreset],
        [key]: value,
      },
    }));
    setBrandDirtyById((prev) => ({ ...prev, [selectedBrandPreset]: true }));
  };

  const handleApplyBrandVoMoodPreset = (presetId: BrandVoMoodPresetId) => {
    const found = BRAND_VO_MOOD_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setBrandPropsById((prev) => ({
      ...prev,
      [selectedBrandPreset]: {
        ...prev[selectedBrandPreset],
        voVoice: found.voice,
        voPitch: found.pitch,
        voRate: found.rate,
      },
    }));
    setBrandDirtyById((prev) => ({ ...prev, [selectedBrandPreset]: true }));
  };

  const activeBrandVoMoodId = useMemo<BrandVoMoodPresetId | 'custom'>(() => {
    const match = BRAND_VO_MOOD_PRESETS.find(
      (p) =>
        p.voice === (brandProps.voVoice || 'id-ID-GadisNeural') &&
        p.pitch.toLowerCase() === (brandProps.voPitch || '-4Hz').trim().toLowerCase() &&
        p.rate === (brandProps.voRate || '-7%').trim(),
    );
    return match ? match.id : 'custom';
  }, [brandProps.voVoice, brandProps.voPitch, brandProps.voRate]);

  const handleGenerateBrandVo = async () => {
    setBusyAction('generate-brand-vo');
    setErrorMsg(null);
    setBrandVoStatus(null);
    const compId = selectedBrandPreset;
    const prefix =
      selectedBrandItem?.voPrefix ??
      (compId === 'brand-motion-transform'
        ? 'transform'
        : compId === 'brand-motion-pricing'
          ? 'pricing'
          : 'pov-wa');
    try {
      const res = await postVideoApi<{
        ok: true;
        compositionId: BrandMotionPresetId;
        voice: BrandVoVoiceId;
        pitch: string;
        rate: string;
        files: Record<string, { durationSec?: number | null; cacheBustedPath?: string }>;
        urls: Record<string, string>;
        timings?: Record<string, VoSegmentTiming>;
        brandMotionProps: BrandMotionPropsUnion;
      }>('/api/brand-motion/tts', {
        compositionId: compId,
        voice: brandProps.voVoice || 'id-ID-GadisNeural',
        pitch: brandProps.voPitch || (compId === 'brand-motion-pov-wa' ? '-4Hz' : '-1Hz'),
        rate: brandProps.voRate || (compId === 'brand-motion-pov-wa' ? '-7%' : '+0%'),
        prefix,
        segments: [
          { key: 'act1', text: brandProps.voAct1Text },
          { key: 'act2', text: brandProps.voAct2Text },
          { key: 'act3', text: brandProps.voAct3Text },
          { key: 'act4', text: brandProps.voAct4Text },
        ],
      });
      const mergedProps = {
        ...DEFAULT_BRAND_MOTION_PROPS_BY_ID[compId],
        ...brandProps,
        ...res.brandMotionProps,
        voAct1Url: res.urls?.act1 ?? res.brandMotionProps.voAct1Url,
        voAct2Url: res.urls?.act2 ?? res.brandMotionProps.voAct2Url,
        voAct3Url: res.urls?.act3 ?? res.brandMotionProps.voAct3Url,
        voAct4Url: res.urls?.act4 ?? res.brandMotionProps.voAct4Url,
        voAct1Timing: res.timings?.act1 ?? res.brandMotionProps.voAct1Timing,
        voAct2Timing: res.timings?.act2 ?? res.brandMotionProps.voAct2Timing,
        voAct3Timing: res.timings?.act3 ?? res.brandMotionProps.voAct3Timing,
        voAct4Timing: res.timings?.act4 ?? res.brandMotionProps.voAct4Timing,
      };
      setBrandPropsById((prev) => ({ ...prev, [compId]: mergedProps }));
      setState((prev) =>
        prev
          ? {
              ...prev,
              brandMotionProps: compId === 'brand-motion-pov-wa' ? (mergedProps as MidnightVowPovProps) : prev.brandMotionProps,
              brandMotionPropsById: {
                ...(prev.brandMotionPropsById ?? {}),
                [compId]: mergedProps,
              },
            }
          : prev,
      );
      setBrandDirtyById((prev) => ({ ...prev, [compId]: false }));
      const readyCount = [
        mergedProps.voAct1Url,
        mergedProps.voAct2Url,
        mergedProps.voAct3Url,
        mergedProps.voAct4Url,
      ].filter((u) => Boolean(u && u.trim())).length;
      const voiceLabel = res.voice === 'id-ID-ArdiNeural' ? 'Ardi' : 'Gadis';
      const statusText = `✓ ${readyCount}/4 klip VO ${prefix} (${voiceLabel}, pitch ${res.pitch}, rate ${res.rate}) berhasil digenerate & tersinkron ke Remotion!`;
      setBrandVoStatus(statusText);
      onNotify(statusText);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal generate Voiceover AI Edge-TTS.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveBrandProps = async () => {
    setBusyAction('save-brand-props');
    setErrorMsg(null);
    const compId = selectedBrandPreset;
    try {
      const res = await postVideoApi<{
        ok: true;
        compositionId: BrandMotionPresetId;
        brandMotionProps: BrandMotionPropsUnion;
      }>('/api/local/video/brand-motion-props', {
        ...(brandProps as unknown as Record<string, unknown>),
        compositionId: compId,
      });
      const merged = {
        ...DEFAULT_BRAND_MOTION_PROPS_BY_ID[compId],
        ...res.brandMotionProps,
      };
      setBrandPropsById((prev) => ({ ...prev, [compId]: merged }));
      setState((prev) =>
        prev
          ? {
              ...prev,
              brandMotionProps: compId === 'brand-motion-pov-wa' ? (merged as MidnightVowPovProps) : prev.brandMotionProps,
              brandMotionPropsById: {
                ...(prev.brandMotionPropsById ?? {}),
                [compId]: merged,
              },
            }
          : prev,
      );
      setBrandDirtyById((prev) => ({ ...prev, [compId]: false }));
      const targetJson =
        compId === 'brand-motion-transform'
          ? 'brand-motion-transform-data.json'
          : compId === 'brand-motion-pricing'
            ? 'brand-motion-pricing-data.json'
            : 'brand-motion-data.json';
      onNotify(`✓ Props ${selectedBrandItem?.shortTitle} disimpan ke video-studio/src/${targetJson}!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan props Brand Motion.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetBrandProps = () => {
    const compId = selectedBrandPreset;
    const savedFromState = state?.brandMotionPropsById?.[compId] ?? (compId === 'brand-motion-pov-wa' ? state?.brandMotionProps : undefined);
    setBrandPropsById((prev) => ({
      ...prev,
      [compId]: {
        ...DEFAULT_BRAND_MOTION_PROPS_BY_ID[compId],
        ...(savedFromState ?? {}),
      },
    }));
    setBrandDirtyById((prev) => ({ ...prev, [compId]: false }));
  };

  const handleUploadBrandImage = async (
    slot: 'photo1' | 'photo2' | 'photo3',
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyAction(`upload-${slot}`);
    setErrorMsg(null);
    const compId = selectedBrandPreset;
    try {
      const dataBase64 = await readFileAsBase64(file);
      const res = await postVideoApi<{
        ok: true;
        relativePath: string;
        brandMotionProps: BrandMotionPropsUnion;
        brandImages: BrandImageAssetItem[];
      }>('/api/local/video/upload-brand-image', {
        compositionId: compId,
        slot,
        filename: file.name,
        dataBase64,
      });
      setBrandPropsById((prev) => ({
        ...prev,
        [compId]: {
          ...prev[compId],
          [slot]: res.relativePath,
        },
      }));
      setState((prev) =>
        prev
          ? {
              ...prev,
              brandMotionProps: compId === 'brand-motion-pov-wa' ? (res.brandMotionProps as MidnightVowPovProps) : prev.brandMotionProps,
              brandMotionPropsById: {
                ...(prev.brandMotionPropsById ?? {}),
                [compId]: res.brandMotionProps,
              },
              brandImages: res.brandImages,
            }
          : prev,
      );
      onNotify(`✓ Foto ${slot.toUpperCase()} tersimpan (${res.relativePath})!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah gambar polaroid.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRenderBrandMotion = async () => {
    setBusyAction('render-brand-motion');
    setErrorMsg(null);
    const compId = selectedBrandPreset;
    try {
      const res = await postVideoApi<{ ok: true; filename: string; url: string; sizeBytes: number }>(
        '/api/local/video/render',
        {
          compositionId: compId,
          brandMotionProps: brandProps,
        },
      );
      setActiveVideoUrl(`${res.url}?t=${Date.now()}`);
      setActiveVideoName(res.filename);
      setBrandDirtyById((prev) => ({ ...prev, [compId]: false }));
      onNotify(`✓ Render Brand Motion selesai: ${res.filename} (${formatBytes(res.sizeBytes)})!`);
      await loadState();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal merender Brand Motion MP4.';
      setErrorMsg(msg);
      onNotify(msg, 'err');
    } finally {
      setBusyAction(null);
    }
  };

  const tl = state?.timeline;
  const segs = tl?.segments;
  const activeVn = state?.activeVn;
  const activeBgm = state?.activeBgm;
  const step1Done = Boolean(cachedDemoForTemplate);
  const step2Done = Boolean((activeVn?.exists ?? state?.assets.hasVo) && segs);
  const step3Done = Boolean(state?.studioRunning);
  const step4Done = (state?.renders.length ?? 0) > 0;

  return (
    <div className="ko-ws-stack">
      {/* NAVIGASI 2 TAB KATEGORI KOMPOSISI: KATALOG TEMPLATE VS BRAND MOTION ADS */}
      <nav className="ko-ws-vcat-tabs" aria-label="Kategori Studio Video">
        {VIDEO_CATEGORY_TABS.map((tab) => {
          const isActive = activeCategory === tab.id;
          const count =
            tab.id === 'template-showcase'
              ? TEMPLATE_SHOWCASE_COMPOSITIONS.length
              : BRAND_MOTION_COMPOSITIONS.length;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`ko-ws-vcat-tab${isActive ? ' is-active' : ''}`}
              onClick={() => setActiveCategory(tab.id)}
            >
              <span className="ko-ws-vcat-top">
                <strong>{tab.label}</strong>
                <span className="ko-ws-vcat-pill">
                  {tab.id === 'template-showcase' ? `${count} layout` : `${count} konsep`}
                </span>
              </span>
              <small>{tab.subtitle}</small>
            </button>
          );
        })}
      </nav>

      {activeCategory === 'brand-motion' ? (
        /* ==================== TAB 2: BRAND MOTION ADS ==================== */
        <div className="ko-ws-stack">
          {errorMsg && (
            <div className="ko-ws-callout is-err" role="alert">
              <div className="ko-ws-card-top">
                <strong>Brand Motion Error</strong>
                <button type="button" className="ko-ws-x-mini" onClick={() => setErrorMsg(null)} aria-label="Tutup error">
                  ✕
                </button>
              </div>
              <p>{errorMsg}</p>
            </div>
          )}

          <section className="ko-ws-section">
            <div className="ko-ws-sec-head">
              <h3>Brand Motion Ads · Pustaka Mewah TRUELOVE</h3>
              <button type="button" className="ko-ws-mini-btn" disabled={loadingState} onClick={() => void loadState()}>
                {loadingState ? '…' : '↻ Refresh'}
              </button>
            </div>
            <div className="ko-ws-card">
              <small className="ko-ws-hint">
                Kategori khusus iklan pemasaran brand TRUELOVE dengan palet <b>Deep Midnight Velvet</b> (<code>#09070C</code>), <b>Champagne Gold</b> (<code>#E6C78B</code>), dan <b>Soft Rose Pearl</b> (<code>#F7EAEB</code>) — terpisah penuh dari 6 komposisi Katalog Template.
              </small>
              <div className="ko-ws-brand-list" role="radiogroup" aria-label="Pilihan konsep Brand Motion Ads">
                {BRAND_MOTION_COMPOSITIONS.map((item) => {
                  const selected = item.id === selectedBrandPreset;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`ko-ws-brand-item${selected ? ' is-selected' : ''}`}
                      onClick={() => {
                        setSelectedBrandPreset(item.id);
                        setBrandVoStatus(null);
                      }}
                    >
                      <div className="ko-ws-card-top">
                        <strong>{item.shortTitle}</strong>
                        <span className="ko-ws-status" data-status="approved">
                          {item.badge}
                        </span>
                      </div>
                      <small>{item.description}</small>
                      <small className="ko-ws-brand-meta">
                        ID: <code>{item.compositionId}</code> · {item.durationInFrames ?? 840}f @ {item.fps ?? 30}fps · {item.aspectRatio}
                      </small>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="ko-ws-section">
            <div className="ko-ws-sec-head">
              <h3>Editor Props · {selectedBrandItem?.shortTitle}</h3>
              <small>
                {brandPropsDirty
                  ? '● Belum disimpan'
                  : `✓ Tersinkron ke ${
                      selectedBrandPreset === 'brand-motion-transform'
                        ? 'brand-motion-transform-data.json'
                        : selectedBrandPreset === 'brand-motion-pricing'
                          ? 'brand-motion-pricing-data.json'
                          : 'brand-motion-data.json'
                    }`}
              </small>
            </div>
            <div className="ko-ws-card">
              {(
                [
                  { id: 'hook', fallbackTitle: 'Babak 1 · Hook & Bahan Awal' },
                  { id: 'story', fallbackTitle: 'Babak 2/3 · Konten Utama & Musik' },
                  { id: 'media', fallbackTitle: 'Foto Galeri & Polaroid (URL / Pilih Aset / Upload)' },
                  { id: 'reactions', fallbackTitle: 'Babak 3 · Reaksi Pasangan' },
                  { id: 'cta', fallbackTitle: 'Babak 4 · Brand Lockup TRUELOVE & CTA' },
                ] as const
              ).map((group) => {
                const fields: readonly BrandMotionFieldSchema[] = (
                  selectedBrandItem?.fields ?? MIDNIGHT_VOW_FIELD_SCHEMA
                ).filter((f) => f.group === group.id);
                if (fields.length === 0) return null;
                const groupTitle = selectedBrandItem?.groupTitles?.[group.id] ?? group.fallbackTitle;
                const propsRecord = brandProps as unknown as Record<string, string | number | undefined>;

                return (
                  <div key={group.id} className="ko-ws-brand-group">
                    <div className="ko-ws-brand-group-title">{groupTitle}</div>
                    {fields.map((field) => {
                      const val = String(propsRecord[field.key] ?? '');
                      const inputId = `bm-field-${selectedBrandPreset}-${field.key}`;

                      if (field.type === 'textarea') {
                        return (
                          <div key={field.key} className="ko-ws-field">
                            <label htmlFor={inputId}>{field.label}</label>
                            <textarea
                              id={inputId}
                              rows={2}
                              value={val}
                              placeholder={field.placeholder}
                              onChange={(e) => handleBrandPropChange(field.key, e.target.value)}
                            />
                          </div>
                        );
                      }

                      if (field.type === 'image') {
                        const slot = field.key as 'photo1' | 'photo2' | 'photo3';
                        const brandImages = state?.brandImages ?? [];
                        const isUploading = busyAction === `upload-${slot}`;
                        return (
                          <div key={field.key} className="ko-ws-field ko-ws-brand-img-field">
                            <label htmlFor={inputId}>{field.label}</label>
                            <input
                              id={inputId}
                              type="text"
                              value={val}
                              placeholder={field.placeholder}
                              onChange={(e) => handleBrandPropChange(field.key, e.target.value)}
                            />
                            <div className="ko-ws-brand-img-controls">
                              <select
                                aria-label={`Pilih aset tersimpan untuk ${field.label}`}
                                value={brandImages.some((img) => img.relativePath === val) ? val : ''}
                                onChange={(e) => handleBrandPropChange(field.key, e.target.value)}
                              >
                                <option value="">✨ Ilustrasi Emas-Mawar Bawaan (Kosong)</option>
                                {brandImages.map((img) => (
                                  <option key={img.relativePath} value={img.relativePath}>
                                    🖼 {img.filename} ({formatBytes(img.sizeBytes)})
                                  </option>
                                ))}
                              </select>
                              <label className={`ko-ws-upload-pill${isUploading ? ' is-busy' : ''}`}>
                                {isUploading ? 'Mengunggah…' : '⬆ Upload'}
                                <input
                                  type="file"
                                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                  disabled={busyAction !== null}
                                  onChange={(e) => void handleUploadBrandImage(slot, e)}
                                />
                              </label>
                            </div>
                          </div>
                        );
                      }

                      if (field.type === 'audio') {
                        return (
                          <div key={field.key} className="ko-ws-field">
                            <div className="ko-ws-card-top">
                              <label htmlFor={inputId}>{field.label}</label>
                              {activeBgm?.exists && (
                                <button
                                  type="button"
                                  className="ko-ws-quick-chip"
                                  onClick={() => handleBrandPropChange('audioUrl', activeBgm.relativePath)}
                                >
                                  Pakai BGM Aktif ({activeBgm.relativePath})
                                </button>
                              )}
                            </div>
                            <input
                              id={inputId}
                              type="text"
                              value={val}
                              placeholder={field.placeholder}
                              onChange={(e) => handleBrandPropChange(field.key, e.target.value)}
                            />
                            <small className="ko-ws-hint">
                              Biarkan kosong agar render MP4 tetap 100% aman tanpa audio, atau isi URL / path aset di <code>video-studio/public/</code>.
                            </small>
                          </div>
                        );
                      }

                      return (
                        <div key={field.key} className="ko-ws-field">
                          <label htmlFor={inputId}>{field.label}</label>
                          <input
                            id={inputId}
                            type="text"
                            value={val}
                            placeholder={field.placeholder}
                            onChange={(e) => handleBrandPropChange(field.key, e.target.value)}
                          />
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {/* KONTROL AUTO-CAPTIONS EDITORIAL & VOLUME SOUND EFFECTS (ORGANIC FOLEY) */}
              <div className="ko-ws-brand-group ko-ws-brand-sfx-box">
                <div className="ko-ws-card-top">
                  <span className="ko-ws-brand-group-title">💬 Auto-Captions Editorial (Sinkron VO)</span>
                  <label className="ko-ws-toggle-pill">
                    <input
                      type="checkbox"
                      checked={brandProps.showCaptions !== false}
                      disabled={busyAction !== null}
                      onChange={(e) => handleBrandPropChange('showCaptions', e.target.checked)}
                    />
                    <span>{brandProps.showCaptions !== false ? 'Aktif (bottom: 350px)' : 'Nonaktif'}</span>
                  </label>
                </div>
                <small className="ko-ws-hint">
                  Otomatis memecah naskah VO Babak 1–4 menjadi frasa pendek 3–5 kata dengan pill frosted glass &amp; sorotan kata aktif <b>Champagne Gold</b> (<code>#E6C78B</code>), aman di atas zona bawah TikTok/Reels.
                </small>

                <div className="ko-ws-card-top" style={{ marginTop: 6 }}>
                  <label htmlFor="bm-sfx-volume" className="ko-ws-brand-group-title">
                    🔊 Audio &amp; Organic Foley SFX
                  </label>
                  <span className="ko-ws-status" data-status={(brandProps.sfxVolume ?? 0.45) > 0 ? 'approved' : 'waiting_approval'}>
                    {(brandProps.sfxVolume ?? 0.45) <= 0
                      ? 'Mati (0.00)'
                      : `${(brandProps.sfxVolume ?? 0.45).toFixed(2)} (${Math.round((brandProps.sfxVolume ?? 0.45) * 100)}%)`}
                  </span>
                </div>
                <div className="ko-ws-sfx-slider-row">
                  <input
                    id="bm-sfx-volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={typeof brandProps.sfxVolume === 'number' ? brandProps.sfxVolume : 0.45}
                    disabled={busyAction !== null}
                    onChange={(e) => handleBrandPropChange('sfxVolume', Number.parseFloat(e.target.value))}
                  />
                  <div className="ko-ws-quick-row" aria-label="Preset cepat volume SFX">
                    {[
                      { label: 'Mati (0)', val: 0 },
                      { label: 'Halus (0.30)', val: 0.3 },
                      { label: 'Default (0.45)', val: 0.45 },
                      { label: 'Tegas (0.70)', val: 0.7 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        className={`ko-ws-quick-chip${Math.abs((brandProps.sfxVolume ?? 0.45) - preset.val) < 0.01 ? ' is-active' : ''}`}
                        disabled={busyAction !== null}
                        onClick={() => handleBrandPropChange('sfxVolume', preset.val)}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Daftar 8 File Foley Organik yang Didukung (Prioritas Custom .mp3 -> Fallback .wav) */}
                <div className="ko-ws-foley-box">
                  <div className="ko-ws-card-top">
                    <small>
                      <b>8 Foley Organik</b> · taruh file <code>.mp3</code> sendiri di{' '}
                      <code>video-studio/public/audio/sfx/</code> untuk override otomatis:
                    </small>
                  </div>
                  <ul className="ko-ws-foley-list">
                    {ORGANIC_FOLEY_CATALOG.map((item) => {
                      const statusItem = state?.sfxFiles?.find((s) => s.key === item.key);
                      const isCustomMp3 = Boolean(statusItem?.hasCustomMp3);
                      return (
                        <li key={item.key}>
                          <div className="ko-ws-card-top">
                            <code>{item.label}</code>
                            <span className="ko-ws-foley-badge" data-custom={isCustomMp3 ? '1' : '0'}>
                              {isCustomMp3 ? '★ Custom .mp3' : 'Bawaan .wav'}
                            </span>
                          </div>
                          <small>{item.usage}</small>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* BAGIAN VOICEOVER AI (EDGE-TTS) — 4 BABAK + AUTO-DUCKING */}
              <div className="ko-ws-brand-group ko-ws-brand-vo-box">
                <div className="ko-ws-card-top">
                  <div className="ko-ws-brand-group-title">🎙 Voiceover AI (Edge-TTS) · 4 Babak + Auto-Ducking</div>
                  <span className="ko-ws-status" data-status="approved">
                    {[brandProps.voAct1Url, brandProps.voAct2Url, brandProps.voAct3Url, brandProps.voAct4Url].filter(Boolean).length}/4 MP3 siap
                  </span>
                </div>
                <small className="ko-ws-hint">
                  Suara narasi otomatis diputar di frame{' '}
                  <code>{selectedBrandItem?.voActFrames?.[0] ?? 12}</code>,{' '}
                  <code>{selectedBrandItem?.voActFrames?.[1] ?? 174}</code>,{' '}
                  <code>{selectedBrandItem?.voActFrames?.[2] ?? 435}</code>, dan{' '}
                  <code>{selectedBrandItem?.voActFrames?.[3] ?? 654}</code>. Jika musik latar (<code>audioUrl</code>) diisi, volume musik otomatis diturunkan ke <code>0.22</code> saat narasi berbicara dan naik ke <code>0.60</code> saat jeda.
                </small>

                <div className="ko-ws-field">
                  <label htmlFor="bm-vo-mood">Preset Nada / Mood</label>
                  <select
                    id="bm-vo-mood"
                    value={activeBrandVoMoodId}
                    disabled={busyAction !== null}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v !== 'custom') {
                        handleApplyBrandVoMoodPreset(v as BrandVoMoodPresetId);
                      }
                    }}
                  >
                    {BRAND_VO_MOOD_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                    {activeBrandVoMoodId === 'custom' && (
                      <option value="custom">Kustom (Manual)</option>
                    )}
                  </select>
                </div>

                <div className="ko-ws-field">
                  <label htmlFor="bm-vo-voice">Karakter Suara</label>
                  <select
                    id="bm-vo-voice"
                    value={brandProps.voVoice || 'id-ID-GadisNeural'}
                    disabled={busyAction !== null}
                    onChange={(e) => handleBrandPropChange('voVoice', e.target.value)}
                  >
                    {BRAND_VO_VOICE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ko-ws-form-row">
                  <div className="ko-ws-field">
                    <label htmlFor="bm-vo-pitch">Pitch / Intonasi</label>
                    <input
                      id="bm-vo-pitch"
                      type="text"
                      value={brandProps.voPitch || '-4Hz'}
                      placeholder="-4Hz"
                      disabled={busyAction !== null}
                      onChange={(e) => handleBrandPropChange('voPitch', e.target.value)}
                    />
                  </div>
                  <div className="ko-ws-field">
                    <label htmlFor="bm-vo-rate">Kecepatan Bicara</label>
                    <input
                      id="bm-vo-rate"
                      type="text"
                      value={brandProps.voRate || '-7%'}
                      placeholder="-7%"
                      disabled={busyAction !== null}
                      onChange={(e) => handleBrandPropChange('voRate', e.target.value)}
                    />
                  </div>
                </div>

                <div className="ko-ws-quick-row" aria-label="Preset cepat pitch & kecepatan suara">
                  {BRAND_VO_PITCH_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`ko-ws-quick-chip${brandProps.voPitch === opt.value ? ' is-active' : ''}`}
                      disabled={busyAction !== null}
                      onClick={() => handleBrandPropChange('voPitch', opt.value)}
                    >
                      {opt.value}
                    </button>
                  ))}
                  {BRAND_VO_RATE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`ko-ws-quick-chip${brandProps.voRate === opt.value ? ' is-active' : ''}`}
                      disabled={busyAction !== null}
                      onClick={() => handleBrandPropChange('voRate', opt.value)}
                    >
                      {opt.value}
                    </button>
                  ))}
                </div>

                {(
                  [
                    {
                      actNum: 1,
                      frameLabel: selectedBrandItem?.voActLabels?.[0] ?? 'Frame 12 · Babak 1',
                      textKey: 'voAct1Text' as const,
                      urlKey: 'voAct1Url' as const,
                      durSec: brandProps.voAct1DurationSec,
                      timing: brandProps.voAct1Timing,
                    },
                    {
                      actNum: 2,
                      frameLabel: selectedBrandItem?.voActLabels?.[1] ?? 'Frame 195 · Babak 2',
                      textKey: 'voAct2Text' as const,
                      urlKey: 'voAct2Url' as const,
                      durSec: brandProps.voAct2DurationSec,
                      timing: brandProps.voAct2Timing,
                    },
                    {
                      actNum: 3,
                      frameLabel: selectedBrandItem?.voActLabels?.[2] ?? 'Frame 390 · Babak 3',
                      textKey: 'voAct3Text' as const,
                      urlKey: 'voAct3Url' as const,
                      durSec: brandProps.voAct3DurationSec,
                      timing: brandProps.voAct3Timing,
                    },
                    {
                      actNum: 4,
                      frameLabel: selectedBrandItem?.voActLabels?.[3] ?? 'Frame 645 · Babak 4',
                      textKey: 'voAct4Text' as const,
                      urlKey: 'voAct4Url' as const,
                      durSec: brandProps.voAct4DurationSec,
                      timing: brandProps.voAct4Timing,
                    },
                  ] as const
                ).map((act) => {
                  const audioRel = String(brandProps[act.urlKey] ?? '').trim();
                  const audioSrc = audioRel
                    ? /^https?:\/\//i.test(audioRel)
                      ? audioRel
                      : `/${audioRel.replace(/^\/+/, '')}`
                    : '';
                  const wordCount = act.timing?.words?.length ?? 0;
                  return (
                    <div key={act.textKey} className="ko-ws-field ko-ws-brand-vo-act">
                      <div className="ko-ws-card-top">
                        <label htmlFor={`bm-${act.textKey}`}>Naskah VO Babak {act.actNum}</label>
                        <small>
                          {act.frameLabel}
                          {act.durSec ? ` · ${act.durSec}s` : ''}
                          {wordCount > 0 ? ` · ✓ ${wordCount} kata` : ''}
                        </small>
                      </div>
                      <textarea
                        id={`bm-${act.textKey}`}
                        rows={2}
                        value={brandProps[act.textKey] ?? ''}
                        disabled={busyAction !== null}
                        onChange={(e) => handleBrandPropChange(act.textKey, e.target.value)}
                      />
                      {audioSrc && (
                        <div className="ko-ws-brand-vo-preview">
                          <code>{audioRel.split('?')[0]}</code>
                          <audio controls preload="none" src={audioSrc} />
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="ko-ws-actions">
                  <button
                    type="button"
                    className="is-primary ko-ws-run-btn"
                    disabled={busyAction !== null}
                    onClick={() => void handleGenerateBrandVo()}
                  >
                    {busyAction === 'generate-brand-vo' ? (
                      <>
                        <span className="ko-ws-spin" aria-hidden="true" />
                        Menggenerate 4 Clip Voiceover AI…
                      </>
                    ) : (
                      '🎙 Generate Voiceover AI'
                    )}
                  </button>
                </div>

                {brandVoStatus && (
                  <div className="ko-ws-brand-vo-ok" role="status">
                    {brandVoStatus}
                  </div>
                )}
              </div>

              <div className="ko-ws-palette-box" aria-label="Palet TRUELOVE Brand Motion">
                <div className="ko-ws-card-top">
                  <small>
                    Palet Resmi <b>TRUELOVE Luxury Motion</b>
                  </small>
                  <span className="ko-ws-status" data-status="done">
                    0 framer-motion · {selectedBrandItem?.durationInFrames ?? 840}f
                  </span>
                </div>
                <div className="ko-ws-palette-swatches">
                  <div className="ko-ws-pal-chip">
                    <i style={{ background: '#09070C' }} />
                    <span>Velvet</span>
                    <code>#09070C</code>
                  </div>
                  <div className="ko-ws-pal-chip">
                    <i style={{ background: '#E6C78B' }} />
                    <span>Gold</span>
                    <code>#E6C78B</code>
                  </div>
                  <div className="ko-ws-pal-chip">
                    <i style={{ background: '#C59B48' }} />
                    <span>Antique</span>
                    <code>#C59B48</code>
                  </div>
                  <div className="ko-ws-pal-chip">
                    <i style={{ background: '#F7EAEB' }} />
                    <span>Pearl</span>
                    <code>#F7EAEB</code>
                  </div>
                </div>
              </div>

              <div className="ko-ws-actions">
                <button
                  type="button"
                  className="is-primary ko-ws-run-btn"
                  disabled={busyAction !== null}
                  onClick={() => void handleSaveBrandProps()}
                >
                  {busyAction === 'save-brand-props' ? (
                    <>
                      <span className="ko-ws-spin" aria-hidden="true" />
                      Menyimpan Props…
                    </>
                  ) : brandPropsDirty ? (
                    '💾 Simpan Perubahan Props'
                  ) : (
                    '💾 Simpan Props ke Studio'
                  )}
                </button>
                {brandPropsDirty && (
                  <button
                    type="button"
                    className="is-ghost"
                    disabled={busyAction !== null}
                    onClick={handleResetBrandProps}
                  >
                    Batal
                  </button>
                )}
              </div>

              <div className="ko-ws-actions">
                <button
                  type="button"
                  className="is-antigravity ko-ws-run-btn"
                  disabled={busyAction !== null}
                  onClick={() => void handleOpenStudio()}
                >
                  {busyAction === 'open-studio' ? (
                    <>
                      <span className="ko-ws-spin" aria-hidden="true" />
                      Membuka Remotion Studio…
                    </>
                  ) : (
                    '🎨 Preview di Remotion Studio (3002)'
                  )}
                </button>
                <button
                  type="button"
                  className="is-approve ko-ws-run-btn"
                  disabled={busyAction !== null}
                  onClick={() => void handleRenderBrandMotion()}
                >
                  {busyAction === 'render-brand-motion' ? (
                    <>
                      <span className="ko-ws-spin" aria-hidden="true" />
                      Merender {Math.round((selectedBrandItem?.durationInFrames ?? 840) / 30)}s MP4…
                    </>
                  ) : (
                    '🚀 Render MP4 Brand Motion (.mp4)'
                  )}
                </button>
              </div>

              {/* PREVIEW 9:16 + UNIVERSAL SAFE ZONE OVERLAY (KHUSUS PREVIEW HTML — TIDAK PERNAH IKUT TER-RENDER KE MP4) */}
              <div className="ko-ws-video-player ko-ws-safezone-wrap">
                <div className="ko-ws-card-top">
                  <strong>Preview 9:16 &amp; Universal Safe Zone</strong>
                  <div className="ko-ws-safezone-head-actions">
                    <button
                      type="button"
                      className={`ko-ws-quick-chip${showSafeZoneOverlay ? ' is-active' : ''}`}
                      onClick={() => setShowSafeZoneOverlay((v) => !v)}
                    >
                      {showSafeZoneOverlay
                        ? '🛡 Universal Safe Zone (9:16 + 4:5): ON'
                        : '🛡 Universal Safe Zone (9:16 + 4:5): OFF'}
                    </button>
                    {activeVideoUrl && (
                      <a
                        className="ko-ws-dl-btn"
                        href={activeVideoUrl}
                        download={activeVideoName ?? 'truelove-brand-motion.mp4'}
                      >
                        ⬇ MP4
                      </a>
                    )}
                  </div>
                </div>
                <small className="ko-ws-hint">
                  Margin kiri-kanan simetris <b>120px</b> (Reels, WA Status, TikTok) + bingkai tengah <b>4:5 IG Feed</b>. Hanya overlay preview HTML &amp; <b>100% tidak ikut ter-render</b> ke <code>.mp4</code>.
                </small>

                <div className="ko-ws-safezone-stage">
                  {activeVideoUrl ? (
                    <video controls playsInline preload="metadata" src={activeVideoUrl} />
                  ) : (
                    <div className="ko-ws-safezone-mock">
                      <span className="ko-ws-safezone-mock-tag">{selectedBrandItem?.shortTitle}</span>
                      <div className="ko-ws-safezone-mock-head">{brandProps.hookHeadline}</div>
                      {brandProps.showCaptions !== false && (
                        <div className="ko-ws-safezone-mock-cap">
                          Auto-Caption · <span>bottom: 350px</span>
                        </div>
                      )}
                    </div>
                  )}

                  {showSafeZoneOverlay && (
                    <div className="ko-ws-safezone-overlay" aria-hidden="true">
                      <div className="ko-ws-sz-top">
                        <span>Status Bar &amp; Search · 140px</span>
                      </div>
                      <div className="ko-ws-sz-left">
                        <span>Margin Kiri · 120px</span>
                      </div>
                      <div className="ko-ws-sz-right">
                        <span>Margin Kanan / Aksi · 120px</span>
                      </div>
                      <div className="ko-ws-sz-feed45">
                        <span>4:5 IG Feed · 1080×1350</span>
                      </div>
                      <div className="ko-ws-sz-capline">
                        <span>▲ EditorialCaptionBar (350px)</span>
                      </div>
                      <div className="ko-ws-sz-bottom">
                        <span>Username, Caption &amp; Musik · 330px</span>
                      </div>
                    </div>
                  )}
                </div>
                {activeVideoName && <code className="ko-ws-safezone-file">{activeVideoName}</code>}
              </div>

              {(state?.renders.length ?? 0) > 0 && (
                <div className="ko-ws-render-list">
                  <small>Riwayat Render (outputs/videos/):</small>
                  <ul>
                    {state!.renders.slice(0, 5).map((r) => (
                      <li key={r.filename}>
                        <button
                          type="button"
                          className="is-ghost"
                          onClick={() => {
                            setActiveVideoUrl(r.url);
                            setActiveVideoName(r.filename);
                          }}
                        >
                          ▶ {r.filename} ({formatBytes(r.sizeBytes)})
                        </button>
                        <a href={r.url} download={r.filename}>
                          Download
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>

          <section className="ko-ws-section">
            <div className="ko-ws-sec-head">
              <h3>5 Komponen Motion Kit Aktif</h3>
              <small>video-studio/src/remotion/motion/</small>
            </div>
            <div className="ko-ws-card">
              <ul className="ko-ws-motion-kit-list">
                {MOTION_LIBRARY_COMPONENTS.map((comp) => (
                  <li key={comp.name}>
                    <div className="ko-ws-card-top">
                      <strong>{comp.name}</strong>
                      <span className="ko-ws-status" data-status="approved">
                        ✓ Siap
                      </span>
                    </div>
                    <small>{comp.summary}</small>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      ) : (
        /* ==================== TAB 1: KATALOG TEMPLATE (6 KOMPOSISI LAMA UTUH) ==================== */
        <>
          {/* BANNER PANDUAN ALUR PRODUKSI 4 LANGKAH */}
          <section className="ko-ws-video-guide" aria-label="Panduan alur produksi video">
        <div className="ko-ws-video-guide-head">
          <strong>Alur Produksi Video 9:16 (Audio-First)</strong>
          <small>4 langkah urut</small>
        </div>
        <ol className="ko-ws-video-steps">
          <li className={step1Done ? 'is-done' : undefined}>
            <span>1</span>
            <b>Rekam Demo HP</b>
          </li>
          <li className={step2Done ? 'is-done' : undefined}>
            <span>2</span>
            <b>Upload 1× VN &amp; Sinkronkan Whisper</b>
          </li>
          <li className={step3Done ? 'is-done' : undefined}>
            <span>3</span>
            <b>Cek/Edit di Remotion Editor</b>
          </li>
          <li className={step4Done ? 'is-done' : undefined}>
            <span>4</span>
            <b>Render Video Final MP4</b>
          </li>
        </ol>
      </section>

      {errorMsg && (
        <div className="ko-ws-callout is-err" role="alert">
          <div className="ko-ws-card-top">
            <strong>Studio Video Error</strong>
            <button type="button" className="ko-ws-x-mini" onClick={() => setErrorMsg(null)} aria-label="Tutup error">
              ✕
            </button>
          </div>
          <p>{errorMsg}</p>
        </div>
      )}

      {/* REFERENSI CUE BACAAN 1x VN CEO DARI DOKUMEN ADAM */}
      {handoff && (
        <section className="ko-ws-cue-card" aria-label="Referensi cue bacaan VN dari Adam">
          <div className="ko-ws-card-top">
            <strong>🎙 Referensi Cue Bacaan 1× VN CEO (Adam)</strong>
            {onClearHandoff && (
              <button type="button" className="ko-ws-x-mini" onClick={onClearHandoff} aria-label="Tutup referensi cue">
                ✕
              </button>
            )}
          </div>
          <small className="ko-ws-hint">
            Sumber: <code>{handoff.sourceFilename}</code> — baca 4 segmen berikut dalam 1 rekaman VN utuh, lalu unggah di Langkah 2.
          </small>
          <ol className="ko-ws-cue-list">
            <li>
              <span>1. Hook</span>
              <p>{handoff.cues.hook || '—'}</p>
            </li>
            <li>
              <span>2. Demo</span>
              <p>{handoff.cues.demo || '—'}</p>
            </li>
            <li>
              <span>3. Highlights</span>
              <p>{handoff.cues.highlights || '—'}</p>
            </li>
            <li>
              <span>4. CTA</span>
              <p>{handoff.cues.cta || '—'}</p>
            </li>
          </ol>
        </section>
      )}

      {/* PEMILIH TEMPLATE & TARIK TEKS AGEN */}
      <section className="ko-ws-section">
        <div className="ko-ws-sec-head">
          <h3>Studio Video 9:16 (Audio-First)</h3>
          <button type="button" className="ko-ws-mini-btn" disabled={loadingState} onClick={() => void loadState()}>
            {loadingState ? '…' : '↻ Refresh'}
          </button>
        </div>

        <div className="ko-ws-card">
          <div className="ko-ws-field">
            <label htmlFor="video-template-select">Template TRUELOVE</label>
            <select
              id="video-template-select"
              value={selectedTemplateId}
              disabled={busyAction !== null}
              onChange={(e) => void handleTemplateChange(e.target.value)}
            >
              {groupedTemplates.length === 0 ? (
                <option value={selectedTemplateId}>{selectedTemplateId}</option>
              ) : (
                <>
                  {!selectedTemplateObj && selectedTemplateId && (
                    <option value={selectedTemplateId}>{selectedTemplateId} (dari naskah Adam)</option>
                  )}
                  {groupedTemplates.map(([cat, list]) => (
                    <optgroup key={cat} label={`${formatCategoryLabel(cat)} (${list.length})`}>
                      {list.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.id} — {t.name} ({t.tier === 'premium' ? 'Premium' : 'Standard'})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </>
              )}
            </select>
          </div>

          <div className="ko-ws-field">
            <label htmlFor="video-style-select">Gaya Video / Layout</label>
            <select
              id="video-style-select"
              value={videoStyle}
              disabled={busyAction !== null}
              onChange={(e) => void handleVideoStyleChange(e.target.value as VideoStyleId)}
            >
              {VIDEO_STYLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ko-ws-field">
            <label htmlFor="video-visual-theme">Tema Visual Video</label>
            <select
              id="video-visual-theme"
              value={visualTheme}
              disabled={busyAction !== null}
              onChange={(e) => void handleVisualThemeChange(e.target.value as VisualThemeId)}
            >
              {VISUAL_THEME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ko-ws-form-row">
            <div className="ko-ws-field">
              <label htmlFor="video-subtitle-style">Gaya Subtitle</label>
              <select
                id="video-subtitle-style"
                value={subtitleStyle}
                disabled={busyAction !== null}
                onChange={(e) => {
                  const val = e.target.value as SubtitleStyleId;
                  const lbl = SUBTITLE_STYLE_OPTIONS.find((o) => o.value === val)?.label ?? val;
                  void handleVisualSettingUpdate({ subtitleStyle: val }, `Gaya Subtitle: ${lbl}`);
                }}
              >
                {SUBTITLE_STYLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="ko-ws-field">
              <label htmlFor="video-font-preset">Font Video</label>
              <select
                id="video-font-preset"
                value={fontPreset}
                disabled={busyAction !== null}
                onChange={(e) => {
                  const val = e.target.value as FontPresetId;
                  const lbl = FONT_PRESET_OPTIONS.find((o) => o.value === val)?.label ?? val;
                  void handleVisualSettingUpdate({ fontPreset: val }, `Font Video: ${lbl}`);
                }}
              >
                {FONT_PRESET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ko-ws-form-row">
            <div className="ko-ws-field">
              <label htmlFor="video-subtitle-position">Posisi Subtitle</label>
              <select
                id="video-subtitle-position"
                value={subtitlePosition}
                disabled={busyAction !== null}
                onChange={(e) => {
                  const val = e.target.value as SubtitlePositionId;
                  const lbl = SUBTITLE_POSITION_OPTIONS.find((o) => o.value === val)?.label ?? val;
                  void handleVisualSettingUpdate({ subtitlePosition: val }, `Posisi Subtitle: ${lbl}`);
                }}
              >
                {SUBTITLE_POSITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="ko-ws-field">
              <label htmlFor="video-particle-effect">Efek Partikel Latar</label>
              <select
                id="video-particle-effect"
                value={particleEffect}
                disabled={busyAction !== null}
                onChange={(e) => {
                  const val = e.target.value as ParticleEffectId;
                  const lbl = PARTICLE_EFFECT_OPTIONS.find((o) => o.value === val)?.label ?? val;
                  void handleVisualSettingUpdate({ particleEffect: val }, `Partikel Latar: ${lbl}`);
                }}
              >
                {PARTICLE_EFFECT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ko-ws-field">
            <label htmlFor="video-demo-speed-mode">Kecepatan Klip Demo HP</label>
            <select
              id="video-demo-speed-mode"
              value={demoSpeedMode}
              disabled={busyAction !== null}
              onChange={(e) => {
                const val = e.target.value as DemoSpeedModeId;
                const lbl = DEMO_SPEED_MODE_OPTIONS.find((o) => o.value === val)?.label ?? val;
                void handleVisualSettingUpdate({ demoSpeedMode: val }, `Kecepatan Klip Demo: ${lbl}`);
              }}
            >
              {DEMO_SPEED_MODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {tl?.extractedPalette && (
            <div className="ko-ws-palette-box" aria-label="Palet warna hasil ekstraksi template">
              <div className="ko-ws-card-top">
                <small>
                  Palet Ekstraksi Template ·{' '}
                  <b>{ARCHETYPE_LABELS[tl.extractedPalette.motionArchetype] ?? tl.extractedPalette.motionArchetype}</b>
                </small>
                <span className="ko-ws-status" data-status={tl.extractedPalette.isDark ? 'done' : 'approved'}>
                  {tl.extractedPalette.isDark ? 'Mode Gelap' : 'Mode Terang'}
                </span>
              </div>
              <div className="ko-ws-palette-swatches">
                <div className="ko-ws-pal-chip">
                  <i style={{ background: tl.extractedPalette.bgPrimary }} />
                  <span>Latar</span>
                  <code>{tl.extractedPalette.bgPrimary}</code>
                </div>
                <div className="ko-ws-pal-chip">
                  <i style={{ background: tl.extractedPalette.bgSecondary }} />
                  <span>Kartu</span>
                  <code>{tl.extractedPalette.bgSecondary}</code>
                </div>
                <div className="ko-ws-pal-chip">
                  <i style={{ background: tl.extractedPalette.accentColor }} />
                  <span>Aksen</span>
                  <code>{tl.extractedPalette.accentColor}</code>
                </div>
                <div className="ko-ws-pal-chip">
                  <i style={{ background: tl.extractedPalette.textPrimary }} />
                  <span>Teks</span>
                  <code>{tl.extractedPalette.textPrimary}</code>
                </div>
              </div>
            </div>
          )}

          <div className="ko-ws-actions">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handlePullFromAgent()}
            >
              {busyAction === 'pull-copy' ? 'Menarik teks…' : '✦ Tarik Teks dari Hasil Rivan/Salsa/Adam'}
            </button>
          </div>

          {pulledSourceLabel && (
            <small className="ko-ws-hint">
              Sumber teks aktif: <code>{pulledSourceLabel}</code>
            </small>
          )}
          {tl && (
            <div className="ko-ws-video-copy">
              <div>
                <strong>Hook:</strong> {tl.hookText}
              </div>
              <div>
                <strong>CTA:</strong> {tl.ctaTitle} · <code>{tl.ctaButton}</code>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* LANGKAH 1: VISUAL DEMO HP */}
      <section className="ko-ws-section">
        <div className="ko-ws-sec-head">
          <h3>Langkah 1 — Visual Demo HP</h3>
          <small>390×844 · H.264 30fps</small>
        </div>
        <div className="ko-ws-card">
          <div className="ko-ws-card-top">
            <span className="ko-ws-agent">
              <code>{selectedTemplateId}.mp4</code>
            </span>
            <span className="ko-ws-status" data-status={cachedDemoForTemplate ? 'approved' : 'waiting_approval'}>
              {cachedDemoForTemplate
                ? `✓ Tersedia (${formatBytes(cachedDemoForTemplate.sizeBytes)})`
                : 'Belum direkam'}
            </span>
          </div>
          <p className="ko-ws-summary">
            Playwright membuka <code>/demo/{selectedTemplateId}</code> di viewport HP (390×844), tunggu cover 1.5s, klik tombol pembuka, smooth scroll multi-container + interaksi lanjutan (~13s), lalu menimpa otomatis ke <code>video-studio/public/assets/demos/{selectedTemplateId}.mp4</code>.
          </p>
          <div className="ko-ws-actions">
            <button
              type="button"
              className="is-primary ko-ws-run-btn"
              disabled={busyAction !== null}
              onClick={() => void handleCaptureDemo()}
            >
              {busyAction === 'capture' ? (
                <>
                  <span className="ko-ws-spin" aria-hidden="true" />
                  Merekam Demo HP (~15 detik)…
                </>
              ) : (
                '🎬 Rekam Demo HP Otomatis'
              )}
            </button>
          </div>
        </div>
      </section>

      {/* LANGKAH 2: AUDIO-FIRST (SUARA AI EDGE-TTS ATAU 1x VN MANUAL + WHISPER LOKAL) */}
      <section className="ko-ws-section">
        <div className="ko-ws-sec-head">
          <h3>Langkah 2 — Audio-First (Suara AI / VN)</h3>
          <small>Edge-TTS ID · Whisper Lokal</small>
        </div>
        <div className="ko-ws-card">
          {/* 4 KOTAK NASKAH LISAN EDITABLE (UNTUK SUARA AI & ANCHOR ALIGNMENT) */}
          <div className="ko-ws-script-box">
            <div className="ko-ws-card-top">
              <strong>Naskah 4 Adegan (Input Suara AI &amp; Ejaan Subtitle)</strong>
              {scriptDirty && (
                <span className="ko-ws-status" data-status="waiting_approval">
                  Belum disimpan
                </span>
              )}
            </div>
            <small className="ko-ws-hint">
              Naskah ini langsung dibacakan oleh <b>Suara AI Native Indonesia</b> (dengan normalisasi pelafalan otomatis) maupun dipakai untuk <b>Anchor Alignment</b> bila mengunggah VN manual.
            </small>
            <div className="ko-ws-script-grid">
              <div className="ko-ws-field">
                <label htmlFor="script-seg-hook">1. [HOOK]</label>
                <textarea
                  id="script-seg-hook"
                  rows={2}
                  disabled={busyAction !== null}
                  placeholder="Kalimat pembuka 3 detik (mis. Bosen kasih kado anniversary yang gitu-gitu aja?)…"
                  value={scriptSegments.hook}
                  onChange={(e) => handleScriptSegmentChange('hook', e.target.value)}
                />
              </div>
              <div className="ko-ws-field">
                <label htmlFor="script-seg-demo">2. [DEMO]</label>
                <textarea
                  id="script-seg-demo"
                  rows={2}
                  disabled={busyAction !== null}
                  placeholder="Narasi saat mockup HP menunjukkan interaksi template (mis. Ini tema The Cinema of Us di TRUELOVE…)…"
                  value={scriptSegments.demo}
                  onChange={(e) => handleScriptSegmentChange('demo', e.target.value)}
                />
              </div>
              <div className="ko-ws-field">
                <label htmlFor="script-seg-highlights">3. [HIGHLIGHTS]</label>
                <textarea
                  id="script-seg-highlights"
                  rows={2}
                  disabled={busyAction !== null}
                  placeholder="Narasi 3 keunggulan utama (link privat, musik otomatis, harga mulai Rp15.000)…"
                  value={scriptSegments.highlights}
                  onChange={(e) => handleScriptSegmentChange('highlights', e.target.value)}
                />
              </div>
              <div className="ko-ws-field">
                <label htmlFor="script-seg-cta">4. [CTA]</label>
                <textarea
                  id="script-seg-cta"
                  rows={2}
                  disabled={busyAction !== null}
                  placeholder="Ajakan penutup (mis. Cek 47+ tema lainnya di link bio TRUELOVE sekarang!)…"
                  value={scriptSegments.cta}
                  onChange={(e) => handleScriptSegmentChange('cta', e.target.value)}
                />
              </div>
            </div>
            {scriptDirty && (
              <div className="ko-ws-actions">
                <button
                  type="button"
                  className="is-approve"
                  disabled={busyAction !== null}
                  onClick={() => void handleSaveScriptSegments()}
                >
                  {busyAction === 'save-script' ? 'Menyimpan…' : '💾 Simpan Naskah 4 Adegan'}
                </button>
              </div>
            )}
          </div>

          {/* KONTROL UTAMA: GENERATE SUARA AI (EDGE-TTS NATIVE INDONESIA, 2 DETIK) */}
          <div className="ko-ws-voice-clone-box">
            <div className="ko-ws-field">
              <label htmlFor="video-voice-profile">Karakter Suara AI</label>
              <select
                id="video-voice-profile"
                value={voiceProfile}
                disabled={busyAction !== null}
                onChange={(e) => setVoiceProfile(e.target.value as VoiceProfileSelection)}
              >
                {VOICE_PROFILE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="ko-ws-actions">
              <button
                type="button"
                className="is-primary ko-ws-run-btn"
                disabled={busyAction !== null}
                onClick={() => void handleGenerateCloneVn()}
              >
                {busyAction === 'clone-vn' ? (
                  <>
                    <span className="ko-ws-spin" aria-hidden="true" />
                    Generating Suara AI &amp; Subtitle…
                  </>
                ) : (
                  '🎙 Generate Suara AI (2 Detik)'
                )}
              </button>
            </div>
            <small className="ko-ws-hint">
              Menggunakan <code>edge-tts</code> (Ardi &amp; Gadis Neural Bahasa Indonesia), menyusun 4 segmen eksak + jeda 0.35s dan subtitle frasa seimbang bebas kata dobel — siap langsung diedit di Quick-Edit Subtitle.
            </small>
          </div>

          {/* OPSI CADANGAN: UPLOAD VN MANUAL & BGM OPSIONAL */}
          <div className="ko-ws-form-row">
            <div className="ko-ws-field">
              <label htmlFor="video-vn-upload">Cadangan: Upload VN Manual (.m4a / .mp3 / .wav)</label>
              <input
                id="video-vn-upload"
                type="file"
                accept=".m4a,.mp3,.wav,.ogg,.aac,.webm,audio/*"
                disabled={busyAction !== null}
                onChange={(e) => void handleUploadAudio('vn', e)}
              />
              {busyAction === 'upload-vn' ? (
                <div className="ko-ws-upload-status is-loading" role="status" aria-live="polite">
                  <span className="ko-ws-spin is-dark" aria-hidden="true" />
                  <span>Mengunggah VN…</span>
                </div>
              ) : activeVn?.exists ? (
                <div className="ko-ws-upload-status is-ok">
                  <strong>VN Aktif:</strong> {activeVn.originalName}
                  <span>
                    <code>{activeVn.relativePath}</code> · {formatBytes(activeVn.sizeBytes)} ✓
                  </span>
                </div>
              ) : (
                <div className="ko-ws-upload-status is-empty">
                  VN Aktif: belum ada file di <code>video-studio/public/assets/</code>
                </div>
              )}
            </div>
            <div className="ko-ws-field">
              <label htmlFor="video-bgm-upload">File BGM Opsional (.mp3 / .m4a / .wav)</label>
              <input
                id="video-bgm-upload"
                type="file"
                accept=".mp3,.wav,.m4a,.ogg,.aac,audio/*"
                disabled={busyAction !== null}
                onChange={(e) => void handleUploadAudio('bgm', e)}
              />
              {busyAction === 'upload-bgm' ? (
                <div className="ko-ws-upload-status is-loading" role="status" aria-live="polite">
                  <span className="ko-ws-spin is-dark" aria-hidden="true" />
                  <span>Mengunggah BGM…</span>
                </div>
              ) : activeBgm?.exists ? (
                <div className="ko-ws-upload-status is-ok">
                  <strong>BGM Aktif:</strong> {activeBgm.originalName}
                  <span>
                    <code>{activeBgm.relativePath}</code> · {formatBytes(activeBgm.sizeBytes)} ✓
                  </span>
                </div>
              ) : (
                <div className="ko-ws-upload-status is-empty">BGM Aktif: tanpa BGM</div>
              )}
            </div>
          </div>

          <div className="ko-ws-actions">
            <button
              type="button"
              className="ko-ws-run-btn"
              disabled={busyAction !== null}
              onClick={() => void handleSyncVn()}
            >
              {busyAction === 'sync-vn' ? (
                <>
                  <span className="ko-ws-spin is-dark" aria-hidden="true" />
                  Menyinkronkan VN (Whisper Lokal)…
                </>
              ) : (
                '🎙 Sinkronkan 1× VN (Whisper Lokal)'
              )}
            </button>
          </div>

          {(segs || editableSubtitles.length > 0) && tl && (
            <div className="ko-ws-video-sync-box">
              {segs && (
                <>
                  <div className="ko-ws-card-top">
                    <strong>Timeline 4 Adegan ({tl.durationInSeconds}s · Demo {tl.demoPlaybackRate}×)</strong>
                    <small>VN {tl.voDurationSec}s + CTA 1.2s</small>
                  </div>
                  <div className="ko-ws-seg-grid">
                    <div>
                      <span>1. Hook</span>
                      <b>
                        {segs.hook.startSec}s–{segs.hook.endSec}s
                      </b>
                    </div>
                    <div>
                      <span>2. Demo HP</span>
                      <b>
                        {segs.demo.startSec}s–{segs.demo.endSec}s
                      </b>
                    </div>
                    <div>
                      <span>3. Keunggulan</span>
                      <b>
                        {segs.highlights.startSec}s–{segs.highlights.endSec}s
                      </b>
                    </div>
                    <div>
                      <span>4. CTA</span>
                      <b>
                        {segs.cta.startSec}s–{segs.cta.endSec}s
                      </b>
                    </div>
                  </div>
                </>
              )}

              {editableSubtitles.length > 0 && (
                <div className="ko-ws-sub-editor">
                  <div className="ko-ws-card-top">
                    <small>
                      Quick-Edit Subtitle ({editableSubtitles.length} baris · klik teks untuk edit ejaan Suara AI / VN):
                    </small>
                    {subtitlesDirty && <span className="ko-ws-status" data-status="waiting_approval">Belum disimpan</span>}
                  </div>
                  <ul className="ko-ws-sub-edit-list">
                    {editableSubtitles.map((cue, idx) => (
                      <li key={`${idx}-${cue.startMs ?? cue.startSec}`}>
                        <code>
                          {cue.startSec.toFixed(2)}–{cue.endSec.toFixed(2)}s
                        </code>
                        <input
                          type="text"
                          value={cue.text}
                          disabled={busyAction !== null}
                          aria-label={`Subtitle baris ${idx + 1} (${cue.startSec.toFixed(2)}s sampai ${cue.endSec.toFixed(2)}s)`}
                          onChange={(e) => handleSubtitleTextChange(idx, e.target.value)}
                        />
                      </li>
                    ))}
                  </ul>
                  <div className="ko-ws-actions">
                    <button
                      type="button"
                      className="is-approve ko-ws-run-btn"
                      disabled={busyAction !== null || !subtitlesDirty}
                      onClick={() => void handleSaveSubtitles()}
                    >
                      {busyAction === 'save-subtitles' ? (
                        <>
                          <span className="ko-ws-spin" aria-hidden="true" />
                          Menyimpan Subtitle…
                        </>
                      ) : (
                        '💾 Simpan Perubahan Subtitle'
                      )}
                    </button>
                    {subtitlesDirty && (
                      <button
                        type="button"
                        className="is-ghost"
                        disabled={busyAction !== null}
                        onClick={handleResetSubtitles}
                      >
                        Batal
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* LANGKAH 3: EDIT DI REMOTION EDITOR & RENDER MP4 */}
      <section className="ko-ws-section">
        <div className="ko-ws-sec-head">
          <h3>Langkah 3 — Edit &amp; Render MP4</h3>
          <small>{state?.studioRunning ? '● Port 3002 aktif' : 'Port 3002 siaga'}</small>
        </div>
        <div className="ko-ws-card">
          <div className="ko-ws-actions">
            <button
              type="button"
              className="is-antigravity ko-ws-run-btn"
              disabled={busyAction !== null}
              onClick={() => void handleOpenStudio()}
            >
              {busyAction === 'open-studio' ? (
                <>
                  <span className="ko-ws-spin" aria-hidden="true" />
                  Menyalakan Remotion Studio…
                </>
              ) : (
                '🎨 Buka Remotion Editor (localhost:3002)'
              )}
            </button>
            <button
              type="button"
              className="is-approve ko-ws-run-btn"
              disabled={busyAction !== null}
              onClick={() => void handleRenderVideo()}
            >
              {busyAction === 'render' ? (
                <>
                  <span className="ko-ws-spin" aria-hidden="true" />
                  Merender MP4 Final…
                </>
              ) : (
                '🚀 Render Video Final (.mp4)'
              )}
            </button>
          </div>

          {activeVideoUrl && (
            <div className="ko-ws-video-player">
              <div className="ko-ws-card-top">
                <code>{activeVideoName}</code>
                <a className="ko-ws-dl-btn" href={activeVideoUrl} download={activeVideoName ?? 'truelove-video.mp4'}>
                  ⬇ Download MP4
                </a>
              </div>
              <video controls playsInline preload="metadata" src={activeVideoUrl} />
            </div>
          )}

          {(state?.renders.length ?? 0) > 0 && (
            <div className="ko-ws-render-list">
              <small>Riwayat Render (outputs/videos/):</small>
              <ul>
                {state!.renders.slice(0, 5).map((r) => (
                  <li key={r.filename}>
                    <button
                      type="button"
                      className="is-ghost"
                      onClick={() => {
                        setActiveVideoUrl(r.url);
                        setActiveVideoName(r.filename);
                      }}
                    >
                      ▶ {r.filename} ({formatBytes(r.sizeBytes)})
                    </button>
                    <a href={r.url} download={r.filename}>
                      Download
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
        </>
      )}
    </div>
  );
}
