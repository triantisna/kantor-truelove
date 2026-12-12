import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ORGANIC_SFX_KEYS, syncSfxManifest } from './generate-sfx.mjs';

const SAFE_ID_RE = /^[a-z0-9][a-z0-9-]{1,40}$/i;
const SAFE_VIDEO_FILENAME_RE = /^[a-z0-9][a-z0-9._-]{1,120}\.mp4$/i;
const SAFE_VO_FILENAME_RE = /^[a-z0-9][a-z0-9._-]{1,120}\.mp3$/i;
const VALID_BRAND_VO_VOICES = new Set(['id-ID-GadisNeural', 'id-ID-ArdiNeural']);
const SAFE_VO_RATE_RE = /^[+-]\d{1,2}%$/;
const SAFE_VO_PITCH_RE = /^[+-]?\d{1,2}Hz$/i;
const ALLOWED_AUDIO_EXTS = new Set(['.m4a', '.mp3', '.wav', '.ogg', '.aac', '.webm']);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024;
const MIME_TO_IMAGE_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
const VALID_BRAND_PHOTO_SLOTS = new Set(['photo1', 'photo2', 'photo3']);

export const DEFAULT_BRAND_MOTION_PROPS = {
  senderName: 'Dimas',
  recipientName: 'Nadia',
  customSlug: 'truelove.id/w/dimas-nadia',
  notifMessage: 'Aku bikin sesuatu khusus buat kamu. Buka ya 🤍',
  hookHeadline: 'Satu link yang bikin dia nggak bisa tidur.',
  letterQuote:
    'Terima kasih sudah jadi rumah paling hangat selama ini. Setiap detik bersamamu selalu ingin aku simpan selamanya.',
  milestoneBadge: '730 Hari Bersama',
  songTitle: 'Penjaga Hati — Nadhif Basalamah',
  audioUrl: '',
  sfxVolume: 0.45,
  showCaptions: true,
  photo1: '',
  photo2: '',
  photo3: '',
  replyBubble1: 'Ya ampun kamu bikin ini sendiri?? 😭🤍',
  replyBubble2: 'Lagunya pas banget, aku sampai baca ulang berkali-kali…',
  replyBubble3: 'Ini kado paling niat yang pernah aku terima 🥹✨',
  ctaHeadline: 'Cukup kirim foto & cerita, kami rakit jadi kenangan.',
  ctaSubtext: 'Terima beres dalam hitungan jam • truelove.id',
  voVoice: 'id-ID-GadisNeural',
  voPitch: '-4Hz',
  voRate: '-7%',
  voAct1Text: 'Bayangin... pas jam dua belas malam, dia dapat satu link rahasia dari kamu.',
  voAct2Text:
    'Pas link-nya dibuka... lagu favorit kalian langsung mengalun pelan. Ada surat dari kamu, dan foto-foto kenangan kalian berdua.',
  voAct3Text:
    'Bukan cuma chat biasa... tapi kejutan kecil yang bikin dia senyum, bahkan terharu pas bacanya.',
  voAct4Text:
    'Kamu cukup kirim foto sama ceritanya aja... sisanya, biar kami yang rakit jadi hadiah spesial. Yuk, buat sekarang di TRUELOVE.',
  voAct1Url: 'audio/vo/pov-wa-act1.mp3',
  voAct2Url: 'audio/vo/pov-wa-act2.mp3',
  voAct3Url: 'audio/vo/pov-wa-act3.mp3',
  voAct4Url: 'audio/vo/pov-wa-act4.mp3',
  voAct1DurationSec: 4.5,
  voAct2DurationSec: 6.8,
  voAct3DurationSec: 5.8,
  voAct4DurationSec: 5.6,
};

export const DEFAULT_RAW_TO_LUXURY_PROPS = {
  hookHeadline: 'Nggak bisa koding? Tetap bisa kasih hadiah mewah.',
  rawNoteSnippet: 'Ketemu pertama kali di kopi sudut kota, 2 tahun lalu...',
  customSlug: 'truelove.id/w/nadia-2tahun',
  websiteTitle: 'Dua Tahun Bersamamu',
  milestoneBadge: '730 Hari Bersama',
  letterQuote:
    'Terima kasih sudah selalu ada di setiap tawa dan lelahku. Semoga halaman kecil ini selalu mengingatkan betapa berharganya kamu.',
  songTitle: 'Nadhif Basalamah - Penjaga Hati',
  photo1: '',
  photo2: '',
  photo3: '',
  ctaHeadline: 'Kirim foto & ceritamu hari ini, jadi dalam hitungan jam.',
  ctaSubtext: 'Pesan sekarang via WhatsApp • truelove.id',
  audioUrl: '',
  sfxVolume: 0.45,
  showCaptions: true,
  voVoice: 'id-ID-GadisNeural',
  voPitch: '-1Hz',
  voRate: '+0%',
  voAct1Text:
    'Mau kasih hadiah yang beda, tapi nggak jago desain atau koding? Tenang... kamu nggak perlu bikin dari nol.',
  voAct2Text:
    'Kamu cukup kirim foto dari galeri, catatan cerita singkat, sama judul lagu favorit kalian.',
  voAct3Text:
    'Dalam hitungan jam, semuanya kami rakit jadi website interaktif eksklusif... lengkap dengan musik dan link khusus nama kalian.',
  voAct4Text:
    'Nggak perlu ribet, tinggal kirim bahannya dan biarkan dia terharu. Yuk, pesan sekarang di TRUELOVE.',
  voAct1Url: 'audio/vo/transform-act1.mp3',
  voAct2Url: 'audio/vo/transform-act2.mp3',
  voAct3Url: 'audio/vo/transform-act3.mp3',
  voAct4Url: 'audio/vo/transform-act4.mp3',
  voAct1DurationSec: 5.5,
  voAct2DurationSec: 5.6,
  voAct3DurationSec: 7.6,
  voAct4DurationSec: 5.8,
};

export const DEFAULT_PRICING_FLOW_PROPS = {
  hookHeadline: 'Bikin hadiah website di TRUELOVE? Mulai Rp15 ribuan.',
  customSlug: 'truelove.id/w/nadia-2tahun',
  ctaHeadline: 'Pilih paketmu sekarang dan buat dia terharu.',
  ctaSubtext: 'Order cepat via WhatsApp • truelove.id',
  audioUrl: '',
  sfxVolume: 0.45,
  showCaptions: true,
  pkgBasicName: 'Template',
  pkgBasicPrice: 'Rp15.000',
  pkgBasicMeta: 'Aktif 2 bulan · Custom nama + foto',
  pkgTextName: 'Template + Teks',
  pkgTextPrice: 'Rp25.000',
  pkgTextMeta: 'Aktif 2 bulan · Nama + foto + custom teks',
  pkgMusicName: 'Template + Music',
  pkgMusicPrice: 'Rp25.000',
  pkgMusicMeta: 'Aktif 2 bulan · Nama + foto + 1 musik',
  pkgMurahName: 'Paket Murah',
  pkgMurahPrice: 'Rp30.000',
  pkgMurahMeta: 'Aktif 6 bulan · Nama + foto + custom teks + 1 musik',
  pkgEffortName: 'Paket Effort',
  pkgEffortPrice: 'Rp99.000',
  pkgEffortMeta:
    'Semua fitur + custom theme, custom copy, custom music, & penyesuaian layout/interaksi',
  addonLabel: 'Add-on Desain Premium: +Rp20.000',
  addonDesc: 'Berlaku untuk semua template dengan tier Premium',
  voVoice: 'id-ID-GadisNeural',
  voPitch: '-1Hz',
  voRate: '+0%',
  voAct1Text:
    'Penasaran cara pesan website hadiah di TRUELOVE dan harganya? Sini aku spill.',
  voAct2Text:
    'Pertama, pilih template sesuai momenmu. Kedua, isi form buat kirim foto, cerita, dan lagu. Ketiga, link custom langsung jadi.',
  voAct3Text:
    'Harganya? Mulai lima belas ribu buat Template dasar, dua puluh lima ribu tambah teks atau musik, sampai Paket Murah tiga puluh ribu yang sudah lengkap. Mau full custom? Ada Paket Effort sembilan puluh sembilan ribu, dan add-on desain premium cuma tambah dua puluh ribu.',
  voAct4Text:
    'Nggak perlu jago koding, tinggal terima beres. Yuk, pesan sekarang di TRUELOVE.',
  voAct1Url: 'audio/vo/pricing-act1.mp3',
  voAct2Url: 'audio/vo/pricing-act2.mp3',
  voAct3Url: 'audio/vo/pricing-act3.mp3',
  voAct4Url: 'audio/vo/pricing-act4.mp3',
  voAct1DurationSec: 5.2,
  voAct2DurationSec: 8.6,
  voAct3DurationSec: 14.2,
  voAct4DurationSec: 5.0,
};

const VALID_BRAND_MOTION_COMPOSITION_IDS = new Set([
  'brand-motion-pov-wa',
  'brand-motion-transform',
  'brand-motion-pricing',
]);

function normalizeBrandMotionCompId(raw) {
  const clean = String(raw ?? '').trim();
  return VALID_BRAND_MOTION_COMPOSITION_IDS.has(clean) ? clean : 'brand-motion-pov-wa';
}
const STUDIO_PORT = 3002;
const STUDIO_URL = `http://localhost:${STUDIO_PORT}`;
const MAX_AUDIO_UPLOAD_BYTES = 50 * 1024 * 1024;
const MIME_TO_AUDIO_EXT = {
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/m4a': '.m4a',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/wave': '.wav',
  'audio/ogg': '.ogg',
  'audio/aac': '.aac',
  'audio/webm': '.webm',
};

const MIN_VALID_VOICE_REF_BYTES = 1024;

export function resolveAudioExtension(fileName = '', mimeType = '') {
  const fromName = path.extname(String(fileName ?? '').trim()).toLowerCase();
  if (ALLOWED_AUDIO_EXTS.has(fromName)) {
    return fromName;
  }
  const normalizedMime = String(mimeType ?? '').toLowerCase().trim().split(';')[0].trim();
  if (normalizedMime && MIME_TO_AUDIO_EXT[normalizedMime]) {
    return MIME_TO_AUDIO_EXT[normalizedMime];
  }
  return '.m4a';
}

const VALID_VISUAL_THEMES = new Set([
  'auto',
  'cinema-velvet',
  'starlight-vow',
  'warm-letter',
  'playful-polaroid',
  'minimal-luxury',
]);

const VALID_VIDEO_STYLES = new Set([
  'fullbleed-instant',
  'bento-camera-pan',
  'story-chat-reaction',
  'classic-4step',
  'product-tilt',
  'kinetic-split',
]);

const LEGACY_VIDEO_STYLE_MAP = {
  'showcase-classic': 'classic-4step',
  'chat-pov': 'story-chat-reaction',
};

function normalizeVideoStyleValue(raw) {
  const key = String(raw ?? '').trim();
  if (key in LEGACY_VIDEO_STYLE_MAP) return LEGACY_VIDEO_STYLE_MAP[key];
  return VALID_VIDEO_STYLES.has(key) ? key : null;
}

const VALID_FONT_PRESETS = new Set(['montserrat', 'jakarta', 'playfair', 'caveat']);
const VALID_SUBTITLE_STYLES = new Set(['capcut-pop', 'karaoke-pill', 'smooth-rise', 'editorial-serif']);
const VALID_SUBTITLE_POSITIONS = new Set(['bottom-safe', 'center-dynamic']);
const VALID_PARTICLE_EFFECTS = new Set(['auto', 'petals', 'gold-dust', 'stars', 'confetti', 'none']);
const VALID_DEMO_SPEED_MODES = new Set(['natural-1x', 'smart-fit']);
const VALID_VOICE_REF_PROFILES = new Set(['intim', 'antusias']);
const VALID_TTS_PROFILES = new Set(['pria-intim', 'pria-antusias', 'wanita-intim', 'wanita-antusias']);
const LEGACY_TTS_PROFILE_MAP = {
  intim: 'pria-intim',
  antusias: 'pria-antusias',
};
const TTS_PROFILE_META = {
  'pria-intim': { label: 'Pria Hangat & Intim (Ardi)', voice: 'id-ID-ArdiNeural' },
  'pria-antusias': { label: 'Pria Antusias & Ceria (Ardi)', voice: 'id-ID-ArdiNeural' },
  'wanita-intim': { label: 'Wanita Lembut & Intim (Gadis)', voice: 'id-ID-GadisNeural' },
  'wanita-antusias': { label: 'Wanita Antusias & Ceria (Gadis)', voice: 'id-ID-GadisNeural' },
};
const CALM_CREATIVE_ANGLES = new Set(['pov-confession', 'nostalgia-story']);

const DEFAULT_VOICE_REFS = {
  intim: {
    file: 'ref-intim.wav',
    label: 'Nada Hangat & Intim',
    refText:
      'Jujur ya, kadang hal paling sederhana itu justru yang paling susah dilupain. Kayak lagu favorit yang tiba-tiba muter, atau pesan singkat yang bikin senyum sendiri seharian.',
  },
  antusias: {
    file: 'ref-antusias.wav',
    label: 'Nada Antusias & Ceria',
    refText:
      'Serius deh, daripada bingung cari kado yang ujungnya cuma ditaruh di lemari, mending kasih sesuatu yang bisa langsung dibuka dari HP dan bikin dia senyum pas lihat isinya!',
  },
};

function normalizeDemoSpeedModeValue(raw) {
  const key = String(raw ?? '').trim();
  return VALID_DEMO_SPEED_MODES.has(key) ? key : null;
}

/** Hitung playbackRate klip demo aman (>= 1.0x, maks 1.3x di smart-fit, tidak pernah slow-motion) */
function computeSafeDemoPlaybackRate(demoSpeedMode, demoClipDurationSec, demoSegSec) {
  if (demoSpeedMode !== 'smart-fit') return 1;
  const clipSec = Number.isFinite(Number(demoClipDurationSec)) && Number(demoClipDurationSec) > 0.5 ? Number(demoClipDurationSec) : 16;
  const targetSec = Math.max(1.5, Number.isFinite(Number(demoSegSec)) ? Number(demoSegSec) : 10);
  return round2(clamp(clipSec / targetSec, 1.0, 1.3));
}

export const DEFAULT_TIMELINE_DATA = {
  durationInSeconds: 23.2,
  ctaTailSec: 1.2,
  hookText: 'Bosen kasih kado anniversary yang gitu-gitu aja?',
  templateTitle: 'The Cinema of Us',
  templateCode: 'anniversary-04',
  coupleNames: 'Dimas & Nadia',
  anniversaryLabel: '2 Tahun Bersama',
  highlights: ['Link Privat Khusus Berdua', 'Bisa Putar Lagu Favorit', 'Mulai Rp15.000'],
  ctaTitle: 'Hadiah Digital yang Nggak Pernah Basi',
  ctaButton: 'Cek 47+ Tema di Bio',
  demoVideoFile: 'assets/demo-anniversary-04.mp4',
  demoPlaybackRate: 1,
  demoClipDurationSec: 16,
  demoSpeedMode: 'natural-1x',
  bgmFile: 'assets/bgm.mp3',
  bgmVolume: 0.35,
  voFile: 'assets/vo.mp3',
  voVolume: 1,
  voStartSec: 0,
  voDurationSec: 22,
  videoStyle: 'fullbleed-instant',
  visualTheme: 'auto',
  fontPreset: 'montserrat',
  subtitleStyle: 'capcut-pop',
  subtitlePosition: 'bottom-safe',
  particleEffect: 'auto',
  extractedPalette: {
    bgPrimary: '#0D070A',
    bgSecondary: '#2A0E17',
    accentColor: '#D4AF37',
    textPrimary: '#FAF6F0',
    textMuted: '#D9CFC3',
    isDark: true,
    motionArchetype: 'cinema-velvet',
    source: 'default',
  },
  scriptSegments: {
    hook: '',
    demo: '',
    highlights: '',
    cta: '',
  },
  segments: {
    hook: { startSec: 0, endSec: 3.6 },
    demo: { startSec: 3.6, endSec: 14.2 },
    highlights: { startSec: 14.2, endSec: 19.4 },
    cta: { startSec: 19.4, endSec: 23.2 },
  },
  words: [],
  subtitles: [],
};

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function round2(n) {
  return Number(Number(n).toFixed(2));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assertInsideDir(baseDir, candidatePath) {
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, candidatePath);
  const rel = path.relative(base, resolved);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw httpError(403, 'Akses path di luar folder yang diizinkan ditolak.');
  }
  return resolved;
}

function studioPaths(rootDir) {
  const studioDir = path.resolve(rootDir, 'video-studio');
  const publicDir = path.join(studioDir, 'public');
  const assetsDir = path.join(publicDir, 'assets');
  const demosDir = path.join(assetsDir, 'demos');
  const brandImagesDir = path.join(assetsDir, 'brand-motion');
  const brandVoDir = path.join(publicDir, 'audio', 'vo');
  const brandSfxDir = path.join(publicDir, 'audio', 'sfx');
  const sfxManifestPath = path.join(studioDir, 'src/remotion/motion/sfx-manifest.json');
  const voiceRefsDir = path.join(assetsDir, 'voice-refs');
  const voiceRefsConfigPath = path.join(voiceRefsDir, 'voice-refs.json');
  const timelinePath = path.join(studioDir, 'src/timeline-data.json');
  const brandMotionPath = path.join(studioDir, 'src/brand-motion-data.json');
  const brandTransformPath = path.join(studioDir, 'src/brand-motion-transform-data.json');
  const brandPricingPath = path.join(studioDir, 'src/brand-motion-pricing-data.json');
  const rendersDir = path.resolve(rootDir, 'outputs/videos');
  return {
    studioDir,
    publicDir,
    assetsDir,
    demosDir,
    brandImagesDir,
    brandVoDir,
    brandSfxDir,
    sfxManifestPath,
    voiceRefsDir,
    voiceRefsConfigPath,
    timelinePath,
    brandMotionPath,
    brandTransformPath,
    brandPricingPath,
    rendersDir,
  };
}

function resolveBrandMotionTarget(rootDir, compositionId = 'brand-motion-pov-wa') {
  const id = normalizeBrandMotionCompId(compositionId);
  const paths = studioPaths(rootDir);
  if (id === 'brand-motion-transform') {
    return {
      compositionId: id,
      filePath: paths.brandTransformPath,
      propsFlag: '--props=./src/brand-motion-transform-data.json',
      voPrefix: 'transform',
      defaults: DEFAULT_RAW_TO_LUXURY_PROPS,
    };
  }
  if (id === 'brand-motion-pricing') {
    return {
      compositionId: id,
      filePath: paths.brandPricingPath,
      propsFlag: '--props=./src/brand-motion-pricing-data.json',
      voPrefix: 'pricing',
      defaults: DEFAULT_PRICING_FLOW_PROPS,
    };
  }
  return {
    compositionId: 'brand-motion-pov-wa',
    filePath: paths.brandMotionPath,
    propsFlag: '--props=./src/brand-motion-data.json',
    voPrefix: 'pov-wa',
    defaults: DEFAULT_BRAND_MOTION_PROPS,
  };
}

function sanitizeVoSegmentTiming(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const durationMs = Number(raw.durationMs);
  const rawWords = Array.isArray(raw.words) ? raw.words : [];
  const words = [];
  for (const w of rawWords.slice(0, 120)) {
    if (!w || typeof w !== 'object') continue;
    const text = String(w.text ?? '').trim().slice(0, 64);
    const startMs = Number(w.startMs);
    const endMs = Number(w.endMs);
    if (!text || !Number.isFinite(startMs) || !Number.isFinite(endMs)) continue;
    const s = Math.max(0, Math.round(startMs));
    const e = Math.max(s + 20, Math.round(endMs));
    words.push({ text, startMs: s, endMs: e });
  }
  const safeDur =
    Number.isFinite(durationMs) && durationMs >= 0
      ? Math.round(durationMs)
      : words.length > 0
        ? words[words.length - 1].endMs
        : 0;
  return { durationMs: safeDur, words };
}

function hydrateDefaultVoTimings(rootDir, propsObj, voPrefix) {
  const { brandVoDir } = studioPaths(rootDir);
  const out = { ...propsObj };
  for (let i = 1; i <= 4; i++) {
    const timingKey = `voAct${i}Timing`;
    if (out[timingKey] && Array.isArray(out[timingKey].words) && out[timingKey].words.length > 0) {
      continue;
    }
    const candidate = path.join(brandVoDir, `${voPrefix}-act${i}.json`);
    if (fs.existsSync(candidate)) {
      try {
        const parsed = sanitizeVoSegmentTiming(JSON.parse(fs.readFileSync(candidate, 'utf8')));
        if (parsed) out[timingKey] = parsed;
      } catch {
        /* abaikan file timing rusak */
      }
    }
  }
  return out;
}

export function readBrandMotionProps(rootDir, compositionId = 'brand-motion-pov-wa') {
  const { filePath, defaults, voPrefix } = resolveBrandMotionTarget(rootDir, compositionId);
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const merged = { ...defaults, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
      return hydrateDefaultVoTimings(rootDir, merged, voPrefix);
    }
  } catch {
    /* fallback default */
  }
  return hydrateDefaultVoTimings(rootDir, { ...defaults }, voPrefix);
}

export function writeBrandMotionProps(rootDir, nextProps, compositionId = 'brand-motion-pov-wa') {
  const { studioDir } = studioPaths(rootDir);
  const { filePath } = resolveBrandMotionTarget(rootDir, compositionId);
  assertInsideDir(studioDir, filePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(nextProps, null, 2)}\n`, 'utf8');
  return nextProps;
}

export function listBrandImages(rootDir) {
  const { assetsDir, brandImagesDir } = studioPaths(rootDir);
  const found = [];
  const scanDir = (dir, relPrefix) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_IMAGE_EXTS.has(ext)) continue;
      const full = path.join(dir, entry.name);
      const st = fs.statSync(full);
      found.push({
        filename: entry.name,
        relativePath: `${relPrefix}/${entry.name}`,
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
      });
    }
  };
  scanDir(brandImagesDir, 'assets/brand-motion');
  scanDir(assetsDir, 'assets');
  found.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return found;
}

export function resolveRemotionFfmpegPath(rootDir) {
  const { studioDir } = studioPaths(rootDir);
  const remotionScopeDir = path.join(studioDir, 'node_modules', '@remotion');
  const arm64Candidate = path.join(remotionScopeDir, 'compositor-darwin-arm64', 'ffmpeg');
  if (fs.existsSync(arm64Candidate) && fs.statSync(arm64Candidate).isFile()) {
    return arm64Candidate;
  }
  try {
    if (fs.existsSync(remotionScopeDir)) {
      for (const entry of fs.readdirSync(remotionScopeDir, { withFileTypes: true })) {
        if (!entry.isDirectory() || !entry.name.startsWith('compositor-')) continue;
        const bin = path.join(remotionScopeDir, entry.name, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
        if (fs.existsSync(bin) && fs.statSync(bin).isFile()) {
          return bin;
        }
      }
    }
  } catch {
    /* fallback ke PATH */
  }
  return 'ffmpeg';
}

export function readVoiceRefsConfig(rootDir) {
  const { voiceRefsConfigPath } = studioPaths(rootDir);
  try {
    if (fs.existsSync(voiceRefsConfigPath)) {
      const parsed = JSON.parse(fs.readFileSync(voiceRefsConfigPath, 'utf8'));
      return {
        intim: { ...DEFAULT_VOICE_REFS.intim, ...(parsed?.intim ?? {}) },
        antusias: { ...DEFAULT_VOICE_REFS.antusias, ...(parsed?.antusias ?? {}) },
      };
    }
  } catch {
    /* fallback default */
  }
  return {
    intim: { ...DEFAULT_VOICE_REFS.intim },
    antusias: { ...DEFAULT_VOICE_REFS.antusias },
  };
}

export function getVoiceRefsStatus(rootDir) {
  const { studioDir, voiceRefsDir } = studioPaths(rootDir);
  const cfg = readVoiceRefsConfig(rootDir);
  const buildEntry = (key) => {
    const item = cfg[key];
    const fullPath = path.join(voiceRefsDir, item.file);
    let exists = false;
    let sizeBytes = 0;
    let updatedAt = null;
    try {
      if (fs.existsSync(fullPath)) {
        const st = fs.statSync(fullPath);
        if (st.isFile() && st.size > MIN_VALID_VOICE_REF_BYTES) {
          exists = true;
          sizeBytes = st.size;
          updatedAt = st.mtime.toISOString();
        }
      }
    } catch {
      /* abaikan */
    }
    return {
      key,
      file: item.file,
      label: item.label,
      refText: item.refText,
      relativePath: `assets/voice-refs/${item.file}`,
      exists,
      sizeBytes,
      updatedAt,
    };
  };

  return {
    intim: buildEntry('intim'),
    antusias: buildEntry('antusias'),
    venvReady: fs.existsSync(path.join(studioDir, '.venv-tts', 'bin', 'python')),
    edgeTtsReady: fs.existsSync(path.join(studioDir, '.venv-tts', 'bin', 'edge-tts')),
  };
}

export function resolveVoiceProfile(requestedProfile, timeline = {}) {
  const raw = String(requestedProfile ?? '').trim().toLowerCase();
  const mapped = LEGACY_TTS_PROFILE_MAP[raw] ?? raw;
  if (VALID_TTS_PROFILES.has(mapped)) return mapped;
  const energy = String(timeline?.energyLevel ?? '').trim().toLowerCase();
  const angle = String(timeline?.creativeAngle ?? '').trim().toLowerCase();
  if (energy === 'calm' || CALM_CREATIVE_ANGLES.has(angle)) {
    return 'pria-intim';
  }
  return 'pria-antusias';
}

export function readTimelineData(rootDir) {
  const { timelinePath } = studioPaths(rootDir);
  try {
    if (fs.existsSync(timelinePath)) {
      const parsed = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
      const merged = { ...DEFAULT_TIMELINE_DATA, ...parsed };
      const normalizedStyle = normalizeVideoStyleValue(merged.videoStyle);
      merged.videoStyle = normalizedStyle ?? DEFAULT_TIMELINE_DATA.videoStyle;
      const normalizedSpeedMode = normalizeDemoSpeedModeValue(merged.demoSpeedMode);
      merged.demoSpeedMode = normalizedSpeedMode ?? DEFAULT_TIMELINE_DATA.demoSpeedMode;
      const demoSegSec = Math.max(
        1.5,
        (merged.segments?.demo?.endSec ?? 14.2) - (merged.segments?.demo?.startSec ?? 3.6),
      );
      merged.demoPlaybackRate = computeSafeDemoPlaybackRate(
        merged.demoSpeedMode,
        merged.demoClipDurationSec,
        demoSegSec,
      );
      return merged;
    }
  } catch {
    /* fallback default */
  }
  return { ...DEFAULT_TIMELINE_DATA };
}

export function writeTimelineData(rootDir, nextData) {
  const { studioDir, timelinePath } = studioPaths(rootDir);
  assertInsideDir(studioDir, timelinePath);
  fs.mkdirSync(path.dirname(timelinePath), { recursive: true });
  fs.writeFileSync(timelinePath, `${JSON.stringify(nextData, null, 2)}\n`, 'utf8');
  return nextData;
}

async function isHttpListening(url, timeoutMs = 700) {
  try {
    const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(timeoutMs) });
    return res.status > 0;
  } catch {
    return false;
  }
}

function runCommandAsync(cmd, args, { cwd, env, timeoutMs = 180000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      env: env ?? process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      try {
        child.kill('SIGTERM');
      } catch {
        /* abaikan */
      }
      reject(httpError(504, `Proses "${cmd} ${args[0] ?? ''}" melebihi batas waktu (${Math.round(timeoutMs / 1000)} detik).`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(httpError(500, `Gagal menjalankan ${cmd}: ${err.message}`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr });
      else {
        const tail = (stderr || stdout).trim().slice(-500);
        reject(httpError(500, `Perintah "${cmd} ${args.slice(0, 3).join(' ')}" gagal (exit ${code}): ${tail}`));
      }
    });
  });
}

/** Jalankan biner statis ffmpeg milik Remotion dengan cwd & DYLD_LIBRARY_PATH ke folder compositor agar libavdevice.dylib selalu ditemukan */
async function runRemotionFfmpeg(rootDir, args, timeoutMs = 120000) {
  const { studioDir } = studioPaths(rootDir);
  const ffmpegBin = resolveRemotionFfmpegPath(rootDir);
  if (ffmpegBin !== 'ffmpeg' && fs.existsSync(ffmpegBin)) {
    const binDir = path.dirname(ffmpegBin);
    const nextEnv = {
      ...process.env,
      DYLD_LIBRARY_PATH: process.env.DYLD_LIBRARY_PATH ? `${binDir}:${process.env.DYLD_LIBRARY_PATH}` : binDir,
      LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH ? `${binDir}:${process.env.LD_LIBRARY_PATH}` : binDir,
    };
    return runCommandAsync(ffmpegBin, args, { cwd: binDir, env: nextEnv, timeoutMs });
  }
  return runCommandAsync('ffmpeg', args, { cwd: studioDir, timeoutMs });
}

function probeMediaDurationSec(studioDir, filePath) {
  try {
    const probe = spawnSync('npx', ['remotion', 'ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath], {
      cwd: studioDir,
      encoding: 'utf8',
      timeout: 15000,
    });
    const parsed = Number.parseFloat((probe.stdout ?? '').trim());
    if (Number.isFinite(parsed) && parsed > 0) return round2(parsed);
  } catch {
    /* fallback ffmpeg stderr */
  }
  try {
    const ff = spawnSync('npx', ['remotion', 'ffmpeg', '-i', filePath], {
      cwd: studioDir,
      encoding: 'utf8',
      timeout: 15000,
    });
    const m = `${ff.stderr ?? ''}`.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (m) {
      return round2(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
    }
  } catch {
    /* abaikan */
  }
  return null;
}

/** Baca durasi presisi dari header WAV 16kHz mono 16-bit (32.000 byte/detik) */
function computePcm16Mono16kDurationSec(wavPath) {
  try {
    const stat = fs.statSync(wavPath);
    const dataBytes = Math.max(0, stat.size - 44);
    const sec = dataBytes / 32000;
    if (Number.isFinite(sec) && sec > 0.2) return round2(sec);
  } catch {
    /* abaikan */
  }
  return null;
}

/** Normalisasi spasi & tanda baca untuk teks subtitle Bahasa Indonesia/Inggris */
export function normalizeSubtitleText(raw) {
  let text = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  // Hapus spasi sebelum tanda baca (. , ! ? : ;)
  text = text.replace(/\s+([.,!?:;])/g, '$1');
  // Rapikan tanda hubung di dalam kata ulang (mis. "gitu - gitu" -> "gitu-gitu")
  text = text.replace(/([A-Za-z0-9])\s*-\s*([A-Za-z0-9])/g, '$1-$2');
  // Pastikan ada 1 spasi setelah tanda baca kecuali di akhir kalimat, tanda baca ganda, atau angka desimal/ribuan (15.000 / 1.5)
  text = text.replace(/([.,!?:;])(?![\s.,!?:;"')\]”’]|$)/g, (match, punct, offset, full) => {
    const prev = offset > 0 ? full[offset - 1] : '';
    const next = offset + 1 < full.length ? full[offset + 1] : '';
    if ((punct === '.' || punct === ',') && /\d/.test(prev) && /\d/.test(next)) {
      return punct;
    }
    if (
      punct === '.' &&
      /[A-Za-z0-9]/.test(prev) &&
      /^(?:id|com|co|net|org|io|me|app|dev|site|shop|store|web)\b/i.test(full.slice(offset + 1))
    ) {
      return punct;
    }
    return `${punct} `;
  });
  return text.replace(/\s+/g, ' ').trim();
}

/** Bobot durasi baca tiap kata berdasarkan panjang huruf + jeda tanda baca ujung */
function computeWordSpeechWeight(word) {
  const letters = String(word ?? '').replace(/[^a-zA-Z0-9]/g, '').length;
  const punctBonus = /[.!?]$/.test(word) ? 2.0 : /[,;:]$/.test(word) ? 1.2 : 0;
  return Math.max(2, letters) + punctBonus;
}

function round3(n) {
  return Number(Number(n).toFixed(3));
}

/** Pastikan seluruh subtitle urut (monotonic), teks bersih, punya startMs/endMs, dan tidak pernah tumpang tindih */
export function sanitizeSubtitleCues(rawCues = []) {
  if (!Array.isArray(rawCues)) return [];

  const cleaned = rawCues
    .map((cue) => {
      const text = normalizeSubtitleText(cue?.text ?? '');
      const hasMs = Number.isFinite(Number(cue?.startMs)) && Number.isFinite(Number(cue?.endMs));
      const rawStartMs = hasMs ? Number(cue.startMs) : Number(cue?.startSec) * 1000;
      const rawEndMs = hasMs ? Number(cue.endMs) : Number(cue?.endSec) * 1000;
      const startMs = Number.isFinite(rawStartMs) ? Math.max(0, Math.round(rawStartMs)) : 0;
      const endMs = Number.isFinite(rawEndMs) ? Math.max(startMs + 250, Math.round(rawEndMs)) : startMs + 800;
      return {
        startMs,
        endMs,
        startSec: round3(startMs / 1000),
        endSec: round3(endMs / 1000),
        text,
      };
    })
    .filter((c) => c.text.length > 0)
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);

  for (let i = 0; i < cleaned.length; i++) {
    const cur = cleaned[i];
    if (i > 0) {
      const prev = cleaned[i - 1];
      if (cur.startMs < prev.endMs) {
        cur.startMs = prev.endMs;
      }
    }
    if (cur.endMs < cur.startMs + 250) {
      cur.endMs = cur.startMs + 250;
    }
    cur.startSec = round3(cur.startMs / 1000);
    cur.endSec = round3(cur.endMs / 1000);
  }

  return cleaned;
}

/** Bangun ulang array words secara ketat (prevEndMs <= nextStartMs) di dalam rentang startMs-endMs tiap baris subtitle */
export function rebuildWordsFromSubtitles(subtitles = []) {
  const cues = sanitizeSubtitleCues(subtitles);
  const words = [];
  let prevEndMs = 0;

  for (const cue of cues) {
    const tokens = cue.text.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;

    const lineStartMs = Math.max(prevEndMs, cue.startMs);
    const lineEndMs = Math.max(lineStartMs + tokens.length * 40, cue.endMs);
    const totalSpanMs = lineEndMs - lineStartMs;

    const weights = tokens.map(computeWordSpeechWeight);
    const totalWeight = weights.reduce((acc, w) => acc + w, 0) || tokens.length;

    let cursorMs = lineStartMs;
    let accumWeight = 0;
    for (let i = 0; i < tokens.length; i++) {
      accumWeight += weights[i];
      const isLast = i === tokens.length - 1;
      const wStartMs = cursorMs;
      let wEndMs = isLast
        ? lineEndMs
        : Math.round(lineStartMs + (totalSpanMs * accumWeight) / totalWeight);
      const minRemainingMs = (tokens.length - 1 - i) * 35;
      wEndMs = Math.max(wStartMs + 35, Math.min(lineEndMs - minRemainingMs, wEndMs));
      if (isLast) wEndMs = Math.max(wStartMs + 35, lineEndMs);

      words.push({
        word: tokens[i],
        startMs: wStartMs,
        endMs: wEndMs,
        startSec: round3(wStartMs / 1000),
        endSec: round3(wEndMs / 1000),
      });
      cursorMs = wEndMs;
    }
    prevEndMs = Math.max(prevEndMs, lineEndMs);
  }

  return words;
}

/** Pecah klausa teks menjadi baris seimbang (4-6 kata, maks ~34 karakter) tanpa baris yatim 1-2 kata */
function splitSegmentIntoBalancedLines(rawText) {
  const cleaned = normalizeSubtitleText(rawText);
  if (!cleaned) return [];

  // 1. Pecah jadi klausa alami berdasarkan tanda baca (. ! ? , ;) yang diikuti spasi/akhir string (aman untuk Rp15.000 & TRUELOVE.ID)
  const rawClauses = cleaned
    .split(/(?<=[.!?,;])(?:\s+|$)/)
    .map((c) => c.trim())
    .filter(Boolean);

  // 2. Gabungkan klausa yang sangat pendek (1-2 kata) dengan klausa berikutnya bila masih muat seimbang
  const mergedClauses = [];
  for (let i = 0; i < rawClauses.length; i++) {
    const cur = rawClauses[i];
    const curTokens = cur.split(/\s+/).filter(Boolean);
    if (curTokens.length <= 2 && i + 1 < rawClauses.length) {
      const next = rawClauses[i + 1];
      const nextTokens = next.split(/\s+/).filter(Boolean);
      const combined = `${cur} ${next}`;
      if (curTokens.length + nextTokens.length <= 6 && combined.length <= 36) {
        mergedClauses.push(combined);
        i++;
        continue;
      }
    }
    if (curTokens.length <= 2 && mergedClauses.length > 0) {
      const prev = mergedClauses[mergedClauses.length - 1];
      const prevTokens = prev.split(/\s+/).filter(Boolean);
      const combined = `${prev} ${cur}`;
      if (prevTokens.length + curTokens.length <= 7 && combined.length <= 40) {
        mergedClauses[mergedClauses.length - 1] = combined;
        continue;
      }
    }
    mergedClauses.push(cur);
  }

  // 3. Pecah klausa panjang menjadi baris seimbang (ideal 4-6 kata atau maks ~34 karakter)
  const lines = [];
  for (const clause of mergedClauses) {
    const tokens = clause.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const joined = tokens.join(' ');
    if (tokens.length <= 6 && joined.length <= 34) {
      lines.push(tokens);
      continue;
    }

    const byWords = Math.ceil(tokens.length / 5);
    const byChars = Math.ceil(joined.length / 32);
    const numLines = Math.max(2, Math.min(tokens.length, Math.max(byWords, byChars)));

    // Bagi kata secara seimbang berdasar jumlah karakter target per baris
    const targetChars = joined.length / numLines;
    let idx = 0;
    for (let li = 0; li < numLines && idx < tokens.length; li++) {
      const remainingLines = numLines - li;
      if (remainingLines === 1) {
        lines.push(tokens.slice(idx));
        idx = tokens.length;
        break;
      }
      const remainingWords = tokens.length - idx;
      const minKeepForRest = (remainingLines - 1) * 3;
      const maxTake = Math.max(1, Math.min(6, remainingWords - Math.min(minKeepForRest, remainingWords - 1)));
      const idealTake = Math.max(1, Math.min(maxTake, Math.round(remainingWords / remainingLines)));

      let bestTake = idealTake;
      let bestDiff = Number.POSITIVE_INFINITY;
      const minTake = Math.max(1, Math.min(3, maxTake));
      for (let t = minTake; t <= maxTake; t++) {
        const candLen = tokens.slice(idx, idx + t).join(' ').length;
        const penalty = candLen > 36 ? (candLen - 36) * 3 : 0;
        const diff = Math.abs(candLen - targetChars) + penalty;
        if (diff < bestDiff) {
          bestDiff = diff;
          bestTake = t;
        }
      }
      lines.push(tokens.slice(idx, idx + bestTake));
      idx += bestTake;
    }
  }

  // 4. Post-pass anti-baris yatim (1-2 kata): gabung atau seimbangkan dua baris bersebelahan
  for (let i = lines.length - 1; i >= 1; i--) {
    const cur = lines[i];
    const prev = lines[i - 1];
    if (cur.length <= 2) {
      const combined = [...prev, ...cur];
      if (combined.length <= 7 && combined.join(' ').length <= 40) {
        lines[i - 1] = combined;
        lines.splice(i, 1);
      } else if (prev.length >= 4) {
        const splitAt = Math.ceil(combined.length / 2);
        lines[i - 1] = combined.slice(0, splitAt);
        lines[i] = combined.slice(splitAt);
      }
    }
  }

  return lines.filter((arr) => arr.length > 0);
}

/**
 * Bangun daftar subtitle frasa seimbang & word timings eksak langsung dari scriptSegments + segmentDurations (edge-tts).
 * - Bebas baris yatim 1-2 kata
 * - Bebas duplikasi kata di perbatasan antar baris & antar segmen
 * - Timestamp startMs/endMs ketat (prevEndMs <= nextStartMs) berbobot panjang huruf
 */
export function buildBalancedSubtitlesFromSegments(scriptSegments, segmentDurations, pauseSec = 0.35) {
  const keys = ['hook', 'demo', 'highlights', 'cta'];
  const safePauseMs = Math.max(0, Math.round((Number.isFinite(Number(pauseSec)) ? Number(pauseSec) : 0.35) * 1000));

  // Hitung rentang eksak [startMs, endMs] untuk tiap segmen (mendukung angka durasi maupun objek { startSec, endSec })
  const segWindows = {};
  let cursorSegMs = 0;
  for (let idx = 0; idx < keys.length; idx++) {
    const k = keys[idx];
    const spec = segmentDurations?.[k];
    if (spec && typeof spec === 'object' && Number.isFinite(Number(spec.startSec)) && Number.isFinite(Number(spec.endSec))) {
      const sMs = Math.max(cursorSegMs, Math.round(Number(spec.startSec) * 1000));
      const eMs = Math.max(sMs + 300, Math.round(Number(spec.endSec) * 1000));
      segWindows[k] = { startMs: sMs, endMs: eMs };
      cursorSegMs = eMs;
    } else {
      const durSec = Math.max(0.4, Number(spec) || 2.0);
      const durMs = Math.round(durSec * 1000);
      const sMs = idx === 0 ? 0 : cursorSegMs + safePauseMs;
      const eMs = sMs + durMs;
      segWindows[k] = { startMs: sMs, endMs: eMs };
      cursorSegMs = eMs;
    }
  }

  const subtitles = [];
  const words = [];
  let prevLineEndMs = 0;

  for (const k of keys) {
    const segText = String(scriptSegments?.[k] ?? '').trim();
    const win = segWindows[k];
    if (!segText || !win) continue;

    const lineTokenGroups = splitSegmentIntoBalancedLines(segText);
    if (lineTokenGroups.length === 0) continue;

    const flatWords = lineTokenGroups.flat();
    const weights = flatWords.map(computeWordSpeechWeight);
    const totalWeight = weights.reduce((acc, w) => acc + w, 0) || flatWords.length;

    const segStartMs = Math.max(prevLineEndMs, win.startMs);
    const segEndMs = Math.max(segStartMs + flatWords.length * 40, win.endMs);
    const segSpanMs = segEndMs - segStartMs;

    // Distribusikan waktu setiap kata secara ketat di dalam [segStartMs, segEndMs]
    const segWordTimings = [];
    let wordCursorMs = segStartMs;
    let accumWeight = 0;
    for (let wi = 0; wi < flatWords.length; wi++) {
      accumWeight += weights[wi];
      const isLast = wi === flatWords.length - 1;
      const wStartMs = wordCursorMs;
      let wEndMs = isLast
        ? segEndMs
        : Math.round(segStartMs + (segSpanMs * accumWeight) / totalWeight);
      const minRestMs = (flatWords.length - 1 - wi) * 35;
      wEndMs = Math.max(wStartMs + 35, Math.min(segEndMs - minRestMs, wEndMs));
      if (isLast) wEndMs = Math.max(wStartMs + 35, segEndMs);

      const entry = {
        word: flatWords[wi],
        startMs: wStartMs,
        endMs: wEndMs,
        startSec: round3(wStartMs / 1000),
        endSec: round3(wEndMs / 1000),
      };
      segWordTimings.push(entry);
      words.push(entry);
      wordCursorMs = wEndMs;
    }

    // Bentuk baris subtitle langsung dari slice non-overlapping segWordTimings
    let offset = 0;
    for (const group of lineTokenGroups) {
      const slice = segWordTimings.slice(offset, offset + group.length);
      offset += group.length;
      if (slice.length === 0) continue;

      const lineStartMs = Math.max(prevLineEndMs, slice[0].startMs);
      const lineEndMs = Math.max(lineStartMs + 40, slice[slice.length - 1].endMs);
      subtitles.push({
        startMs: lineStartMs,
        endMs: lineEndMs,
        startSec: round3(lineStartMs / 1000),
        endSec: round3(lineEndMs / 1000),
        text: group.join(' '),
      });
      prevLineEndMs = lineEndMs;
    }
  }

  return { subtitles, words };
}

function sanitizeScriptSegments(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const clean = (v) => String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, 800);
  return {
    hook: clean(raw.hook),
    demo: clean(raw.demo),
    highlights: clean(raw.highlights),
    cta: clean(raw.cta),
  };
}

function normalizeMatchToken(word) {
  return String(word ?? '')
    .toLowerCase()
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
    .replace(/ph/g, 'f')
    .replace(/sy/g, 's')
    .replace(/sh/g, 's')
    .replace(/th/g, 't')
    .replace(/c(?=[ei])/g, 's')
    .replace(/c/g, 'k')
    .replace(/v/g, 'f')
    .replace(/y/g, 'i')
    .replace(/q/g, 'k');
}

function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function tokenSimilarity(a, b) {
  const na = normalizeMatchToken(a);
  const nb = normalizeMatchToken(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const maxLen = Math.max(na.length, nb.length);
  const dist = levenshteinDistance(na, nb);
  return Math.max(0, 1 - dist / maxLen);
}

/** Rekonstruksi daftar kata utuh + timestamp dari subword tokens Whisper */
export function reconstructWhisperWords(rawCaptions = []) {
  if (!Array.isArray(rawCaptions) || rawCaptions.length === 0) return [];
  const words = [];
  for (const item of rawCaptions) {
    const rawText = String(item?.text ?? '').replace(/[\r\n\t]+/g, ' ');
    const stripped = rawText.trim();
    if (!stripped) continue;
    if (/^\[.*\]$/.test(stripped) || /^\(.*\)$/.test(stripped) || /^<\|.*\|>$/.test(stripped)) {
      continue;
    }

    const startSec = Math.max(0, Number(item?.startMs ?? 0) / 1000);
    const endSec = Math.max(startSec, Number(item?.endMs ?? item?.startMs ?? 0) / 1000);
    const hasLeadingSpace = /^\s/.test(rawText);
    const isStandalonePunct = /^[.,!?:;…]+$/.test(stripped);
    const parts = stripped.split(/\s+/).filter(Boolean);
    if (parts.length === 0) continue;

    const span = Math.max(0.05, endSec - startSec);
    const partDur = span / parts.length;

    for (let idx = 0; idx < parts.length; idx++) {
      const part = parts[idx];
      const pStart = startSec + idx * partDur;
      const pEnd = idx === parts.length - 1 ? Math.max(endSec, pStart + 0.04) : startSec + (idx + 1) * partDur;
      const isFirstPart = idx === 0;
      const prevWord = words[words.length - 1];

      const continuesPrev =
        Boolean(prevWord) &&
        isFirstPart &&
        (!hasLeadingSpace ||
          isStandalonePunct ||
          /^[.,!?:;…]+$/.test(part) ||
          (/-$/.test(prevWord.text) && pStart - prevWord.endSec < 0.25) ||
          (/\d\.$/.test(prevWord.text) && /^\d{3}\b/.test(part) && pStart - prevWord.endSec < 0.25));

      if (continuesPrev) {
        prevWord.text = `${prevWord.text}${part}`;
        prevWord.endSec = Math.max(prevWord.endSec, pEnd);
      } else {
        words.push({
          text: part,
          startSec: pStart,
          endSec: Math.max(pEnd, pStart + 0.04),
        });
      }
    }
  }
  return words;
}

/**
 * Auto-Spelling Alignment: bila kata Whisper memiliki kemiripan tinggi dengan kata pada posisi relatif
 * di scriptSegments (mis. brand "TRUELOVE", "The Cinema of Us", atau istilah Inggris), pakai ejaan bersih naskah.
 */
export function alignWordSpellingWithScript(words = [], scriptSegments = null) {
  if (!Array.isArray(words) || words.length === 0 || !scriptSegments) return words;
  const fullScript = [scriptSegments.hook, scriptSegments.demo, scriptSegments.highlights, scriptSegments.cta]
    .map((s) => String(s ?? '').trim())
    .filter(Boolean)
    .join(' ');
  const refWords = fullScript.split(/\s+/).filter(Boolean);
  if (refWords.length === 0) return words;

  const aligned = [];
  let refCursor = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const expectedRefIdx = Math.round((i / Math.max(1, words.length - 1)) * Math.max(0, refWords.length - 1));
    const winStart = Math.max(0, Math.min(refCursor, expectedRefIdx) - 5);
    const winEnd = Math.min(refWords.length - 1, Math.max(refCursor, expectedRefIdx) + 7);

    // 1) Cek apakah 2 token Whisper berurutan sebenarnya adalah 1 kata brand/komposit di naskah (mis. "true" + "love" -> "TRUELOVE")
    if (i + 1 < words.length && words[i + 1].startSec - w.endSec < 0.22) {
      const mergedPair = `${w.text.replace(/[.,!?:;…]+$/, '')}${words[i + 1].text}`;
      let bestPairIdx = -1;
      let bestPairSim = 0;
      for (let r = winStart; r <= winEnd; r++) {
        const sim = tokenSimilarity(mergedPair, refWords[r]);
        if (sim > bestPairSim) {
          bestPairSim = sim;
          bestPairIdx = r;
        }
      }
      if (bestPairIdx !== -1 && bestPairSim >= 0.78 && refWords[bestPairIdx].length >= 5) {
        const trailingPunct = (words[i + 1].text.match(/([.,!?:;…]+)$/) ?? [])[1] ?? '';
        const cleanRef = refWords[bestPairIdx].replace(/[.,!?:;…]+$/, '');
        aligned.push({
          text: `${cleanRef}${trailingPunct}`,
          startSec: w.startSec,
          endSec: words[i + 1].endSec,
        });
        refCursor = bestPairIdx + 1;
        i++;
        continue;
      }
    }

    // 2) Cocokkan 1-ke-1 dengan kata pada jendela lokal naskah
    let bestIdx = -1;
    let bestScore = 0;
    for (let r = winStart; r <= winEnd; r++) {
      const sim = tokenSimilarity(w.text, refWords[r]);
      if (sim <= 0) continue;
      const distPenalty = Math.abs(r - expectedRefIdx) * 0.015;
      const score = sim - distPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = r;
      }
    }

    if (bestIdx !== -1) {
      const refTok = refWords[bestIdx];
      const rawSim = tokenSimilarity(w.text, refTok);
      const isSpecialRef = /[A-Z]/.test(refTok.slice(1)) || /^[A-Z][a-z]+/.test(refTok) || /\d/.test(refTok);
      const threshold = isSpecialRef ? 0.62 : 0.72;
      if (rawSim >= threshold) {
        const whisperPunct = (w.text.match(/([.,!?:;…]+)$/) ?? [])[1] ?? '';
        const refHasPunct = /[.,!?:;…]+$/.test(refTok);
        aligned.push({
          ...w,
          text: refHasPunct ? refTok : `${refTok}${whisperPunct}`,
        });
        refCursor = bestIdx + 1;
        continue;
      }
    }

    aligned.push({ ...w });
  }

  return aligned;
}

/** Kelompokkan daftar kata utuh menjadi baris subtitle pendek gaya TikTok (maks 5 kata / 36 karakter / non-overlapping >= 0.04s) */
export function groupWordsIntoSubtitles(words = []) {
  if (!Array.isArray(words) || words.length === 0) return [];
  const rawCues = [];
  let buf = [];
  let startSec = words[0].startSec;
  let endSec = words[0].endSec;

  const flush = () => {
    if (buf.length === 0) return;
    const text = normalizeSubtitleText(buf.join(' '));
    if (text) {
      rawCues.push({
        startSec: round2(Math.max(0, startSec)),
        endSec: round2(Math.max(startSec + 0.35, endSec)),
        text,
      });
    }
    buf = [];
  };

  for (const w of words) {
    if (buf.length === 0) {
      startSec = w.startSec;
      endSec = w.endSec;
      buf.push(w.text);
      continue;
    }

    const candidateText = normalizeSubtitleText(`${buf.join(' ')} ${w.text}`);
    const gap = w.startSec - endSec;
    const duration = w.endSec - startSec;
    const prevEndsSentence = /[.!?…]["')\]”’]*$/.test(buf[buf.length - 1]);

    if (prevEndsSentence || gap > 0.45 || buf.length >= 5 || candidateText.length > 36 || duration > 3.2) {
      flush();
      startSec = w.startSec;
      endSec = w.endSec;
      buf.push(w.text);
    } else {
      buf.push(w.text);
      endSec = Math.max(endSec, w.endSec);
    }
  }
  flush();

  return sanitizeSubtitleCues(rawCues);
}

/**
 * Gabungkan subword tokens Whisper menjadi kata utuh terlebih dahulu,
 * opsional terapkan Auto-Spelling Alignment terhadap scriptSegments,
 * lalu kelompokkan menjadi baris subtitle pendek gaya TikTok dengan timing monotonic anti-tabrakan.
 */
export function buildPhraseSubtitles(rawCaptions = [], scriptSegments = null) {
  const words = reconstructWhisperWords(rawCaptions);
  if (words.length === 0) return [];
  const alignedWords = scriptSegments ? alignWordSpellingWithScript(words, scriptSegments) : words;
  return groupWordsIntoSubtitles(alignedWords);
}

/**
 * Anchor-Based Scene Alignment:
 * Cocokkan batas akhir masing-masing dari 4 blok scriptSegments (hook, demo, highlights, cta)
 * ke urutan kata Whisper memakai proporsi jumlah kata + pencocokan kata jangkar + snap jeda napas (gap >= 0.35s).
 */
export function alignFourScenesToWords(words = [], scriptSegments = null, voDurationSec = 20, ctaTailSec = 1.2) {
  const lastWordEnd = words.length > 0 ? words[words.length - 1].endSec : 0;
  const safeVo = Math.max(6, Number(voDurationSec) || lastWordEnd || 20);
  const totalSec = round2(Math.max(safeVo, lastWordEnd) + ctaTailSec);

  const segTexts = scriptSegments
    ? [scriptSegments.hook, scriptSegments.demo, scriptSegments.highlights, scriptSegments.cta].map((s) =>
        String(s ?? '').trim(),
      )
    : ['', '', '', ''];
  const nonEmptyBlocks = segTexts.filter(Boolean).length;

  // Deteksi seluruh jeda napas alami antar kata (gap >= 0.38s kuat, >= 0.35s kandidat snap)
  const breathPauses = [];
  for (let i = 0; i < words.length - 1; i++) {
    const gap = words[i + 1].startSec - words[i].endSec;
    if (gap >= 0.35) {
      breathPauses.push({
        wordIdx: i,
        gap: round2(gap),
        isStrong: gap >= 0.38,
        boundarySec: round2(words[i].endSec + Math.min(gap * 0.5, 0.2)),
      });
    }
  }

  // Fallback jika naskah 4 segmen belum diisi atau kata Whisper terlalu sedikit
  if (nonEmptyBlocks < 2 || words.length < 6) {
    const fallbackSubtitles = groupWordsIntoSubtitles(words);
    const mapped = mapTranscriptToFourSegments(fallbackSubtitles, safeVo, ctaTailSec);
    return {
      ...mapped,
      breathPauseCount: breathPauses.length,
      alignmentMode: 'fallback-proportional',
    };
  }

  const blockTokens = segTexts.map((t) => t.split(/\s+/).filter(Boolean));
  const counts = blockTokens.map((arr, idx) => (arr.length > 0 ? arr.length : [8, 22, 14, 10][idx]));
  const totalScriptWords = counts.reduce((sum, n) => sum + n, 0);

  const boundaryRatios = [
    counts[0] / totalScriptWords,
    (counts[0] + counts[1]) / totalScriptWords,
    (counts[0] + counts[1] + counts[2]) / totalScriptWords,
  ];

  const findBoundaryCut = (bIdx, prevIdxBound) => {
    const ratio = boundaryRatios[bIdx];
    const targetIdx = Math.max(prevIdxBound + 1, Math.min(words.length - (3 - bIdx), Math.round(ratio * words.length) - 1));
    const windowRadius = Math.max(4, Math.round(words.length * 0.16));
    const lo = Math.max(prevIdxBound + 1, targetIdx - windowRadius);
    const hi = Math.min(words.length - (3 - bIdx) - 1, targetIdx + windowRadius);

    const endAnchors = blockTokens[bIdx].slice(-3);
    const startAnchors = blockTokens[bIdx + 1].slice(0, 2);

    let bestIdx = Math.min(hi, Math.max(lo, targetIdx));
    let bestScore = -Infinity;

    for (let k = lo; k <= hi; k++) {
      // 1. Kemiripan kata jangkar di akhir blok sebelumnya (1–3 kata terakhir)
      let endSimSum = 0;
      let endCount = 0;
      for (let off = 0; off < endAnchors.length; off++) {
        const wPos = k - off;
        const aPos = endAnchors.length - 1 - off;
        if (wPos >= 0 && aPos >= 0) {
          endSimSum += tokenSimilarity(words[wPos].text, endAnchors[aPos]);
          endCount++;
        }
      }
      const endSim = endCount > 0 ? endSimSum / endCount : 0;

      // 2. Kemiripan kata jangkar di awal blok berikutnya (1–2 kata pertama)
      let startSimSum = 0;
      let startCount = 0;
      for (let off = 0; off < startAnchors.length; off++) {
        const wPos = k + 1 + off;
        if (wPos < words.length) {
          startSimSum += tokenSimilarity(words[wPos].text, startAnchors[off]);
          startCount++;
        }
      }
      const startSim = startCount > 0 ? startSimSum / startCount : 0;

      // 3. Bonus jeda napas alami & akhir kalimat
      const gap = k + 1 < words.length ? words[k + 1].startSec - words[k].endSec : 0;
      const pauseBonus = gap >= 0.38 ? 0.55 : gap >= 0.35 ? 0.42 : gap >= 0.22 ? 0.18 : 0;
      const punctBonus = /[.!?…]["')\]”’]*$/.test(words[k].text) ? 0.22 : /[,;:]$/.test(words[k].text) ? 0.08 : 0;

      // 4. Penalti jarak dari proporsi ekspektasi
      const distPenalty = (Math.abs(k - targetIdx) / Math.max(1, windowRadius)) * 0.45;
      const totalScore = endSim * 1.35 + startSim * 0.9 + pauseBonus + punctBonus - distPenalty;

      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestIdx = k;
      }
    }

    // Kunci titik transisi ke jeda napas terdekat (gap >= 0.35s) dalam rentang ±1.1 detik dari bestIdx
    const rawSec = words[bestIdx].endSec;
    let snappedSec = rawSec;
    let nearestDiff = Infinity;
    for (const bp of breathPauses) {
      if (bp.wordIdx <= prevIdxBound || bp.wordIdx >= words.length - 1) continue;
      const diff = Math.abs(bp.boundarySec - rawSec);
      if (diff <= 1.1 && diff < nearestDiff) {
        nearestDiff = diff;
        snappedSec = bp.boundarySec;
      }
    }

    return { cutIdx: bestIdx, sec: round2(snappedSec) };
  };

  const b1 = findBoundaryCut(0, 0);
  const b2 = findBoundaryCut(1, b1.cutIdx);
  const b3 = findBoundaryCut(2, b2.cutIdx);

  const hookEnd = round2(clamp(b1.sec, 1.8, Math.max(2.2, safeVo - 5.5)));
  const demoEnd = round2(clamp(b2.sec, hookEnd + 2.5, Math.max(hookEnd + 2.8, safeVo - 3.2)));
  const highlightsEnd = round2(clamp(b3.sec, demoEnd + 1.8, Math.max(demoEnd + 2.0, safeVo - 1.1)));

  return {
    durationInSeconds: totalSec,
    segments: {
      hook: { startSec: 0, endSec: hookEnd },
      demo: { startSec: hookEnd, endSec: demoEnd },
      highlights: { startSec: demoEnd, endSec: highlightsEnd },
      cta: { startSec: highlightsEnd, endSec: totalSec },
    },
    breathPauseCount: breathPauses.length,
    alignmentMode: 'anchor-script-breath',
  };
}

/** Petakan hasil transkrip & durasi VN ke 4 segmen adegan adaptif (hook, demo, highlights, cta) */
export function mapTranscriptToFourSegments(subtitles, voDurationSec, ctaTailSec = 1.2) {
  const safeVo = Math.max(6, Number(voDurationSec) || 20);
  const totalSec = round2(safeVo + ctaTailSec);

  // Target proporsional default (Hook 0–17%, Demo 17–62%, Highlights 62–84%, CTA 84%–akhir)
  let hookEnd = round2(clamp(safeVo * 0.17, 2.2, 5.2));
  let demoEnd = round2(clamp(safeVo * 0.62, hookEnd + 3.5, safeVo - 3.2));
  let highlightsEnd = round2(clamp(safeVo * 0.84, demoEnd + 2.0, safeVo - 1.2));

  if (Array.isArray(subtitles) && subtitles.length >= 4) {
    const snapNear = (targetSec, minSec, maxSec) => {
      let best = targetSec;
      let bestDiff = Infinity;
      for (const cue of subtitles) {
        if (cue.endSec >= minSec && cue.endSec <= maxSec) {
          const diff = Math.abs(cue.endSec - targetSec);
          if (diff < bestDiff) {
            bestDiff = diff;
            best = cue.endSec;
          }
        }
      }
      return round2(best);
    };

    // Cari petunjuk kata kunci alami di transkrip bila tersedia
    const demoCue = subtitles.find(
      (c) => c.startSec >= 1.8 && c.startSec <= safeVo * 0.35 && /\b(cobain|lihat|buka|ini tema|demo|template|website)\b/i.test(c.text),
    );
    const hlCue = subtitles.find(
      (c) => c.startSec >= safeVo * 0.48 && c.startSec <= safeVo * 0.78 && /\b(keunggulan|fitur|bisa|mulai|harga|rp|privat|lagu|musik|hp)\b/i.test(c.text),
    );
    const ctaCue = subtitles.find(
      (c) => c.startSec >= safeVo * 0.72 && c.startSec <= safeVo * 0.96 && /\b(cek|bio|link|klik|order|pesan|sekarang|coba)\b/i.test(c.text),
    );

    hookEnd = demoCue ? round2(clamp(demoCue.startSec, 2.0, 5.5)) : snapNear(hookEnd, 2.0, 5.5);
    demoEnd = hlCue ? round2(clamp(hlCue.startSec, hookEnd + 3.0, safeVo - 3.0)) : snapNear(demoEnd, hookEnd + 3.0, safeVo - 3.0);
    highlightsEnd = ctaCue ? round2(clamp(ctaCue.startSec, demoEnd + 1.8, safeVo - 0.8)) : snapNear(highlightsEnd, demoEnd + 1.8, safeVo - 0.8);
  }

  return {
    durationInSeconds: totalSec,
    segments: {
      hook: { startSec: 0, endSec: hookEnd },
      demo: { startSec: hookEnd, endSec: demoEnd },
      highlights: { startSec: demoEnd, endSec: highlightsEnd },
      cta: { startSec: highlightsEnd, endSec: totalSec },
    },
  };
}

/* ---------- 1. GET /api/local/video/state ---------- */

function findActiveAssetOnDisk(assetsDir, prefix) {
  if (!fs.existsSync(assetsDir)) return null;
  const re = new RegExp(`^${prefix}\\.(m4a|mp3|wav|ogg|aac|webm)$`, 'i');
  let newest = null;
  for (const name of fs.readdirSync(assetsDir)) {
    if (!re.test(name)) continue;
    const full = path.join(assetsDir, name);
    try {
      const st = fs.statSync(full);
      if (!st.isFile() || st.size <= 0) continue;
      if (!newest || st.mtimeMs > newest.mtimeMs) {
        newest = { filename: name, relativePath: `assets/${name}`, fullPath: full, sizeBytes: st.size, updatedAt: st.mtime.toISOString(), mtimeMs: st.mtimeMs };
      }
    } catch {
      /* abaikan */
    }
  }
  return newest;
}

function resolveActiveAudioInfo(publicDir, assetsDir, timelineFile, originalName, activePrefix) {
  const relFromTimeline = String(timelineFile ?? '').trim();
  if (relFromTimeline) {
    try {
      const candidate = assertInsideDir(publicDir, relFromTimeline);
      if (fs.existsSync(candidate)) {
        const st = fs.statSync(candidate);
        if (st.isFile() && st.size > 0) {
          const fname = path.basename(candidate);
          return {
            exists: true,
            filename: fname,
            originalName: String(originalName ?? '').trim() || fname,
            relativePath: relFromTimeline,
            sizeBytes: st.size,
            updatedAt: st.mtime.toISOString(),
          };
        }
      }
    } catch {
      /* lanjut cek fallback file active di disk */
    }
  }

  const diskActive = findActiveAssetOnDisk(assetsDir, activePrefix);
  if (diskActive) {
    return {
      exists: true,
      filename: diskActive.filename,
      originalName: String(originalName ?? '').trim() || diskActive.filename,
      relativePath: diskActive.relativePath,
      sizeBytes: diskActive.sizeBytes,
      updatedAt: diskActive.updatedAt,
    };
  }

  const fallbackName = relFromTimeline ? path.basename(relFromTimeline) : '';
  return {
    exists: false,
    filename: fallbackName,
    originalName: String(originalName ?? '').trim() || fallbackName,
    relativePath: relFromTimeline,
    sizeBytes: 0,
    updatedAt: null,
  };
}

export async function getVideoStatePayload(rootDir) {
  const { publicDir, assetsDir, demosDir, rendersDir } = studioPaths(rootDir);
  const timeline = readTimelineData(rootDir);

  const demoMap = new Map();
  if (fs.existsSync(demosDir)) {
    for (const name of fs.readdirSync(demosDir)) {
      if (!name.toLowerCase().endsWith('.mp4')) continue;
      const full = path.join(demosDir, name);
      const st = fs.statSync(full);
      const templateId = name.replace(/\.mp4$/i, '');
      demoMap.set(templateId, {
        templateId,
        file: `assets/demos/${name}`,
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
      });
    }
  }
  if (fs.existsSync(assetsDir)) {
    for (const name of fs.readdirSync(assetsDir)) {
      const m = name.match(/^demo-([a-z0-9-]+)\.mp4$/i);
      if (!m) continue;
      const templateId = m[1].toLowerCase();
      if (demoMap.has(templateId)) continue;
      const full = path.join(assetsDir, name);
      const st = fs.statSync(full);
      demoMap.set(templateId, {
        templateId,
        file: `assets/${name}`,
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
      });
    }
  }

  const renders = [];
  if (fs.existsSync(rendersDir)) {
    for (const name of fs.readdirSync(rendersDir)) {
      if (!SAFE_VIDEO_FILENAME_RE.test(name)) continue;
      const full = path.join(rendersDir, name);
      const st = fs.statSync(full);
      if (!st.isFile()) continue;
      renders.push({
        filename: name,
        url: `/outputs/videos/${encodeURIComponent(name)}`,
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
      });
    }
    renders.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  const activeVn = resolveActiveAudioInfo(publicDir, assetsDir, timeline.voFile, timeline.voOriginalName, 'vn-active');
  const activeBgm = resolveActiveAudioInfo(publicDir, assetsDir, timeline.bgmFile, timeline.bgmOriginalName, 'bgm-active');
  const voiceRefs = getVoiceRefsStatus(rootDir);
  const brandMotionProps = readBrandMotionProps(rootDir, 'brand-motion-pov-wa');
  const brandMotionPropsById = {
    'brand-motion-pov-wa': brandMotionProps,
    'brand-motion-transform': readBrandMotionProps(rootDir, 'brand-motion-transform'),
    'brand-motion-pricing': readBrandMotionProps(rootDir, 'brand-motion-pricing'),
  };
  const brandImages = listBrandImages(rootDir);
  const { brandSfxDir, sfxManifestPath } = studioPaths(rootDir);
  const sfxManifest = syncSfxManifest(brandSfxDir, sfxManifestPath);
  const sfxFiles = ORGANIC_SFX_KEYS.map((key) => ({
    key,
    activeExt: sfxManifest[key] === 'mp3' ? 'mp3' : 'wav',
    hasCustomMp3: sfxManifest[key] === 'mp3',
    hasDefaultWav: fs.existsSync(path.join(brandSfxDir, `${key}.wav`)),
  }));
  const studioRunning = await isHttpListening(`http://127.0.0.1:${STUDIO_PORT}`, 600);

  return {
    ok: true,
    timeline,
    brandMotionProps,
    brandMotionPropsById,
    brandImages,
    sfxFiles,
    demos: [...demoMap.values()].sort((a, b) => a.templateId.localeCompare(b.templateId)),
    assets: {
      hasVo: activeVn.exists,
      voFile: activeVn.relativePath,
      hasBgm: activeBgm.exists,
      bgmFile: activeBgm.relativePath,
    },
    activeVn,
    activeBgm,
    voiceRefs,
    studioRunning,
    studioUrl: STUDIO_URL,
    renders,
  };
}

/* ---------- 2. POST /api/local/video/capture-demo ---------- */

export async function processCaptureDemoAction(rootDir, payload, env = {}, resolvedWebPath = '') {
  const templateId = String(payload?.templateId ?? '').trim().toLowerCase();
  if (!templateId || !SAFE_ID_RE.test(templateId)) {
    throw httpError(400, 'templateId tidak valid. Pilih template TRUELOVE terlebih dahulu.');
  }

  const { studioDir, demosDir } = studioPaths(rootDir);
  if (!fs.existsSync(studioDir)) {
    throw httpError(500, 'Folder video-studio/ tidak ditemukan.');
  }
  fs.mkdirSync(demosDir, { recursive: true });
  const outputMp4 = assertInsideDir(demosDir, `${templateId}.mp4`);

  const baseUrl = String(env.TRUELOVE_WEB_URL ?? '').trim().replace(/\/+$/, '') || 'http://127.0.0.1:3000';
  let spawnedServer = null;

  try {
    let serverReady = await isHttpListening(baseUrl, 1200);
    if (!serverReady) {
      const webRoot = resolvedWebPath || path.resolve(rootDir, '../truelove');
      if (!fs.existsSync(webRoot)) {
        throw httpError(400, `Server demo ${baseUrl} belum hidup dan folder TRUELOVE_WEB_PATH (${webRoot}) tidak ditemukan.`);
      }
      const portMatch = baseUrl.match(/:(\d+)$/);
      const port = portMatch ? portMatch[1] : '3000';
      console.info(`[TRUELOVE Video API] Menyalakan server sementara TRUELOVE di port ${port}...`);
      spawnedServer = spawn('npm', ['run', 'dev', '--', '--port', port], {
        cwd: webRoot,
        env: process.env,
        stdio: 'ignore',
      });
      const deadline = Date.now() + 45000;
      while (Date.now() < deadline && !serverReady) {
        await sleep(800);
        serverReady = await isHttpListening(baseUrl, 1000);
      }
      if (!serverReady) {
        throw httpError(504, `Server sementara TRUELOVE gagal aktif di ${baseUrl} dalam 45 detik.`);
      }
    }

    let playwrightMod;
    try {
      playwrightMod = await import('playwright');
    } catch {
      throw httpError(500, 'Paket playwright belum terpasang di environment Node.js.');
    }

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'truelove-demo-cap-'));
    let recordedWebm = '';
    let trimStartSec = 0;
    const browser = await playwrightMod.chromium.launch({ headless: true });

    try {
      const recordBootMs = Date.now();
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        recordVideo: { dir: tmpDir, size: { width: 390, height: 844 } },
      });
      const page = await context.newPage();
      const targetUrl = `${baseUrl}/demo/${encodeURIComponent(templateId)}`;
      await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 }).catch(async () => {
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      });

      // 1) Tunggu konten utama template tampil (bukan body kosong / blank putih) + 0.8s stabilisasi
      await page
        .waitForFunction(
          () => {
            if (!document.body) return false;
            const textLen = (document.body.innerText || '').trim().length;
            const hasEl = Boolean(document.querySelector('main, section, button, img, svg, canvas'));
            return textLen > 0 || hasEl;
          },
          { timeout: 10000 },
        )
        .catch(() => {});
      await sleep(800);

      // Hitung titik potong awal agar blank putih loading browser terpotong bersih sambil menyisakan cover awal utuh
      trimStartSec = Math.max(0, (Date.now() - recordBootMs) / 1000 - 0.6);

      // 2) Suntikkan Visual Tap Ripple ringan (400ms, pointer-events: none, z-index: 999999)
      await page
        .evaluate(() => {
          if (!document.getElementById('__truelove-demo-tap-style')) {
            const style = document.createElement('style');
            style.id = '__truelove-demo-tap-style';
            style.textContent = `
              @keyframes __trueloveDemoTapAnim {
                0% { transform: translate(-50%, -50%) scale(0.35); opacity: 0.95; }
                55% { transform: translate(-50%, -50%) scale(1.15); opacity: 0.72; }
                100% { transform: translate(-50%, -50%) scale(1.75); opacity: 0; }
              }
            `;
            document.head.appendChild(style);
          }
          window.__showDemoTap = (x, y) => {
            const ring = document.createElement('div');
            ring.setAttribute('aria-hidden', 'true');
            ring.style.cssText = [
              'position:fixed',
              `left:${Math.round(x)}px`,
              `top:${Math.round(y)}px`,
              'width:46px',
              'height:46px',
              'border-radius:9999px',
              'background:rgba(255,255,255,0.34)',
              'border:2.5px solid rgba(255,255,255,0.92)',
              'box-shadow:0 0 18px rgba(255,255,255,0.45)',
              'pointer-events:none',
              'z-index:999999',
              'animation:__trueloveDemoTapAnim 400ms cubic-bezier(0.22,1,0.36,1) forwards',
            ].join(';');
            document.body.appendChild(ring);
            setTimeout(() => {
              ring.remove();
            }, 430);
          };
        })
        .catch(() => {});

      // Helper smooth scroll bertahap di dalam browser (langkah kecil tiap 16ms) sejauh deltaPx pada window atau inner scroll container
      const runAdaptiveSmoothScroll = async (direction, stepRatio = 0.65, durationMs = 880) => {
        return page
          .evaluate(
            ({ dir, ratio, durMs }) =>
              new Promise((resolve) => {
                const docEl = document.scrollingElement || document.documentElement;
                const findScrollContainer = () => {
                  let bestContainer = null;
                  let bestMax = 0;
                  for (const el of document.querySelectorAll('main, section, div')) {
                    if (el === docEl || el === document.body || el === document.documentElement) continue;
                    const diff = el.scrollHeight - el.clientHeight;
                    if (diff <= 100 || el.clientHeight < 240 || el.clientWidth < 200) continue;
                    const st = window.getComputedStyle(el);
                    const overflowY = st.overflowY;
                    if (overflowY !== 'auto' && overflowY !== 'scroll' && overflowY !== 'overlay') continue;
                    if (st.display === 'none' || st.visibility === 'hidden') continue;
                    if (diff > bestMax) {
                      bestMax = diff;
                      bestContainer = el;
                    }
                  }
                  return { bestContainer, bestMax };
                };

                const winMax = Math.max(
                  0,
                  (docEl ? docEl.scrollHeight : document.documentElement.scrollHeight) - window.innerHeight,
                );
                const { bestContainer, bestMax } = findScrollContainer();
                const useWindow = winMax > 100;
                const useContainer = !useWindow && Boolean(bestContainer) && bestMax > 100;

                if (!useWindow && !useContainer) {
                  resolve({ moved: false, atBottom: true, atTop: true, mode: 'none' });
                  return;
                }

                const maxScroll = useWindow ? winMax : bestMax;
                const viewH = useWindow ? window.innerHeight : bestContainer.clientHeight;
                const startTop = useWindow ? window.scrollY : bestContainer.scrollTop;
                const stepPx = Math.round(viewH * ratio);
                const targetTop =
                  dir === 'up' ? Math.max(0, startTop - stepPx) : Math.min(maxScroll, startTop + stepPx);

                if (Math.abs(targetTop - startTop) < 12) {
                  resolve({
                    moved: false,
                    atBottom: startTop >= maxScroll - 24,
                    atTop: startTop <= 24,
                    mode: useWindow ? 'window' : 'container',
                  });
                  return;
                }

                const startTime = performance.now();
                const tick = () => {
                  const elapsed = performance.now() - startTime;
                  const t = Math.min(1, Math.max(0, elapsed / Math.max(16, durMs)));
                  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                  const cur = startTop + (targetTop - startTop) * eased;
                  if (useWindow) {
                    window.scrollTo({ top: cur, behavior: 'instant' });
                  } else if (bestContainer) {
                    bestContainer.scrollTop = cur;
                  }
                  if (t < 1) {
                    setTimeout(tick, 16);
                  } else {
                    resolve({
                      moved: true,
                      atBottom: targetTop >= maxScroll - 24,
                      atTop: targetTop <= 24,
                      mode: useWindow ? 'window' : 'container',
                    });
                  }
                };
                tick();
              }),
            { dir: direction, ratio: stepRatio, durMs: durationMs },
          )
          .catch(() => ({ moved: false, atBottom: true, atTop: true, mode: 'none' }));
      };

      // 3) Smart Interactive Walkthrough Loop (~16 detik, 8-10 siklus aksi dengan jeda 1.5-1.9 detik)
      const walkthroughStartMs = Date.now();
      const targetWalkthroughMs = 16000;
      const maxCycles = 10;
      const clickedCoords = new Set();
      const actionLogs = [];
      let lastProgressSig = '';
      let lastBodySnapshot = '';
      let scrollingUp = false;

      // Tahan cover awal ~0.65s tambahan (total ~1.25s setelah titik potong) sebelum aksi pertama
      await sleep(650);

      for (let cycle = 1; cycle <= maxCycles; cycle++) {
        const elapsedMs = Date.now() - walkthroughStartMs;
        if (elapsedMs >= targetWalkthroughMs - 300) break;

        const pick = await page
          .evaluate(
            ({ clickedCoordList, prevProgressSig, prevBodySnap }) => {
              const vw = window.innerWidth;
              const vh = window.innerHeight;
              const clickedSet = new Set(clickedCoordList);
              const bodySnap = (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 600);

              const PROGRESS_RE =
                /(?:\b(?:buka|mulai|lanjut|next|berikutnya|continue|open|lihat|tap|klik|selanjutnya)\b|→)/i;
              const FORBIDDEN_RE =
                /(?:ulangi|reset|kembali|back|tutup|close|mute|unmute|pause|skip|exit|keluar|order|checkout|whatsapp|beli|harga|paket|share|bagikan|salin|copy)/i;

              const isExcludedChrome = (el, rect) => {
                if (rect.top < 60 && rect.height <= 56) return true;
                if (
                  el.closest(
                    'header, nav, [data-demo-bar], [class*="demo-bar" i], [class*="topbar" i], [class*="navbar" i], [class*="music" i], [class*="audio" i]',
                  )
                ) {
                  if (rect.top < 96 || rect.bottom > vh - 86) return true;
                }
                return false;
              };

              const isVisibleAndUncovered = (el) => {
                if (!(el instanceof Element)) return null;
                if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return null;
                if (el.tagName === 'A') {
                  const href = (el.getAttribute('href') || '').trim();
                  if (href && !href.startsWith('#') && !href.startsWith('javascript:')) return null;
                }
                const style = window.getComputedStyle(el);
                if (
                  style.display === 'none' ||
                  style.visibility === 'hidden' ||
                  style.pointerEvents === 'none' ||
                  Number.parseFloat(style.opacity || '1') <= 0.1
                ) {
                  return null;
                }
                const rect = el.getBoundingClientRect();
                if (rect.width <= 20 || rect.height <= 20) return null;
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                if (cx < 6 || cx > vw - 6 || cy < 56 || cy > vh - 10) return null;
                if (isExcludedChrome(el, rect)) return null;

                const topEl = document.elementFromPoint(cx, cy);
                if (!topEl) return null;
                if (topEl !== el && !el.contains(topEl) && !topEl.contains(el)) return null;

                const label = `${el.textContent || ''} ${el.getAttribute('aria-label') || ''}`
                  .replace(/\s+/g, ' ')
                  .trim();
                const coordKey = `${Math.round(cx / 25)}_${Math.round(cy / 25)}`;
                return { el, rect, cx: Math.round(cx), cy: Math.round(cy), label, coordKey };
              };

              // PRIORITAS 1: Elemen bertanda eksplisit [data-demo-click] yang belum pernah diklik
              const explicitCandidates = [];
              for (const el of document.querySelectorAll('[data-demo-click]')) {
                if (el.getAttribute('data-truelove-cap-explicit') === '1') continue;
                const info = isVisibleAndUncovered(el);
                if (!info) continue;
                const rawOrder = el.getAttribute('data-demo-click');
                const parsedOrder = rawOrder !== null && rawOrder.trim() !== '' ? Number(rawOrder) : Number.POSITIVE_INFINITY;
                explicitCandidates.push({
                  ...info,
                  order: Number.isFinite(parsedOrder) ? parsedOrder : Number.POSITIVE_INFINITY,
                });
              }
              if (explicitCandidates.length > 0) {
                explicitCandidates.sort((a, b) => a.order - b.order);
                const chosen = explicitCandidates[0];
                chosen.el.setAttribute('data-truelove-cap-explicit', '1');
                return {
                  kind: 'click',
                  priority: 1,
                  cx: chosen.cx,
                  cy: chosen.cy,
                  coordKey: chosen.coordKey,
                  label: chosen.label.slice(0, 60) || 'data-demo-click',
                  bodySnap,
                };
              }

              // PRIORITAS 2: Tombol pembuka & lanjut slide (<button>, <a>, [role="button"])
              const progressCandidates = [];
              for (const el of document.querySelectorAll('button, a, [role="button"]')) {
                const info = isVisibleAndUncovered(el);
                if (!info || !info.label) continue;
                if (FORBIDDEN_RE.test(info.label)) continue;
                if (!PROGRESS_RE.test(info.label)) continue;

                const progressSig = `${info.label.toLowerCase().slice(0, 40)}@${info.coordKey}`;
                // Boleh diklik ulang pada slide berikutnya jika posisi/teks berbeda ATAU teks halaman berubah
                if (progressSig === prevProgressSig && bodySnap === prevBodySnap) continue;

                const centerDist = Math.hypot((info.cx - vw / 2) / vw, (info.cy - vh * 0.62) / vh);
                const area = Math.min(info.rect.width * info.rect.height, 36000);
                const isNewPos = progressSig !== prevProgressSig ? 15000 : 0;
                progressCandidates.push({
                  ...info,
                  progressSig,
                  score: 100000 + isNewPos + area - centerDist * 6000,
                });
              }
              if (progressCandidates.length > 0) {
                progressCandidates.sort((a, b) => b.score - a.score);
                const chosen = progressCandidates[0];
                return {
                  kind: 'click',
                  priority: 2,
                  cx: chosen.cx,
                  cy: chosen.cy,
                  coordKey: chosen.coordKey,
                  progressSig: chosen.progressSig,
                  label: chosen.label.slice(0, 60),
                  bodySnap,
                };
              }

              // PRIORITAS 3: Kartu / amplop / item interaktif (cursor pointer / button / onclick) di koordinat grid baru
              const cardCandidates = [];
              const seenEls = new Set();
              const rawInteractive = document.querySelectorAll(
                '[role="button"], button, [onclick], article, figure, li, div, label',
              );
              for (const el of rawInteractive) {
                if (seenEls.has(el)) continue;
                seenEls.add(el);
                if (el.getAttribute('data-truelove-cap-card') === '1') continue;

                const isNative = el.matches('[role="button"], button, [onclick]');
                if (!isNative) {
                  const st = window.getComputedStyle(el);
                  if (st.cursor !== 'pointer') continue;
                }

                const info = isVisibleAndUncovered(el);
                if (!info) continue;
                // Abaikan container raksasa hampir satu layar penuh
                if (info.rect.width > vw * 0.96 && info.rect.height > vh * 0.72) continue;
                if (info.label && FORBIDDEN_RE.test(info.label)) continue;
                if (clickedSet.has(info.coordKey)) continue;

                // Utamakan kartu/item berukuran sedang yang enak dilihat di tengah viewport
                const area = info.rect.width * info.rect.height;
                const centerDist = Math.hypot((info.cx - vw / 2) / vw, (info.cy - vh * 0.5) / vh);
                const nativeBonus = isNative ? 18000 : 0;
                const score = nativeBonus + Math.min(area, 38000) - centerDist * 8000;
                cardCandidates.push({ ...info, score });
              }
              if (cardCandidates.length > 0) {
                cardCandidates.sort((a, b) => b.score - a.score);
                const chosen = cardCandidates[0];
                chosen.el.setAttribute('data-truelove-cap-card', '1');
                return {
                  kind: 'click',
                  priority: 3,
                  cx: chosen.cx,
                  cy: chosen.cy,
                  coordKey: chosen.coordKey,
                  label: chosen.label.slice(0, 60) || 'interactive-card',
                  bodySnap,
                };
              }

              // PRIORITAS 4: Scroll adaptif jika halaman dapat di-scroll (> innerHeight + 100)
              const docEl = document.scrollingElement || document.documentElement;
              const winMax = Math.max(
                0,
                (docEl ? docEl.scrollHeight : document.documentElement.scrollHeight) - window.innerHeight,
              );
              let canScroll = winMax > 100;
              let atBottom = winMax <= 100 || window.scrollY >= winMax - 24;
              let atTop = window.scrollY <= 24;
              if (!canScroll) {
                for (const el of document.querySelectorAll('main, section, div')) {
                  if (el === docEl || el === document.body || el === document.documentElement) continue;
                  const diff = el.scrollHeight - el.clientHeight;
                  if (diff <= 100 || el.clientHeight < 240 || el.clientWidth < 200) continue;
                  const st = window.getComputedStyle(el);
                  if (st.overflowY !== 'auto' && st.overflowY !== 'scroll' && st.overflowY !== 'overlay') continue;
                  if (st.display === 'none' || st.visibility === 'hidden') continue;
                  canScroll = true;
                  atBottom = el.scrollTop >= diff - 24;
                  atTop = el.scrollTop <= 24;
                  break;
                }
              }

              return {
                kind: canScroll ? 'scroll' : 'idle',
                priority: 4,
                atBottom,
                atTop,
                bodySnap,
              };
            },
            {
              clickedCoordList: [...clickedCoords],
              prevProgressSig: lastProgressSig,
              prevBodySnap: lastBodySnapshot,
            },
          )
          .catch(() => ({ kind: 'idle', priority: 4, atBottom: true, atTop: true, bodySnap: '' }));

        if (pick.kind === 'click') {
          await page
            .evaluate(({ x, y }) => {
              if (typeof window.__showDemoTap === 'function') {
                window.__showDemoTap(x, y);
              }
            }, { x: pick.cx, y: pick.cy })
            .catch(() => {});
          await sleep(70);
          await page.mouse.click(pick.cx, pick.cy).catch(() => {});

          if (pick.priority === 3 && pick.coordKey) {
            clickedCoords.add(pick.coordKey);
          }
          if (pick.priority === 2 && pick.progressSig) {
            lastProgressSig = pick.progressSig;
          }
          lastBodySnapshot = pick.bodySnap || '';
          actionLogs.push(`P${pick.priority}:${pick.label}`);

          // Jeda 1.65s (atau sisa waktu) agar animasi transisi template tampil utuh
          const remainingMs = targetWalkthroughMs - (Date.now() - walkthroughStartMs);
          if (remainingMs > 250) {
            await sleep(Math.min(1650, remainingMs));
          }
        } else if (pick.kind === 'scroll') {
          if (pick.atBottom) scrollingUp = true;
          else if (pick.atTop) scrollingUp = false;
          const dir = scrollingUp ? 'up' : 'down';
          const scrollRes = await runAdaptiveSmoothScroll(dir, 0.65, 880);
          if (scrollRes.atBottom) scrollingUp = true;
          else if (scrollRes.atTop) scrollingUp = false;
          actionLogs.push(`P4:scroll-${dir}`);

          const remainingMs = targetWalkthroughMs - (Date.now() - walkthroughStartMs);
          if (remainingMs > 250) {
            await sleep(Math.min(780, remainingMs));
          }
        } else {
          // Tidak ada aksi baru & tidak scrollable: tunggu tenang agar animasi ambient tetap terekam
          const remainingMs = targetWalkthroughMs - (Date.now() - walkthroughStartMs);
          if (remainingMs <= 250) break;
          await sleep(Math.min(1550, remainingMs));
        }
      }

      // Pastikan total walkthrough minimal ~15.5 detik agar klip tidak terlalu pendek
      const finalRemainingMs = 15600 - (Date.now() - walkthroughStartMs);
      if (finalRemainingMs > 200) {
        await sleep(Math.min(finalRemainingMs, 2200));
      }

      const videoObj = page.video();
      await page.close();
      await context.close();
      if (videoObj) {
        recordedWebm = await videoObj.path();
      }
      console.info(
        `[TRUELOVE Video API] Capture ${templateId} selesai (trimStart=${trimStartSec.toFixed(2)}s, dur=${((Date.now() - walkthroughStartMs) / 1000).toFixed(1)}s, aksi=${actionLogs.length}: ${actionLogs.join(' -> ') || 'ambient'}).`,
      );
    } finally {
      await browser.close();
    }

    if (!recordedWebm || !fs.existsSync(recordedWebm)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      throw httpError(500, 'Playwright gagal menghasilkan file rekaman sementara.');
    }

    // Konversi WebM -> H.264 30fps CFR MP4 bersih memakai biner statis ffmpeg milik Remotion + auto-trim -ss
    const ffmpegArgs = [
      '-y',
      '-i',
      recordedWebm,
      ...(trimStartSec > 0.05 ? ['-ss', trimStartSec.toFixed(2)] : []),
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '20',
      '-pix_fmt',
      'yuv420p',
      '-r',
      '30',
      '-vsync',
      'cfr',
      '-movflags',
      '+faststart',
      '-an',
      outputMp4,
    ];
    await runRemotionFfmpeg(rootDir, ffmpegArgs, 120000);

    fs.rmSync(tmpDir, { recursive: true, force: true });

    const clipDur = probeMediaDurationSec(studioDir, outputMp4) ?? 16;
    const timeline = readTimelineData(rootDir);
    const demoSegSec = Math.max(
      2,
      (timeline.segments?.demo?.endSec ?? 14.2) - (timeline.segments?.demo?.startSec ?? 3.6),
    );
    const nextTimeline = writeTimelineData(rootDir, {
      ...timeline,
      templateCode: templateId,
      demoVideoFile: `assets/demos/${templateId}.mp4`,
      demoClipDurationSec: clipDur,
      demoPlaybackRate: computeSafeDemoPlaybackRate(timeline.demoSpeedMode, clipDur, demoSegSec),
    });

    return {
      ok: true,
      templateId,
      demoVideoFile: `assets/demos/${templateId}.mp4`,
      durationSec: clipDur,
      timeline: nextTimeline,
    };
  } finally {
    if (spawnedServer) {
      try {
        spawnedServer.kill('SIGTERM');
      } catch {
        /* abaikan */
      }
    }
  }
}

/* ---------- 3. POST /api/local/video/upload-audio ---------- */

export function processUploadAudioAction(rootDir, payload) {
  const type = String(payload?.type ?? payload?.kind ?? '').trim().toLowerCase();
  const rawFilename = String(payload?.filename ?? payload?.originalName ?? '').trim();
  const originalName = path.basename(rawFilename) || (type === 'vn' ? 'vn-ceo.m4a' : 'bgm.mp3');
  const rawBase64 = String(payload?.dataBase64 ?? payload?.base64 ?? payload?.data ?? '').trim();

  if (type !== 'vn' && type !== 'bgm') {
    throw httpError(400, 'Field type/kind harus "vn" atau "bgm".');
  }
  if (!rawFilename || !rawBase64) {
    throw httpError(400, 'File audio (filename & dataBase64) wajib diisi.');
  }

  const dataUriMatch = rawBase64.match(/^data:([^;]+);base64,/i);
  const mimeFromUri = dataUriMatch?.[1]?.toLowerCase() ?? '';
  let ext = path.extname(originalName).toLowerCase();
  if (!ext && mimeFromUri && MIME_TO_AUDIO_EXT[mimeFromUri]) {
    ext = MIME_TO_AUDIO_EXT[mimeFromUri];
  }
  if (!ALLOWED_AUDIO_EXTS.has(ext)) {
    throw httpError(400, `Ekstensi audio "${ext || '(kosong)'}" tidak didukung. Gunakan .m4a, .mp3, .wav, .ogg, atau .aac.`);
  }

  const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!cleanBase64) {
    throw httpError(400, 'Payload base64 audio kosong.');
  }
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0) {
    throw httpError(400, 'File audio kosong atau base64 tidak valid.');
  }
  if (buffer.length > MAX_AUDIO_UPLOAD_BYTES) {
    throw httpError(413, 'Ukuran file audio melebihi batas 50 MB.');
  }

  const { studioDir, assetsDir } = studioPaths(rootDir);
  if (!fs.existsSync(studioDir)) {
    throw httpError(500, 'Folder video-studio/ tidak ditemukan.');
  }
  fs.mkdirSync(assetsDir, { recursive: true });

  // Hapus file aktif lama (vn-active.* / vo-upload.* atau bgm-active.* / bgm-upload.*) agar tidak menumpuk
  const cleanupRe = type === 'vn' ? /^(?:vn-active|vo-upload)\.[a-z0-9]+$/i : /^(?:bgm-active|bgm-upload)\.[a-z0-9]+$/i;
  for (const existing of fs.readdirSync(assetsDir)) {
    if (!cleanupRe.test(existing)) continue;
    try {
      fs.unlinkSync(assertInsideDir(assetsDir, existing));
    } catch {
      /* abaikan jika sudah terhapus */
    }
  }

  const targetName = `${type === 'vn' ? 'vn-active' : 'bgm-active'}${ext}`;
  const fullPath = assertInsideDir(assetsDir, targetName);
  fs.writeFileSync(fullPath, buffer);

  if (!fs.existsSync(fullPath)) {
    throw httpError(500, `Gagal memverifikasi file tersimpan di video-studio/public/assets/${targetName}.`);
  }
  const stat = fs.statSync(fullPath);
  if (stat.size <= 0) {
    throw httpError(500, 'File audio tersimpan berukuran 0 byte.');
  }

  const relativePath = `assets/${targetName}`;
  const timeline = readTimelineData(rootDir);
  const nextTimeline = writeTimelineData(rootDir, {
    ...timeline,
    ...(type === 'vn'
      ? { voFile: relativePath, voOriginalName: originalName, voStartSec: 0 }
      : { bgmFile: relativePath, bgmOriginalName: originalName }),
  });

  console.info(
    `[TRUELOVE Video API] Upload ${type.toUpperCase()} tersimpan -> video-studio/public/${relativePath} (${stat.size} bytes, asli: ${originalName}).`,
  );

  return {
    ok: true,
    type,
    kind: type,
    filename: targetName,
    originalName,
    relativePath,
    assetPath: relativePath,
    sizeBytes: stat.size,
    updatedAt: stat.mtime.toISOString(),
    timeline: nextTimeline,
  };
}

/* ---------- 3b. POST /api/local/video/update-timeline ---------- */

function sanitizeWordTimings(rawWords = []) {
  if (!Array.isArray(rawWords)) return [];
  let prevEndMs = 0;
  return rawWords
    .map((item) => {
      const word = normalizeSubtitleText(item?.word ?? item?.text ?? '');
      const hasMs = Number.isFinite(Number(item?.startMs)) && Number.isFinite(Number(item?.endMs));
      const rawStartMs = hasMs ? Number(item.startMs) : Number(item?.startSec) * 1000;
      const rawEndMs = hasMs ? Number(item.endMs) : Number(item?.endSec) * 1000;
      const startMs = Number.isFinite(rawStartMs) ? Math.max(0, Math.round(rawStartMs)) : 0;
      const endMs = Number.isFinite(rawEndMs) ? Math.max(startMs + 35, Math.round(rawEndMs)) : startMs + 220;
      return { word, startMs, endMs };
    })
    .filter((w) => w.word.length > 0)
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs)
    .map((w) => {
      const sMs = Math.max(prevEndMs, w.startMs);
      const eMs = Math.max(sMs + 35, w.endMs);
      prevEndMs = eMs;
      return {
        word: w.word,
        startMs: sMs,
        endMs: eMs,
        startSec: round3(sMs / 1000),
        endSec: round3(eMs / 1000),
      };
    });
}

export function processUpdateTimelineAction(rootDir, payload) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload JSON tidak valid.');
  }
  const current = readTimelineData(rootDir);
  const next = { ...current };

  if (typeof payload.templateCode === 'string' && SAFE_ID_RE.test(payload.templateCode.trim())) {
    next.templateCode = payload.templateCode.trim().toLowerCase();
  }
  if (typeof payload.templateTitle === 'string' && payload.templateTitle.trim()) {
    next.templateTitle = payload.templateTitle.trim().slice(0, 80);
  }
  if (typeof payload.coupleNames === 'string' && payload.coupleNames.trim()) {
    next.coupleNames = payload.coupleNames.trim().slice(0, 80);
  }
  if (typeof payload.anniversaryLabel === 'string' && payload.anniversaryLabel.trim()) {
    next.anniversaryLabel = payload.anniversaryLabel.trim().slice(0, 80);
  }
  if (typeof payload.hookText === 'string' && payload.hookText.trim()) {
    next.hookText = payload.hookText.trim().slice(0, 140);
  }
  if (Array.isArray(payload.highlights) && payload.highlights.length > 0) {
    next.highlights = payload.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 3);
  }
  if (typeof payload.ctaTitle === 'string' && payload.ctaTitle.trim()) {
    next.ctaTitle = payload.ctaTitle.trim().slice(0, 100);
  }
  if (typeof payload.ctaButton === 'string' && payload.ctaButton.trim()) {
    next.ctaButton = payload.ctaButton.trim().slice(0, 60);
  }
  if (typeof payload.demoVideoFile === 'string' && payload.demoVideoFile.startsWith('assets/')) {
    next.demoVideoFile = payload.demoVideoFile.trim();
  }
  if (typeof payload.videoStyle === 'string') {
    const normalizedStyle = normalizeVideoStyleValue(payload.videoStyle);
    if (normalizedStyle) {
      next.videoStyle = normalizedStyle;
    }
  }
  if (typeof payload.visualTheme === 'string' && VALID_VISUAL_THEMES.has(payload.visualTheme.trim())) {
    next.visualTheme = payload.visualTheme.trim();
  }
  if (typeof payload.fontPreset === 'string' && VALID_FONT_PRESETS.has(payload.fontPreset.trim())) {
    next.fontPreset = payload.fontPreset.trim();
  }
  if (typeof payload.subtitleStyle === 'string' && VALID_SUBTITLE_STYLES.has(payload.subtitleStyle.trim())) {
    next.subtitleStyle = payload.subtitleStyle.trim();
  }
  if (typeof payload.subtitlePosition === 'string' && VALID_SUBTITLE_POSITIONS.has(payload.subtitlePosition.trim())) {
    next.subtitlePosition = payload.subtitlePosition.trim();
  }
  if (typeof payload.particleEffect === 'string' && VALID_PARTICLE_EFFECTS.has(payload.particleEffect.trim())) {
    next.particleEffect = payload.particleEffect.trim();
  }
  if (typeof payload.demoSpeedMode === 'string') {
    const normalizedSpeedMode = normalizeDemoSpeedModeValue(payload.demoSpeedMode);
    if (normalizedSpeedMode) {
      next.demoSpeedMode = normalizedSpeedMode;
    }
  }
  if (typeof payload.energyLevel === 'string' && payload.energyLevel.trim()) {
    next.energyLevel = payload.energyLevel.trim().toLowerCase().slice(0, 32);
  }
  if (typeof payload.creativeAngle === 'string' && payload.creativeAngle.trim()) {
    next.creativeAngle = payload.creativeAngle.trim().toLowerCase().slice(0, 48);
  }
  if (payload.extractedPalette && typeof payload.extractedPalette === 'object') {
    next.extractedPalette = payload.extractedPalette;
  }
  if (Array.isArray(payload.subtitles)) {
    next.subtitles = sanitizeSubtitleCues(payload.subtitles);
    // Bangun ulang array words otomatis dari teks subtitle terbaru jika words tidak dikirim eksplisit
    if (!Array.isArray(payload.words)) {
      next.words = rebuildWordsFromSubtitles(next.subtitles);
    }
  }
  if (Array.isArray(payload.words)) {
    next.words = sanitizeWordTimings(payload.words);
  }
  const nextScript = sanitizeScriptSegments(payload.scriptSegments);
  if (nextScript) {
    next.scriptSegments = nextScript;
  }
  if (payload.segments && typeof payload.segments === 'object') {
    const segKeys = ['hook', 'demo', 'highlights', 'cta'];
    const validAll = segKeys.every(
      (k) =>
        payload.segments[k] &&
        Number.isFinite(Number(payload.segments[k].startSec)) &&
        Number.isFinite(Number(payload.segments[k].endSec)),
    );
    if (validAll) {
      next.segments = {
        hook: { startSec: round2(Number(payload.segments.hook.startSec)), endSec: round2(Number(payload.segments.hook.endSec)) },
        demo: { startSec: round2(Number(payload.segments.demo.startSec)), endSec: round2(Number(payload.segments.demo.endSec)) },
        highlights: {
          startSec: round2(Number(payload.segments.highlights.startSec)),
          endSec: round2(Number(payload.segments.highlights.endSec)),
        },
        cta: { startSec: round2(Number(payload.segments.cta.startSec)), endSec: round2(Number(payload.segments.cta.endSec)) },
      };
    }
  }
  if (typeof payload.bgmVolume === 'number' && Number.isFinite(payload.bgmVolume)) {
    next.bgmVolume = round2(clamp(payload.bgmVolume, 0, 1));
  }
  if (typeof payload.voVolume === 'number' && Number.isFinite(payload.voVolume)) {
    next.voVolume = round2(clamp(payload.voVolume, 0, 1));
  }

  // Pastikan demoPlaybackRate selalu >= 1.0x sesuai demoSpeedMode terbaru
  const updatedDemoSegSec = Math.max(
    1.5,
    (next.segments?.demo?.endSec ?? 14.2) - (next.segments?.demo?.startSec ?? 3.6),
  );
  next.demoPlaybackRate = computeSafeDemoPlaybackRate(
    next.demoSpeedMode,
    next.demoClipDurationSec,
    updatedDemoSegSec,
  );

  const saved = writeTimelineData(rootDir, next);
  return { ok: true, timeline: saved };
}

/* ---------- 3c. POST /api/local/video/select-template ---------- */

export function processSelectTemplateAction(rootDir, payload, resolvedWebPath, extractVisualProfileFn) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload JSON tidak valid.');
  }
  const templateId = String(payload.templateId ?? payload.templateCode ?? '').trim().toLowerCase();
  if (!templateId || !SAFE_ID_RE.test(templateId)) {
    throw httpError(400, 'templateId tidak valid.');
  }

  const current = readTimelineData(rootDir);
  const { demosDir, assetsDir } = studioPaths(rootDir);
  const extractedPalette =
    typeof extractVisualProfileFn === 'function'
      ? extractVisualProfileFn(resolvedWebPath, templateId)
      : current.extractedPalette;

  const requestedTheme = String(payload.visualTheme ?? '').trim();
  const visualTheme = VALID_VISUAL_THEMES.has(requestedTheme)
    ? requestedTheme
    : VALID_VISUAL_THEMES.has(current.visualTheme)
      ? current.visualTheme
      : 'auto';

  let demoVideoFile = current.demoVideoFile;
  let demoClipDurationSec = current.demoClipDurationSec;
  const cachedDemoPath = path.join(demosDir, `${templateId}.mp4`);
  const legacyDemoPath = path.join(assetsDir, `demo-${templateId}.mp4`);
  if (fs.existsSync(cachedDemoPath)) {
    demoVideoFile = `assets/demos/${templateId}.mp4`;
    const probed = probeMediaDurationSec(studioPaths(rootDir).studioDir, cachedDemoPath);
    if (probed) demoClipDurationSec = probed;
  } else if (fs.existsSync(legacyDemoPath)) {
    demoVideoFile = `assets/demo-${templateId}.mp4`;
    const probed = probeMediaDurationSec(studioPaths(rootDir).studioDir, legacyDemoPath);
    if (probed) demoClipDurationSec = probed;
  }

  const demoSegSec = Math.max(
    1.5,
    (current.segments?.demo?.endSec ?? 14.2) - (current.segments?.demo?.startSec ?? 3.6),
  );

  const next = {
    ...current,
    templateCode: templateId,
    ...(typeof payload.templateTitle === 'string' && payload.templateTitle.trim()
      ? { templateTitle: payload.templateTitle.trim().slice(0, 80) }
      : {}),
    demoVideoFile,
    demoClipDurationSec,
    demoPlaybackRate: computeSafeDemoPlaybackRate(current.demoSpeedMode, demoClipDurationSec, demoSegSec),
    extractedPalette,
    visualTheme,
  };

  const saved = writeTimelineData(rootDir, next);
  return {
    ok: true,
    templateId,
    extractedPalette,
    visualTheme,
    timeline: saved,
  };
}

/* ---------- 4. POST /api/local/video/sync-vn ---------- */

export async function processSyncVnAction(rootDir, payload = {}) {
  const { studioDir, publicDir, assetsDir } = studioPaths(rootDir);
  const current = readTimelineData(rootDir);

  // Terapkan metadata opsional bila ikut dikirim (pertahankan voFile & voOriginalName aktif dari timeline-data.json)
  const merged = {
    ...current,
    ...(typeof payload.templateCode === 'string' && SAFE_ID_RE.test(payload.templateCode.trim())
      ? { templateCode: payload.templateCode.trim().toLowerCase() }
      : {}),
    ...(typeof payload.templateTitle === 'string' && payload.templateTitle.trim()
      ? { templateTitle: payload.templateTitle.trim().slice(0, 80) }
      : {}),
    ...(typeof payload.hookText === 'string' && payload.hookText.trim()
      ? { hookText: payload.hookText.trim().slice(0, 140) }
      : {}),
    ...(Array.isArray(payload.highlights) && payload.highlights.length > 0
      ? { highlights: payload.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 3) }
      : {}),
    ...(typeof payload.ctaTitle === 'string' && payload.ctaTitle.trim()
      ? { ctaTitle: payload.ctaTitle.trim().slice(0, 100) }
      : {}),
    ...(typeof payload.ctaButton === 'string' && payload.ctaButton.trim()
      ? { ctaButton: payload.ctaButton.trim().slice(0, 60) }
      : {}),
    ...(typeof payload.voFile === 'string' && payload.voFile.startsWith('assets/')
      ? { voFile: payload.voFile.trim() }
      : {}),
    ...(typeof payload.bgmFile === 'string' && payload.bgmFile.startsWith('assets/')
      ? { bgmFile: payload.bgmFile.trim() }
      : {}),
    ...(typeof payload.demoVideoFile === 'string' && payload.demoVideoFile.startsWith('assets/')
      ? { demoVideoFile: payload.demoVideoFile.trim() }
      : {}),
    ...(typeof payload.visualTheme === 'string' && VALID_VISUAL_THEMES.has(payload.visualTheme.trim())
      ? { visualTheme: payload.visualTheme.trim() }
      : {}),
    ...(sanitizeScriptSegments(payload.scriptSegments)
      ? { scriptSegments: sanitizeScriptSegments(payload.scriptSegments) }
      : {}),
  };

  let voRel = String(merged.voFile ?? '').trim();
  let voFullPath = voRel ? assertInsideDir(publicDir, voRel) : '';
  if (!voRel || !fs.existsSync(voFullPath)) {
    const diskVn = findActiveAssetOnDisk(assetsDir, 'vn-active');
    if (diskVn) {
      voRel = diskVn.relativePath;
      voFullPath = diskVn.fullPath;
      merged.voFile = voRel;
    }
  }

  if (!voRel) {
    throw httpError(400, 'Upload file VN terlebih dahulu sebelum menjalankan Sinkronisasi Whisper.');
  }
  if (!fs.existsSync(voFullPath) || fs.statSync(voFullPath).size <= 0) {
    throw httpError(404, `File VN tidak ditemukan atau kosong di video-studio/public/${voRel}. Upload ulang file VN Anda.`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'truelove-vn-sync-'));
  const wavPath = path.join(tmpDir, 'vn-16k.wav');

  try {
    // 1. Konversi VN ke 16kHz mono 16-bit WAV memakai npx remotion ffmpeg
    await runCommandAsync(
      'npx',
      ['remotion', 'ffmpeg', '-y', '-i', voFullPath, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wavPath],
      { cwd: studioDir, timeoutMs: 90000 },
    );

    const voDurationSec = computePcm16Mono16kDurationSec(wavPath) ?? probeMediaDurationSec(studioDir, wavPath) ?? 18;

    // 2. Transkripsi offline lokal memakai @remotion/install-whisper-cpp (language: 'id', model: 'small') di video-studio/
    const transcribeScript = path.join(studioDir, 'scripts/transcribe-vn.mjs');
    if (!fs.existsSync(transcribeScript)) {
      throw httpError(500, 'Skrip video-studio/scripts/transcribe-vn.mjs tidak ditemukan.');
    }

    const { stdout } = await runCommandAsync('node', [transcribeScript, wavPath], {
      cwd: studioDir,
      timeoutMs: 240000,
    });

    let whisperResult;
    try {
      const jsonLine = stdout.trim().slice(stdout.indexOf('{'));
      whisperResult = JSON.parse(jsonLine);
    } catch {
      throw httpError(500, 'Gagal membaca output JSON dari Whisper lokal.');
    }

    const rawWords = reconstructWhisperWords(whisperResult.captions ?? []);
    const activeScriptSegments = sanitizeScriptSegments(merged.scriptSegments);
    const alignedWords = activeScriptSegments
      ? alignWordSpellingWithScript(rawWords, activeScriptSegments)
      : rawWords;
    const words = sanitizeWordTimings(
      alignedWords.map((w) => ({
        word: w.text,
        startSec: w.startSec,
        endSec: w.endSec,
      })),
    );
    const subtitles = groupWordsIntoSubtitles(alignedWords);
    const ctaTailSec = typeof merged.ctaTailSec === 'number' && merged.ctaTailSec >= 0 ? merged.ctaTailSec : 1.2;
    const { durationInSeconds, segments, breathPauseCount, alignmentMode } = alignFourScenesToWords(
      alignedWords,
      activeScriptSegments,
      voDurationSec,
      ctaTailSec,
    );

    // Hitung ulang playbackRate klip demo otomatis (terkunci >= 1.0x sesuai demoSpeedMode)
    const demoClipSec =
      typeof merged.demoClipDurationSec === 'number' && merged.demoClipDurationSec > 0 ? merged.demoClipDurationSec : 16;
    const demoSegSec = Math.max(1.5, segments.demo.endSec - segments.demo.startSec);
    const demoPlaybackRate = computeSafeDemoPlaybackRate(merged.demoSpeedMode, demoClipSec, demoSegSec);

    const nextTimeline = writeTimelineData(rootDir, {
      ...merged,
      voFile: voRel,
      ...(merged.voOriginalName ? { voOriginalName: merged.voOriginalName } : {}),
      ...(merged.bgmOriginalName ? { bgmOriginalName: merged.bgmOriginalName } : {}),
      ...(activeScriptSegments ? { scriptSegments: activeScriptSegments } : {}),
      voStartSec: 0,
      voDurationSec,
      ctaTailSec,
      durationInSeconds,
      segments,
      demoClipDurationSec: demoClipSec,
      demoPlaybackRate,
      words,
      subtitles,
    });

    return {
      ok: true,
      voDurationSec,
      durationInSeconds,
      segments,
      words,
      subtitles,
      breathPauseCount,
      alignmentMode,
      timeline: nextTimeline,
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/* ---------- 5. POST /api/local/video/open-studio ---------- */

export async function processOpenStudioAction(rootDir) {
  const { studioDir } = studioPaths(rootDir);
  if (!fs.existsSync(studioDir)) {
    throw httpError(500, 'Folder video-studio/ tidak ditemukan.');
  }

  const alreadyRunning = await isHttpListening(`http://127.0.0.1:${STUDIO_PORT}`, 700);
  if (alreadyRunning) {
    return { ok: true, running: true, alreadyRunning: true, url: STUDIO_URL };
  }

  console.info(`[TRUELOVE Video API] Menyalakan Remotion Studio di ${STUDIO_URL}...`);
  const child = spawn('npm', ['run', 'dev', '--', '--port', String(STUDIO_PORT)], {
    cwd: studioDir,
    env: process.env,
    detached: true,
    stdio: 'ignore',
  });
  child.unref();

  let ready = false;
  const deadline = Date.now() + 18000;
  while (Date.now() < deadline && !ready) {
    await sleep(600);
    ready = await isHttpListening(`http://127.0.0.1:${STUDIO_PORT}`, 700);
  }

  return {
    ok: true,
    running: ready,
    alreadyRunning: false,
    url: STUDIO_URL,
  };
}

/* ---------- 6. POST /api/local/video/render ---------- */

export async function processRenderVideoAction(rootDir, payload = {}) {
  const { studioDir, rendersDir, brandMotionPath } = studioPaths(rootDir);
  if (!fs.existsSync(studioDir)) {
    throw httpError(500, 'Folder video-studio/ tidak ditemukan.');
  }
  fs.mkdirSync(rendersDir, { recursive: true });

  const requestedComp = String(payload.compositionId ?? '').trim();
  const isBrandMotion = VALID_BRAND_MOTION_COMPOSITION_IDS.has(requestedComp);
  const compositionId = isBrandMotion ? requestedComp : 'TrueloveShowcase';

  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const stamp = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
    '-',
    String(now.getUTCHours()).padStart(2, '0'),
    String(now.getUTCMinutes()).padStart(2, '0'),
    String(now.getUTCSeconds()).padStart(2, '0'),
  ].join('');

  let filenamePrefix = 'truelove';
  let propsFlag = '--props=./src/timeline-data.json';

  if (isBrandMotion) {
    const target = resolveBrandMotionTarget(rootDir, compositionId);
    filenamePrefix = target.compositionId;
    propsFlag = target.propsFlag;
    if (payload.brandMotionProps && typeof payload.brandMotionProps === 'object') {
      processUpdateBrandMotionPropsAction(rootDir, {
        ...payload.brandMotionProps,
        compositionId: target.compositionId,
      });
    } else if (!fs.existsSync(target.filePath)) {
      writeBrandMotionProps(rootDir, target.defaults, target.compositionId);
    }
  } else {
    const timeline = readTimelineData(rootDir);
    const rawTemplateId = String(payload.templateId || timeline.templateCode || 'truelove').trim().toLowerCase();
    filenamePrefix = SAFE_ID_RE.test(rawTemplateId) ? rawTemplateId : 'truelove';
  }

  const filename = `${filenamePrefix}-${stamp}.mp4`;
  const fullOutPath = assertInsideDir(rendersDir, filename);
  const relFromStudio = `../outputs/videos/${filename}`;

  console.info(`[TRUELOVE Video API] Merender ${compositionId} (${propsFlag}) -> ${relFromStudio} ...`);
  await runCommandAsync(
    'npx',
    ['remotion', 'render', compositionId, relFromStudio, propsFlag, '--concurrency=50%'],
    {
      cwd: studioDir,
      timeoutMs: 360000,
    },
  );

  if (!fs.existsSync(fullOutPath)) {
    throw httpError(500, 'Proses render selesai namun file MP4 output tidak ditemukan.');
  }
  const st = fs.statSync(fullOutPath);

  return {
    ok: true,
    compositionId,
    filename,
    url: `/outputs/videos/${encodeURIComponent(filename)}`,
    sizeBytes: st.size,
  };
}

/* ---------- 10. POST /api/local/video/brand-motion-props & upload-brand-image ---------- */

export function processUpdateBrandMotionPropsAction(rootDir, payload = {}) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload brand motion props tidak valid.');
  }
  const compId = normalizeBrandMotionCompId(payload.compositionId);
  const current = readBrandMotionProps(rootDir, compId);
  const next = { ...current };
  const limits = {
    senderName: 48,
    recipientName: 48,
    customSlug: 80,
    notifMessage: 140,
    hookHeadline: 140,
    rawNoteSnippet: 200,
    websiteTitle: 96,
    letterQuote: 260,
    milestoneBadge: 60,
    songTitle: 96,
    audioUrl: 260,
    photo1: 260,
    photo2: 260,
    photo3: 260,
    replyBubble1: 140,
    replyBubble2: 140,
    replyBubble3: 140,
    ctaHeadline: 140,
    ctaSubtext: 120,
    pkgBasicName: 48,
    pkgBasicPrice: 32,
    pkgBasicMeta: 120,
    pkgTextName: 48,
    pkgTextPrice: 32,
    pkgTextMeta: 120,
    pkgMusicName: 48,
    pkgMusicPrice: 32,
    pkgMusicMeta: 120,
    pkgMurahName: 48,
    pkgMurahPrice: 32,
    pkgMurahMeta: 140,
    pkgEffortName: 48,
    pkgEffortPrice: 32,
    pkgEffortMeta: 200,
    addonLabel: 96,
    addonDesc: 160,
    voAct1Text: 600,
    voAct2Text: 600,
    voAct3Text: 600,
    voAct4Text: 600,
    voAct1Url: 280,
    voAct2Url: 280,
    voAct3Url: 280,
    voAct4Url: 280,
  };

  for (const [key, maxLen] of Object.entries(limits)) {
    if (typeof payload[key] === 'string' && key in current) {
      const cleaned = payload[key].trim().slice(0, maxLen);
      const allowEmpty =
        key === 'audioUrl' ||
        key.startsWith('photo') ||
        key.startsWith('voAct');
      if (cleaned.length > 0 || allowEmpty) {
        next[key] = cleaned;
      }
    }
  }

  if (typeof payload.voVoice === 'string' && VALID_BRAND_VO_VOICES.has(payload.voVoice.trim())) {
    next.voVoice = payload.voVoice.trim();
  }
  if (typeof payload.voPitch === 'string') {
    const rawPitch = payload.voPitch.trim();
    if (SAFE_VO_PITCH_RE.test(rawPitch)) {
      const n = clamp(Number.parseInt(rawPitch.replace(/hz$/i, ''), 10), -30, 30);
      next.voPitch = `${n >= 0 ? '+' : ''}${n}Hz`;
    }
  }
  if (typeof payload.voRate === 'string') {
    const rawRate = payload.voRate.trim();
    if (rawRate === '0%') {
      next.voRate = '+0%';
    } else if (SAFE_VO_RATE_RE.test(rawRate)) {
      const n = clamp(Number.parseInt(rawRate.slice(0, -1), 10), -40, 40);
      next.voRate = `${n >= 0 ? '+' : ''}${n}%`;
    }
  }
  for (const durKey of ['voAct1DurationSec', 'voAct2DurationSec', 'voAct3DurationSec', 'voAct4DurationSec']) {
    const num = Number(payload[durKey]);
    if (Number.isFinite(num) && num >= 0 && num <= 30) {
      next[durKey] = round2(num);
    }
  }
  if (payload.sfxVolume !== undefined && payload.sfxVolume !== null && payload.sfxVolume !== '') {
    const sfxNum = Number(payload.sfxVolume);
    if (Number.isFinite(sfxNum)) {
      next.sfxVolume = round2(clamp(sfxNum, 0, 1));
    }
  }
  if (typeof payload.showCaptions === 'boolean') {
    next.showCaptions = payload.showCaptions;
  }
  for (const timingKey of ['voAct1Timing', 'voAct2Timing', 'voAct3Timing', 'voAct4Timing']) {
    if (payload[timingKey] !== undefined) {
      const cleanedTiming = sanitizeVoSegmentTiming(payload[timingKey]);
      if (cleanedTiming) {
        next[timingKey] = cleanedTiming;
      }
    }
  }

  const saved = writeBrandMotionProps(rootDir, next, compId);
  return {
    ok: true,
    compositionId: compId,
    brandMotionProps: saved,
  };
}

export function processUploadBrandImageAction(rootDir, payload = {}) {
  const slot = String(payload?.slot ?? '').trim();
  if (slot && !VALID_BRAND_PHOTO_SLOTS.has(slot)) {
    throw httpError(400, 'Slot foto harus photo1, photo2, atau photo3.');
  }
  const rawFilename = String(payload?.filename ?? '').trim() || `${slot || 'photo'}.jpg`;
  const rawBase64 = String(payload?.dataBase64 ?? payload?.base64 ?? '').trim();
  if (!rawBase64) {
    throw httpError(400, 'File gambar tidak boleh kosong.');
  }

  const mimeMatch = rawBase64.match(/^data:([^;]+);base64,/i);
  const mimeType = mimeMatch ? mimeMatch[1].toLowerCase().trim() : '';
  const stripped = rawBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  const buffer = Buffer.from(stripped, 'base64');
  if (buffer.length === 0) {
    throw httpError(400, 'Isi file gambar kosong (0 byte).');
  }
  if (buffer.length > MAX_IMAGE_UPLOAD_BYTES) {
    throw httpError(413, 'Ukuran gambar melebihi batas 15 MB.');
  }

  let ext = path.extname(path.basename(rawFilename)).toLowerCase();
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    ext = MIME_TO_IMAGE_EXT[mimeType] || '.jpg';
  }

  const { brandImagesDir } = studioPaths(rootDir);
  fs.mkdirSync(brandImagesDir, { recursive: true });
  const baseSlug = path
    .basename(rawFilename, path.extname(rawFilename))
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || (slot || 'photo');
  const finalFilename = `${slot ? `${slot}-` : ''}${baseSlug}-${Date.now().toString(36)}${ext}`;
  const fullPath = assertInsideDir(brandImagesDir, finalFilename);
  fs.writeFileSync(fullPath, buffer);

  const compId = normalizeBrandMotionCompId(payload?.compositionId);
  const relativePath = `assets/brand-motion/${finalFilename}`;
  let brandMotionProps = readBrandMotionProps(rootDir, compId);
  if (slot && VALID_BRAND_PHOTO_SLOTS.has(slot)) {
    brandMotionProps = writeBrandMotionProps(
      rootDir,
      {
        ...brandMotionProps,
        [slot]: relativePath,
      },
      compId,
    );
  }

  return {
    ok: true,
    compositionId: compId,
    slot: slot || null,
    filename: finalFilename,
    relativePath,
    sizeBytes: buffer.length,
    brandMotionProps,
    brandImages: listBrandImages(rootDir),
  };
}

/* ---------- 11. POST /api/brand-motion/tts (Edge-TTS Per-Babak MP3) ---------- */

export async function processBrandMotionTtsAction(rootDir, payload = {}) {
  const { studioDir, brandVoDir } = studioPaths(rootDir);
  if (!fs.existsSync(studioDir)) {
    throw httpError(500, 'Folder video-studio/ tidak ditemukan.');
  }

  const inferredCompId =
    payload?.compositionId
      ? normalizeBrandMotionCompId(payload.compositionId)
      : String(payload?.prefix ?? '').trim().toLowerCase() === 'transform'
        ? 'brand-motion-transform'
        : String(payload?.prefix ?? '').trim().toLowerCase() === 'pricing'
          ? 'brand-motion-pricing'
          : 'brand-motion-pov-wa';
  const target = resolveBrandMotionTarget(rootDir, inferredCompId);
  const currentForDefaults = readBrandMotionProps(rootDir, target.compositionId);

  const rawVoice = String(payload?.voice ?? payload?.voVoice ?? currentForDefaults.voVoice ?? 'id-ID-GadisNeural').trim();
  const voice = VALID_BRAND_VO_VOICES.has(rawVoice) ? rawVoice : 'id-ID-GadisNeural';
  const rawPitch = String(payload?.pitch ?? payload?.voPitch ?? currentForDefaults.voPitch ?? '-4Hz').trim();
  const pitch = SAFE_VO_PITCH_RE.test(rawPitch)
    ? `${clamp(Number.parseInt(rawPitch.replace(/hz$/i, ''), 10), -30, 30) >= 0 ? '+' : ''}${clamp(Number.parseInt(rawPitch.replace(/hz$/i, ''), 10), -30, 30)}Hz`
    : target.defaults.voPitch;
  const rawRate = String(payload?.rate ?? payload?.voRate ?? currentForDefaults.voRate ?? '+0%').trim();
  const rate =
    rawRate === '0%'
      ? '+0%'
      : SAFE_VO_RATE_RE.test(rawRate)
        ? `${clamp(Number.parseInt(rawRate.slice(0, -1), 10), -40, 40) >= 0 ? '+' : ''}${clamp(Number.parseInt(rawRate.slice(0, -1), 10), -40, 40)}%`
        : target.defaults.voRate;

  const rawPrefix = String(payload?.prefix ?? target.voPrefix)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || target.voPrefix;

  let segments = [];
  if (Array.isArray(payload?.segments) && payload.segments.length > 0) {
    segments = payload.segments
      .filter((s) => s && typeof s === 'object')
      .slice(0, 12)
      .map((s, idx) => ({
        key: String(s.key ?? `act${idx + 1}`).trim() || `act${idx + 1}`,
        text: String(s.text ?? '').trim().slice(0, 600),
        ...(typeof s.filename === 'string' && s.filename.trim() ? { filename: s.filename.trim() } : {}),
      }));
  } else {
    segments = [
      { key: 'act1', text: String(payload?.voAct1Text ?? currentForDefaults.voAct1Text ?? '').trim(), filename: `${rawPrefix}-act1.mp3` },
      { key: 'act2', text: String(payload?.voAct2Text ?? currentForDefaults.voAct2Text ?? '').trim(), filename: `${rawPrefix}-act2.mp3` },
      { key: 'act3', text: String(payload?.voAct3Text ?? currentForDefaults.voAct3Text ?? '').trim(), filename: `${rawPrefix}-act3.mp3` },
      { key: 'act4', text: String(payload?.voAct4Text ?? currentForDefaults.voAct4Text ?? '').trim(), filename: `${rawPrefix}-act4.mp3` },
    ];
  }

  const hasAnyText = segments.some((s) => s.text.length > 0);
  if (!hasAnyText) {
    throw httpError(400, 'Minimal 1 segmen naskah voiceover harus diisi sebelum generate Edge-TTS.');
  }

  const venvPython = path.join(studioDir, '.venv-tts', 'bin', 'python');
  const pythonBin = fs.existsSync(venvPython) ? venvPython : 'python3';
  const ttsScript = path.join(studioDir, 'scripts', 'brand_motion_tts.py');
  if (!fs.existsSync(ttsScript)) {
    throw httpError(500, 'Skrip video-studio/scripts/brand_motion_tts.py tidak ditemukan.');
  }

  fs.mkdirSync(brandVoDir, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'truelove-bm-tts-'));
  const inputJsonPath = path.join(tmpDir, 'bm-tts-input.json');

  try {
    const ffmpegPath = resolveRemotionFfmpegPath(rootDir);
    const ttsInput = {
      segments,
      voice,
      pitch,
      rate,
      prefix: rawPrefix,
      outputDir: brandVoDir,
      ffmpegPath,
    };
    fs.writeFileSync(inputJsonPath, JSON.stringify(ttsInput, null, 2), 'utf8');

    console.info(`[TRUELOVE Brand Motion TTS] Generating ${segments.length} segmen (${voice}, pitch=${pitch}, rate=${rate})...`);
    const { stdout, stderr } = await runCommandAsync(
      pythonBin,
      [ttsScript, '--input-json', inputJsonPath],
      { cwd: studioDir, timeoutMs: 120000 },
    );

    if (stderr && stderr.trim()) {
      console.info(`[TRUELOVE Brand Motion TTS]\n${stderr.trim().slice(-600)}`);
    }

    const stdoutLines = String(stdout ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const jsonLine = [...stdoutLines].reverse().find((line) => line.startsWith('{') && line.endsWith('}')) ?? '';

    let ttsResult = null;
    if (jsonLine) {
      try {
        ttsResult = JSON.parse(jsonLine);
      } catch {
        ttsResult = null;
      }
    }

    if (!ttsResult || ttsResult.ok === false) {
      const detail = ttsResult?.error || String(stderr ?? stdout ?? '').trim().slice(-320) || 'Output JSON tidak valid.';
      throw httpError(500, `Gagal generate Voiceover AI Edge-TTS: ${detail}`);
    }

    const stamp = Date.now();
    const filesOut = {};
    const urls = {};
    const timings = {};
    const rawFiles = ttsResult.files && typeof ttsResult.files === 'object' ? ttsResult.files : {};
    const rawTimings = ttsResult.timings && typeof ttsResult.timings === 'object' ? ttsResult.timings : {};

    for (const [k, info] of Object.entries(rawFiles)) {
      const rel = String(info?.relativePath ?? '').trim();
      const cacheBustedRel = rel ? `${rel}?t=${stamp}` : '';
      const cacheBustedPublicUrl = rel ? `/${rel}?t=${stamp}` : '';
      const segTiming = sanitizeVoSegmentTiming(info?.timing ?? rawTimings[k]);
      filesOut[k] = {
        ...info,
        relativePath: rel,
        cacheBustedPath: cacheBustedRel,
        url: cacheBustedPublicUrl,
        ...(segTiming ? { timing: segTiming } : {}),
      };
      urls[k] = cacheBustedRel;
      if (segTiming) {
        timings[k] = segTiming;
      }
    }

    // Sinkronkan otomatis ke file JSON props komposisi Brand Motion aktif
    const current = readBrandMotionProps(rootDir, target.compositionId);
    const patch = {
      ...current,
      voVoice: voice,
      voPitch: pitch,
      voRate: rate,
    };

    const actMap = [
      ['act1', 'voAct1Text', 'voAct1Url', 'voAct1DurationSec', 'voAct1Timing'],
      ['act2', 'voAct2Text', 'voAct2Url', 'voAct2DurationSec', 'voAct2Timing'],
      ['act3', 'voAct3Text', 'voAct3Url', 'voAct3DurationSec', 'voAct3Timing'],
      ['act4', 'voAct4Text', 'voAct4Url', 'voAct4DurationSec', 'voAct4Timing'],
    ];
    for (const [segKey, textKey, urlKey, durKey, timingKey] of actMap) {
      const segObj = segments.find((s) => s.key === segKey);
      if (segObj) {
        patch[textKey] = segObj.text;
      }
      if (filesOut[segKey]) {
        patch[urlKey] = filesOut[segKey].cacheBustedPath;
        if (typeof filesOut[segKey].durationSec === 'number' && filesOut[segKey].durationSec > 0) {
          patch[durKey] = round2(filesOut[segKey].durationSec);
        }
      }
      if (timings[segKey]) {
        patch[timingKey] = timings[segKey];
        if (timings[segKey].durationMs > 0) {
          patch[durKey] = round2(timings[segKey].durationMs / 1000);
        }
      }
    }

    const saved = writeBrandMotionProps(rootDir, patch, target.compositionId);

    return {
      ok: true,
      compositionId: target.compositionId,
      engine: 'edge-tts',
      voice,
      pitch,
      rate,
      timestamp: stamp,
      files: filesOut,
      urls,
      timings,
      brandMotionProps: saved,
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/* ---------- Static Brand Motion VO Audio Streaming: GET /audio/vo/<filename>.mp3 ---------- */

export function tryServeBrandVoAudio(rootDir, req, res) {
  const urlPath = (req.url ?? '').split('?')[0];
  if (!urlPath.startsWith('/audio/vo/')) return false;

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.end('Method Not Allowed');
    return true;
  }

  let filename;
  try {
    filename = decodeURIComponent(urlPath.slice('/audio/vo/'.length));
  } catch {
    res.statusCode = 400;
    res.end('Invalid filename');
    return true;
  }

  if (!SAFE_VO_FILENAME_RE.test(filename)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return true;
  }

  const { brandVoDir } = studioPaths(rootDir);
  let fullPath;
  try {
    fullPath = assertInsideDir(brandVoDir, filename);
  } catch {
    res.statusCode = 403;
    res.end('Forbidden');
    return true;
  }

  if (!fs.existsSync(fullPath)) {
    res.statusCode = 404;
    res.end('Not Found');
    return true;
  }

  const stat = fs.statSync(fullPath);
  const total = stat.size;
  const range = req.headers.range;

  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'no-store');

  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (m) {
      const start = m[1] ? Number.parseInt(m[1], 10) : 0;
      const end = m[2] ? Math.min(Number.parseInt(m[2], 10), total - 1) : total - 1;
      if (start <= end && start < total) {
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', String(end - start + 1));
        if (req.method === 'HEAD') {
          res.end();
          return true;
        }
        fs.createReadStream(fullPath, { start, end }).pipe(res);
        return true;
      }
    }
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(total));
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  fs.createReadStream(fullPath).pipe(res);
  return true;
}

/* ---------- Static Video Streaming: GET /outputs/videos/<filename>.mp4 ---------- */

export function tryServeRenderedVideo(rootDir, req, res) {
  const urlPath = (req.url ?? '').split('?')[0];
  if (!urlPath.startsWith('/outputs/videos/')) return false;

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.end('Method Not Allowed');
    return true;
  }

  let filename;
  try {
    filename = decodeURIComponent(urlPath.slice('/outputs/videos/'.length));
  } catch {
    res.statusCode = 400;
    res.end('Invalid filename');
    return true;
  }

  if (!SAFE_VIDEO_FILENAME_RE.test(filename)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return true;
  }

  const { rendersDir } = studioPaths(rootDir);
  let fullPath;
  try {
    fullPath = assertInsideDir(rendersDir, filename);
  } catch {
    res.statusCode = 403;
    res.end('Forbidden');
    return true;
  }

  if (!fs.existsSync(fullPath)) {
    res.statusCode = 404;
    res.end('Not Found');
    return true;
  }

  const stat = fs.statSync(fullPath);
  const total = stat.size;
  const range = req.headers.range;

  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');

  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    const start = match && match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match && match[2] ? Math.min(total - 1, Number.parseInt(match[2], 10)) : total - 1;
    if (start >= total || start > end) {
      res.statusCode = 416;
      res.setHeader('Content-Range', `bytes */${total}`);
      res.end();
      return true;
    }
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
    res.setHeader('Content-Length', String(end - start + 1));
    if (req.method === 'HEAD') {
      res.end();
      return true;
    }
    fs.createReadStream(fullPath, { start, end }).pipe(res);
    return true;
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(total));
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  fs.createReadStream(fullPath).pipe(res);
  return true;
}

/* ---------- 8. POST /api/local/video/upload-voice-ref ---------- */

export async function processUploadVoiceRefAction(rootDir, payload) {
  const profile = String(payload?.profile ?? '').trim().toLowerCase();
  if (!VALID_VOICE_REF_PROFILES.has(profile)) {
    throw httpError(400, 'Profil suara harus "intim" atau "antusias".');
  }

  const rawFilename = String(payload?.filename ?? payload?.originalName ?? '').trim() || `sample-${profile}.m4a`;
  const rawBase64 = String(payload?.dataBase64 ?? payload?.base64 ?? payload?.data ?? '').trim();
  if (!rawBase64) {
    throw httpError(400, 'File audio sampel suara tidak boleh kosong.');
  }

  const mimeMatch = rawBase64.match(/^data:([^;]+);base64,/i);
  const mimeType = mimeMatch ? mimeMatch[1].toLowerCase().trim() : '';
  const strippedBase64 = rawBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!strippedBase64) {
    throw httpError(400, 'Payload base64 audio sampel tidak valid atau kosong.');
  }

  const buffer = Buffer.from(strippedBase64, 'base64');
  if (buffer.length === 0) {
    throw httpError(400, 'Isi file sampel suara kosong (0 byte).');
  }
  if (buffer.length > MAX_AUDIO_UPLOAD_BYTES) {
    throw httpError(413, 'Ukuran file sampel suara melebihi batas 50 MB.');
  }

  const { studioDir, voiceRefsDir, voiceRefsConfigPath } = studioPaths(rootDir);
  if (!fs.existsSync(studioDir)) {
    throw httpError(500, 'Folder video-studio/ tidak ditemukan.');
  }
  fs.mkdirSync(voiceRefsDir, { recursive: true });

  const cfg = readVoiceRefsConfig(rootDir);
  const profileCfg = cfg[profile];
  const targetWavPath = assertInsideDir(voiceRefsDir, profileCfg.file);
  const originalName = path.basename(rawFilename) || `sample-${profile}.m4a`;
  const ext = resolveAudioExtension(originalName, mimeType);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'truelove-voice-ref-'));
  const tmpInputPath = path.join(tmpDir, `input${ext}`);

  try {
    fs.writeFileSync(tmpInputPath, buffer);
    // Konversi otomatis ke 24000Hz mono 16-bit PCM WAV (standar f5-tts-mlx)
    await runCommandAsync(
      'npx',
      ['remotion', 'ffmpeg', '-y', '-i', tmpInputPath, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', targetWavPath],
      { cwd: studioDir, timeoutMs: 90000 },
    );

    if (!fs.existsSync(targetWavPath) || fs.statSync(targetWavPath).size <= MIN_VALID_VOICE_REF_BYTES) {
      throw httpError(500, 'Konversi sampel suara ke WAV 24kHz gagal atau ukuran file tidak valid.');
    }

    const stat = fs.statSync(targetWavPath);
    const durationSec = probeMediaDurationSec(studioDir, targetWavPath);

    if (typeof payload?.refText === 'string' && payload.refText.trim().length >= 8) {
      cfg[profile].refText = payload.refText.trim().slice(0, 400);
    }
    cfg[profile].sizeBytes = stat.size;
    cfg[profile].updatedAt = stat.mtime.toISOString();
    if (durationSec) {
      cfg[profile].durationSec = durationSec;
    }
    fs.writeFileSync(voiceRefsConfigPath, `${JSON.stringify(cfg, null, 2)}\n`, 'utf8');
    console.info(
      `[TRUELOVE Video API] Sampel suara "${profile}" tersimpan ke ${targetWavPath} (${stat.size} bytes, ${durationSec ?? '?'}s).`,
    );

    return {
      ok: true,
      profile,
      file: profileCfg.file,
      label: profileCfg.label,
      relativePath: `assets/voice-refs/${profileCfg.file}`,
      sizeBytes: stat.size,
      durationSec,
      voiceRefs: getVoiceRefsStatus(rootDir),
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/* ---------- 9. POST /api/local/video/generate-clone-vn ---------- */

function buildFallbackWordsFromExactSegments(scriptSegments, exactSegments) {
  const keys = ['hook', 'demo', 'highlights', 'cta'];
  const words = [];
  for (const k of keys) {
    const text = normalizeSubtitleText(scriptSegments?.[k] ?? '');
    const seg = exactSegments[k];
    if (!text || !seg) continue;
    const tokens = text.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const span = Math.max(0.4, seg.endSec - seg.startSec);
    const step = span / tokens.length;
    tokens.forEach((tok, idx) => {
      words.push({
        text: tok,
        startSec: round2(seg.startSec + idx * step),
        endSec: round2(seg.startSec + (idx + 1) * step),
      });
    });
  }
  return words;
}

export async function processGenerateCloneVnAction(rootDir, payload = {}) {
  const { studioDir, assetsDir } = studioPaths(rootDir);
  if (!fs.existsSync(studioDir)) {
    throw httpError(500, 'Folder video-studio/ tidak ditemukan.');
  }

  const current = readTimelineData(rootDir);
  const incomingScript = sanitizeScriptSegments(payload?.scriptSegments);
  const activeScriptSegments = incomingScript ?? sanitizeScriptSegments(current.scriptSegments);

  const hasAnyScript = Boolean(
    activeScriptSegments &&
      (activeScriptSegments.hook || activeScriptSegments.demo || activeScriptSegments.highlights || activeScriptSegments.cta),
  );
  if (!hasAnyScript) {
    throw httpError(
      400,
      'Naskah 4 adegan masih kosong. Isi minimal 1 kotak naskah [HOOK]/[DEMO]/[HIGHLIGHTS]/[CTA] atau klik "Tarik Teks dari Hasil Rivan/Salsa/Adam" terlebih dahulu.',
    );
  }

  const merged = {
    ...current,
    scriptSegments: activeScriptSegments,
    ...(typeof payload?.energyLevel === 'string' && payload.energyLevel.trim()
      ? { energyLevel: payload.energyLevel.trim().toLowerCase().slice(0, 32) }
      : {}),
    ...(typeof payload?.creativeAngle === 'string' && payload.creativeAngle.trim()
      ? { creativeAngle: payload.creativeAngle.trim().toLowerCase().slice(0, 48) }
      : {}),
  };

  const selectedProfile = resolveVoiceProfile(payload?.voiceProfile, merged);
  const profileMeta = TTS_PROFILE_META[selectedProfile] ?? TTS_PROFILE_META['pria-antusias'];

  const venvPython = path.join(studioDir, '.venv-tts', 'bin', 'python');
  const pythonBin = fs.existsSync(venvPython) ? venvPython : 'python3';
  const cloneScript = path.join(studioDir, 'scripts', 'clone_voice.py');

  if (!fs.existsSync(cloneScript)) {
    throw httpError(500, 'Skrip video-studio/scripts/clone_voice.py tidak ditemukan.');
  }

  const finalWavPath = assertInsideDir(assetsDir, 'vn-active.wav');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'truelove-edge-tts-'));
  const tmpSegDir = path.join(tmpDir, 'segments');
  const inputJsonPath = path.join(tmpDir, 'tts-input.json');
  const wav16kPath = path.join(tmpDir, 'vn-16k.wav');

  try {
    fs.mkdirSync(assetsDir, { recursive: true });
    fs.mkdirSync(tmpSegDir, { recursive: true });

    const ffmpegPath = resolveRemotionFfmpegPath(rootDir);
    const ttsInput = {
      segments: activeScriptSegments,
      voiceProfile: selectedProfile,
      outputDir: tmpSegDir,
      finalOutputPath: finalWavPath,
      ffmpegPath,
      pauseSec: 0.35,
    };
    fs.writeFileSync(inputJsonPath, JSON.stringify(ttsInput, null, 2), 'utf8');

    console.info(
      `[TRUELOVE Video API] Menjalankan edge_tts Python (profil=${selectedProfile} · ${profileMeta.voice})...`,
    );
    const { stdout, stderr } = await runCommandAsync(
      pythonBin,
      [cloneScript, '--input-json', inputJsonPath],
      { cwd: studioDir, timeoutMs: 120000 },
    );

    if (stderr && stderr.trim()) {
      console.info(`[TRUELOVE Edge-TTS]\n${stderr.trim().slice(-600)}`);
    }

    const stdoutLines = String(stdout ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const jsonLine = [...stdoutLines].reverse().find((line) => line.startsWith('{') && line.endsWith('}')) ?? '';

    let cloneResult = null;
    let parseErr = '';
    if (jsonLine) {
      try {
        cloneResult = JSON.parse(jsonLine);
      } catch (err) {
        parseErr = err instanceof Error ? err.message : String(err);
      }
    }

    if (!cloneResult || cloneResult.ok === false) {
      const stderrTail = String(stderr ?? '').trim().slice(-320);
      const stdoutTail = String(stdout ?? '').trim().slice(-320);
      const detailParts = [
        cloneResult?.error || (parseErr ? `JSON.parse gagal: ${parseErr}` : 'Baris JSON valid tidak ditemukan di stdout.'),
        stderrTail ? `stderr: ${stderrTail}` : '',
        stdoutTail ? `stdout: ${stdoutTail}` : '',
      ].filter(Boolean);
      throw httpError(500, `Gagal membaca output JSON dari clone_voice.py — ${detailParts.join(' | ')}`);
    }

    if (!fs.existsSync(finalWavPath) || fs.statSync(finalWavPath).size <= 44) {
      throw httpError(500, 'edge_tts selesai tetapi file assets/vn-active.wav tidak ditemukan atau kosong.');
    }

    // Bersihkan file vn-active.* lama ber-ekstensi selain .wav agar tidak terjadi konflik aset aktif
    for (const existing of fs.readdirSync(assetsDir)) {
      if (existing.toLowerCase().startsWith('vn-active.') && existing.toLowerCase() !== 'vn-active.wav') {
        try {
          fs.unlinkSync(path.join(assetsDir, existing));
        } catch {
          /* abaikan */
        }
      }
    }

    const pauseSec =
      typeof cloneResult.pauseSec === 'number' && Number.isFinite(cloneResult.pauseSec) ? cloneResult.pauseSec : 0.35;
    const durs = cloneResult.segmentDurations ?? {};
    const dHook = Math.max(0.4, Number(durs.hook) || 2.0);
    const dDemo = Math.max(0.4, Number(durs.demo) || 4.0);
    const dHighlights = Math.max(0.4, Number(durs.highlights) || 3.0);
    const dCta = Math.max(0.4, Number(durs.cta) || 2.0);

    const probedDur = probeMediaDurationSec(studioDir, finalWavPath);
    const sumDur = round2(dHook + dDemo + dHighlights + dCta + pauseSec * 3);
    const voDurationSec = probedDur && probedDur > 0.5 ? probedDur : round2(Number(cloneResult.totalDurationSec) || sumDur);
    const ctaTailSec = typeof merged.ctaTailSec === 'number' && merged.ctaTailSec >= 0 ? merged.ctaTailSec : 1.2;
    const durationInSeconds = round2(voDurationSec + ctaTailSec);

    // Hitung batas 4 segmen eksak berdasarkan durasi aktual tiap WAV segmen + jeda 0.35s
    const halfPause = pauseSec / 2;
    const t1 = round2(dHook + halfPause);
    const t2 = round2(dHook + pauseSec + dDemo + halfPause);
    const t3 = round2(dHook + pauseSec + dDemo + pauseSec + dHighlights + halfPause);
    const exactSegments = {
      hook: { startSec: 0, endSec: t1 },
      demo: { startSec: t1, endSec: t2 },
      highlights: { startSec: t2, endSec: t3 },
      cta: { startSec: t3, endSec: durationInSeconds },
    };

    // Bangun subtitle frasa seimbang & word timings eksak langsung dari scriptSegments + segmentDurations edge-tts
    // (tanpa ditimpa hasil mentah Whisper agar 100% bebas duplikasi kata & ejaan bersih)
    const { subtitles, words } = buildBalancedSubtitlesFromSegments(
      activeScriptSegments,
      { hook: dHook, demo: dDemo, highlights: dHighlights, cta: dCta },
      pauseSec,
    );
    const whisperAligned = false;

    const demoClipSec =
      typeof merged.demoClipDurationSec === 'number' && merged.demoClipDurationSec > 0 ? merged.demoClipDurationSec : 16;
    const demoSegSec = Math.max(1.5, exactSegments.demo.endSec - exactSegments.demo.startSec);
    const demoPlaybackRate = computeSafeDemoPlaybackRate(merged.demoSpeedMode, demoClipSec, demoSegSec);

    const nextTimeline = writeTimelineData(rootDir, {
      ...merged,
      voFile: 'assets/vn-active.wav',
      voOriginalName: `Suara AI · ${profileMeta.label}`,
      voStartSec: 0,
      voDurationSec,
      ctaTailSec,
      durationInSeconds,
      segments: exactSegments,
      demoClipDurationSec: demoClipSec,
      demoPlaybackRate,
      words,
      subtitles,
    });

    return {
      ok: true,
      profile: selectedProfile,
      profileLabel: profileMeta.label,
      voiceName: cloneResult.voiceName || profileMeta.voice,
      engine: 'edge-tts',
      outputFile: 'assets/vn-active.wav',
      segmentDurations: {
        hook: round2(dHook),
        demo: round2(dDemo),
        highlights: round2(dHighlights),
        cta: round2(dCta),
      },
      voDurationSec,
      durationInSeconds,
      segments: exactSegments,
      words,
      subtitles,
      whisperAligned,
      timeline: nextTimeline,
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
