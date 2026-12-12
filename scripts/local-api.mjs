import fs from 'node:fs';
import path from 'node:path';
import {
  buildBalancedSubtitlesFromSegments,
  getVideoStatePayload,
  processBrandMotionTtsAction,
  processCaptureDemoAction,
  processGenerateCloneVnAction,
  processOpenStudioAction,
  processRenderVideoAction,
  processSelectTemplateAction,
  processSyncVnAction,
  processUpdateBrandMotionPropsAction,
  processUpdateTimelineAction,
  processUploadAudioAction,
  processUploadBrandImageAction,
  processUploadVoiceRefAction,
  rebuildWordsFromSubtitles,
  resolveAudioExtension,
  resolveRemotionFfmpegPath,
  tryServeBrandVoAudio,
  tryServeRenderedVideo,
} from './video-api.mjs';

export {
  buildBalancedSubtitlesFromSegments,
  rebuildWordsFromSubtitles,
  resolveAudioExtension,
  resolveRemotionFfmpegPath,
};

const ROOM_LABELS = {
  bizdev: 'Engineering & Ops',
  keuangan: 'Strategi & Produk',
  studio: 'Kreatif & Konten',
};

const STUDIO_AGENTS = [
  {
    key: 'adam',
    nama: 'Adam',
    ruang: 'studio',
    peran: 'eksekutor',
    tugas: 'Video & Audio-Visual Producer · paket video 9:16 4 segmen (hook, demo, highlights, cta) pola Audio-First 1× VN CEO',
  },
  {
    key: 'fathan',
    nama: 'Fathan',
    ruang: 'bizdev',
    peran: 'eksekutor',
    tugas: 'Motion Graphics & Remotion Engineer · komposisi video React di video-studio/ (useCurrentFrame, spring, interpolate; tanpa CSS keyframes)',
  },
];

const VALID_ROOMS = new Set(['bizdev', 'keuangan', 'studio']);
const VALID_ROLES = new Set(['manager', 'eksekutor']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_BODY_BYTES = 128 * 1024;
// 50 MB audio biner dalam base64 ~68 MB + overhead JSON
const MAX_UPLOAD_BODY_BYTES = 72 * 1024 * 1024;
const DEFAULT_GEMINI_MODEL = 'gemini-3.7-flash';
const BUILTIN_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-flash-lite-latest',
  'gemini-3.8-flash',
];
const DEFAULT_TRUELOVE_WEB_PATH = '../truelove';
const AGENTS_SYNC_START = '<!-- AGENTS_SYNC_START -->';
const AGENTS_SYNC_END = '<!-- AGENTS_SYNC_END -->';

const VALID_CONTENT_TRACKS = new Set(['kamera-hp', 'remotion']);

function normalizeContentTrack(raw) {
  const clean = String(raw ?? '').trim().toLowerCase();
  return VALID_CONTENT_TRACKS.has(clean) ? clean : '';
}

function buildContentTrackSystemDirective(agentKey, contentTrack) {
  if (agentKey === 'rivan') {
    if (contentTrack === 'kamera-hp') {
      return [
        '=== JALUR KONTEN AKTIF: SYUTING KAMERA HP / POV ORGANIK (`kamera-hp`) ===',
        '- Kamu BEBAS merancang konsep video organik nyata (akting tangan memegang HP, reaksi pasangan, suasana ruangan, sudut kamera natural, storytelling relatable) TANPA terikat format 4 adegan Remotion.',
        '- Sertakan hook 3 detik, alur adegan nyata, caption, pinned comment, dan CTA natural menuju link bio /explore.',
      ].join('\n');
    }
    if (contentTrack === 'remotion') {
      return [
        '=== JALUR KONTEN AKTIF: PRODUKSI REMOTION / STUDIO VIDEO (`remotion`) ===',
        '- Susun strategi naskah yang langsung siap divisualisasikan dalam 4 adegan showcase mockup HP Remotion:',
        '  1) Hook 3 detik yang tajam & penasaran,',
        '  2) Fokus interaksi layar template (tombol pembuka, animasi, musik, RSVP/jawaban permanen),',
        '  3) 3 poin nilai utama singkat (mudah dibaca di kartu keunggulan),',
        '  4) CTA kuat menuju link bio /explore.',
      ].join('\n');
    }
  }

  if (agentKey === 'salsa') {
    if (contentTrack === 'kamera-hp') {
      return [
        '=== JALUR KONTEN AKTIF: SYUTING KAMERA HP / POV ORGANIK (`kamera-hp`) ===',
        '- Susun Storyboard & Panduan Syuting Kamera HP Organik: framing tangan memegang HP, sudut kamera real, ekspresi/reaksi pasangan, pencahayaan ruangan, urutan klik live demo, daftar shot detik-per-detik, dan rekomendasi sound tren.',
        '- Jalur ini TIDAK perlu dipaksa menjadi format 4 adegan Remotion (setelah disetujui CEO, estafet langsung menuju Ricko untuk jadwal tayang).',
      ].join('\n');
    }
    if (contentTrack === 'remotion') {
      return [
        '=== JALUR KONTEN AKTIF: PRODUKSI REMOTION / STUDIO VIDEO (`remotion`) ===',
        '- Susun visualisasi 4 tahap showcase mockup HP untuk Studio Video Remotion:',
        '  1) Adegan 1 (Hook & visual pembuka),',
        '  2) Adegan 2 (Demo interaksi layar HP di dalam frame mockup),',
        '  3) Adegan 3 (3 kartu keunggulan visual singkat),',
        '  4) Adegan 4 (Penutup & tombol CTA).',
        '- Setelah disetujui CEO, estafet otomatis lanjut ke Adam untuk menyusun naskah 1-take VN.',
      ].join('\n');
    }
  }

  if (agentKey === 'adam') {
    return [
      '=== FORMAT WAJIB ADAM — JALUR PRODUKSI REMOTION (1-TAKE VN AUDIO-FIRST) ===',
      '- WAJIB sertakan metadata berikut di bagian atas dokumen:',
      '  - **templateCode:** `<id-template-persis-katalog>`',
      '  - **templateTitle:** <Nama Template>',
      '  - **highlights:** tepat 3 poin singkat (maks 5–7 kata per poin, bernomor 1, 2, 3)',
      '  - **ctaTitle:** <Judul Penutup Singkat>',
      '  - **ctaButton:** <Teks Tombol CTA Singkat>',
      '- WAJIB tuliskan naskah lisan 1-take VN dalam bahasa lisan santai Indonesia (siap dibaca langsung oleh CEO dalam 1 rekaman VN dengan jeda napas ~0.5 detik antar blok) menggunakan tepat 4 penanda blok berikut pada baris tersendiri:',
      '  [HOOK]',
      '  <1–2 kalimat lisan santai pembuka>',
      '  [DEMO]',
      '  <2–3 kalimat lisan santai menjelaskan tampilan & interaksi demo layar HP>',
      '  [HIGHLIGHTS]',
      '  <1–2 kalimat lisan santai menyebut 3 keunggulan utama>',
      '  [CTA]',
      '  <1 kalimat lisan santai ajakan cek link di bio>',
      '- Jangan menaruh catatan kamera/visual di dalam isi blok [HOOK]/[DEMO]/[HIGHLIGHTS]/[CTA] — isi keempat blok tersebut harus 100% kalimat lisan murni yang siap dibaca CEO agar Anchor Alignment & Auto-Spelling Whisper berjalan akurat.',
    ].join('\n');
  }

  return '';
}

/** Peta handoff otomatis khusus dokumen (non-coding). Coding Ray -> Wibi wajib lewat Antigravity; Adam lanjut ke Studio Video (bukan Ricko). */
export const AUTO_HANDOFF_MAP = {
  trian: {
    targetAgent: 'ray',
    buildTask: (title, filePath, sourceName, wibiName) =>
      `Berdasarkan dokumen PRD/strategi ${sourceName} yang baru disetujui berjudul "${title}" (${filePath}), susun Brief Desain template/UI mobile-first lengkap: konsep visual anti-duplikat (dibanding seluruh template aktif di katalog TRUELOVE), palet warna, tipografi, Opening Screen audio (<FloatingMusicPlayer />), pola 2-state anti-lockout (saveWebsiteResponse bila interaktif), serta spesifikasi handoff untuk ${wibiName} (Custom CSS scoped tanpa Tailwind, key wajib receiverName/heroTitle/eventDate, standar schema.fields, & guard status published).`,
  },
  rivan: {
    targetAgent: 'salsa',
    buildTask: (title, filePath, sourceName, _wibiName, contentTrack) =>
      contentTrack === 'kamera-hp'
        ? `Berdasarkan strategi konten jalur Syuting Kamera HP (Organik) dari ${sourceName} yang baru disetujui berjudul "${title}" (${filePath}), susun Storyboard & Script Syuting Kamera HP POV organik lengkap: framing tangan memegang HP, reaksi pasangan, pencahayaan ruangan, urutan klik live demo (/demo/[templateId]), daftar shot detik-per-detik, dan rekomendasi background sound tren Indonesia.`
        : `Berdasarkan strategi konten jalur Produksi Remotion (Studio Video) dari ${sourceName} yang baru disetujui berjudul "${title}" (${filePath}), susun Visualisasi 4 Tahap Showcase Mockup HP Remotion lengkap: Adegan 1 (Hook), Adegan 2 (Demo interaksi layar HP /demo/[templateId]), Adegan 3 (3 kartu keunggulan singkat), dan Adegan 4 (Penutup & CTA) agar langsung siap diserahkan ke Adam.`,
  },
  salsa: {
    targetAgent: 'adam',
    resolveTargetAgent: (contentTrack) => (contentTrack === 'kamera-hp' ? 'ricko' : 'adam'),
    buildTask: (title, filePath, sourceName, _wibiName, contentTrack) =>
      contentTrack === 'kamera-hp'
        ? `Berdasarkan storyboard syuting Kamera HP (Organik) dari ${sourceName} yang baru disetujui berjudul "${title}" (${filePath}), susun Jadwal Tayang optimal (slot 12.30 WIB & 20.00 WIB) selama 7 hari ke depan beserta rencana pengukuran metrik (retention 3 detik, completion rate, CTR menuju /explore, dan evaluasi konversi).`
        : `Berdasarkan visualisasi 4 tahap Remotion dari ${sourceName} yang baru disetujui berjudul "${title}" (${filePath}), susun Paket Produksi Video Vertikal 9:16 pola Audio-First (siap untuk 1× rekaman VN CEO). WAJIB tulis naskah lisan santai Indonesia murni di dalam blok [HOOK], [DEMO], [HIGHLIGHTS], dan [CTA] (siap dibaca 1 take dengan jeda napas singkat antar blok), serta sertakan metadata templateCode, templateTitle, 3 poin singkat highlights, ctaTitle, dan ctaButton agar otomatis ter-parse di Studio Video.`,
  },
};

function clip(text, max) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

function sanitizePublicHudText(text, max) {
  const cleaned = String(text ?? '')
    .replace(/\bRp\.?\s*[\d.,]+(\s*(rb|ribu|jt|juta|k))?/gi, 'paket resmi')
    .replace(/\b\d{10,16}\b/g, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim();
  return clip(cleaned, max);
}

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/** Validasi path ketat: hanya mengizinkan tulis ke src/data/agents.json, src/laporan.json, GEMINI.md, dan outputs/**\/*.md */
export function assertAllowedWritePath(rootDir, candidatePath) {
  const root = path.resolve(rootDir);
  const resolved = path.resolve(root, candidatePath);
  const agentsPath = path.resolve(root, 'src/data/agents.json');
  const laporanPath = path.resolve(root, 'src/laporan.json');
  const geminiPath = path.resolve(root, 'GEMINI.md');
  const outputsDir = path.resolve(root, 'outputs');

  if (resolved === agentsPath || resolved === laporanPath || resolved === geminiPath) {
    return resolved;
  }

  const relFromOutputs = path.relative(outputsDir, resolved);
  if (
    relFromOutputs &&
    !relFromOutputs.startsWith('..') &&
    !path.isAbsolute(relFromOutputs) &&
    resolved.endsWith('.md')
  ) {
    return resolved;
  }

  throw httpError(403, 'Path tidak diizinkan. Hanya src/data/agents.json, src/laporan.json, GEMINI.md, dan outputs/**/*.md yang boleh ditulis.');
}

function safeWriteFile(rootDir, relPath, content) {
  const target = assertAllowedWritePath(rootDir, relPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
  return target;
}

function readJson(rootDir, relPath) {
  const full = path.resolve(rootDir, relPath);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function formatWibDate(date = new Date()) {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const yyyy = wib.getUTCFullYear();
  const mm = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(wib.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatWibTimestamp(date = new Date()) {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const min = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${formatWibDate(date)} ${hh}:${min} WIB`;
}

function slugify(text, maxLen = 40) {
  return (
    String(text ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, maxLen)
      .replace(/-+$/, '') || 'dokumen'
  );
}

function slugifyKey(nama, existingKeys) {
  const base = slugify(nama, 20) || 'agen';
  if (!existingKeys.has(base)) return base;
  let i = 2;
  while (existingKeys.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

function findFreeDeskSlot(ruang, agents, deskSlots, ignoreKey = null) {
  const slots = deskSlots[ruang] ?? [];
  const occupied = agents.filter((a) => a.ruang === ruang && a.key !== ignoreKey);
  if (occupied.length >= slots.length) {
    return null;
  }
  for (const slot of slots) {
    const clash = occupied.some((a) => Math.hypot(a.x - slot.x, a.z - slot.z) < 0.8);
    if (!clash) return { x: slot.x, z: slot.z };
  }
  return null;
}

function defaultScheduleForRole(peran) {
  if (peran === 'manager') {
    return [
      { mulai: '08:40', menit: 35, hari: [1, 2, 3, 4, 5], aktivitas: 'kerja', label: 'koordinasi sprint & review tim…' },
      { mulai: '20:00', menit: 90, hari: [1, 2, 3, 4, 5, 6, 7], aktivitas: 'belajar', label: 'riset strategi & evaluasi malam…' },
    ];
  }
  return [
    { mulai: '09:00', menit: 35, hari: [1, 2, 3, 4, 5], aktivitas: 'kerja', label: 'eksekusi tugas & output harian…' },
    { mulai: '20:00', menit: 90, hari: [1, 2, 3, 4, 5, 6, 7], aktivitas: 'belajar', label: 'riset & peningkatan skill malam…' },
  ];
}

function parseFrontmatterMeta(raw) {
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return { meta: {}, match: null, normalized, body: normalized.trim() };
  const meta = {};
  for (const line of match[1].split('\n')) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) continue;
    const idx = clean.indexOf(':');
    if (idx === -1) continue;
    const key = clean.slice(0, idx).trim().toLowerCase();
    let val = clean.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    } else {
      val = val.replace(/\s+#.*$/, '').trim();
    }
    meta[key] = val;
  }
  return { meta, match, normalized, body: normalized.slice(match[0].length).trim() };
}

function updateFrontmatterStatus(raw, newStatus) {
  const { match, normalized } = parseFrontmatterMeta(raw);
  if (!match) {
    return `---\nstatus: "${newStatus}"\n---\n\n${normalized}`;
  }
  const fmLines = match[1].split('\n');
  let replaced = false;
  const updatedLines = fmLines.map((line) => {
    if (/^\s*status\s*:/.test(line)) {
      replaced = true;
      return `status: "${newStatus}"`;
    }
    return line;
  });
  if (!replaced) {
    updatedLines.push(`status: "${newStatus}"`);
  }
  const body = normalized.slice(match[0].length);
  return `---\n${updatedLines.join('\n')}\n---\n${body}`;
}

function escapeYamlString(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function tokensFromText(str) {
  return String(str ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4);
}

/* ---------- Auto-Sync GEMINI.md Roster ---------- */

export function renderAgentsMarkdownBlock(agents) {
  const header = '> _Daftar tim di bawah disinkronkan otomatis dari `src/data/agents.json` setiap kali ada perubahan di tab **Kelola Tim**._';
  const items = agents.map((a, idx) => {
    const roomLabel = ROOM_LABELS[a.ruang] ?? a.ruang;
    const roleLabel = a.peran === 'manager' ? 'Manager' : 'Eksekutor';
    return [
      `${idx + 1}. **${a.nama}** (\`key: ${a.key}\` · Ruang: \`${roomLabel}\` / \`${a.ruang}\` · Peran: \`${roleLabel}\`)`,
      `   - **Tugas:** ${a.tugas}`,
      `   - **Folder Output:** \`outputs/${a.key}/\``,
    ].join('\n');
  });
  return `${AGENTS_SYNC_START}\n${header}\n\n${items.join('\n\n')}\n${AGENTS_SYNC_END}`;
}

export function syncGeminiAgentsSection(rootDir, agents) {
  const geminiPath = path.resolve(rootDir, 'GEMINI.md');
  if (!fs.existsSync(geminiPath)) return false;
  const raw = fs.readFileSync(geminiPath, 'utf8');
  const startIdx = raw.indexOf(AGENTS_SYNC_START);
  const endIdx = raw.indexOf(AGENTS_SYNC_END);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return false;

  const replacement = renderAgentsMarkdownBlock(agents);
  const updated = `${raw.slice(0, startIdx)}${replacement}${raw.slice(endIdx + AGENTS_SYNC_END.length)}`;
  safeWriteFile(rootDir, 'GEMINI.md', updated);
  return true;
}

/* ---------- Koneksi Read-Only Katalog Web TRUELOVE ---------- */

function readFileSafe(filePath) {
  try {
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return fs.readFileSync(filePath, 'utf8');
    }
  } catch {
    /* abaikan error izin/akses */
  }
  return null;
}

function extractTsStringProp(block, propNames) {
  for (const prop of propNames) {
    const re = new RegExp(`(?:^|[,{\\s])${prop}\\s*:\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|'((?:[^'\\\\]|\\\\.)*)'|\`((?:[^\`\\\\]|\\\\.)*)\`)`, 'm');
    const m = block.match(re);
    if (m) {
      const val = m[1] ?? m[2] ?? m[3] ?? '';
      return val.replace(/\\n/g, ' ').replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\s+/g, ' ').trim();
    }
  }
  return '';
}

function extractTsPrimitiveProp(block, propNames) {
  for (const prop of propNames) {
    const re = new RegExp(`(?:^|[,{\\s])${prop}\\s*:\\s*(true|false|\\d+(?:_\\d+)*)`, 'm');
    const m = block.match(re);
    if (m) return m[1].replace(/_/g, '');
  }
  return '';
}

/** Ekstrak blok literal objek `{ ... }` secara seimbang (aman tanpa eval) */
function extractBalancedObjectBlocks(source) {
  const blocks = [];
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  const stack = [];

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') i++;
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') i++;
      else if (ch === '"') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') i++;
      else if (ch === '`') inTemplate = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      continue;
    }

    if (ch === '{') {
      stack.push(i);
    } else if (ch === '}' && stack.length > 0) {
      const start = stack.pop();
      // Ambil blok objek berukuran wajar (skip blok file/fungsi besar & nested mockData raksasa)
      const len = i - start + 1;
      if (len >= 20 && len <= 12000) {
        blocks.push(source.slice(start, i + 1));
      }
    }
  }
  return blocks;
}

function stripNestedObjectsForTopProps(block) {
  // Hapus nested `{ ... }` di level dalam agar regex properti tidak menangkap field milik mockData
  let out = '';
  let depth = 0;
  let quote = null;
  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (quote) {
      if (depth <= 1) out += ch;
      if (ch === '\\') {
        if (depth <= 1 && i + 1 < block.length) out += block[i + 1];
        i++;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      if (depth <= 1) out += ch;
      continue;
    }
    if (ch === '{') {
      depth++;
      if (depth <= 1) out += ch;
    } else if (ch === '}') {
      if (depth <= 1) out += ch;
      depth--;
    } else if (depth <= 1) {
      out += ch;
    }
  }
  return out;
}

function parseTemplateEntryFromBlock(rawBlock, fallbackCategory = '') {
  const top = stripNestedObjectsForTopProps(rawBlock);
  const id = extractTsStringProp(top, ['id', 'slug', 'templateId']);
  const name = extractTsStringProp(top, ['name', 'title', 'label']);
  const category = extractTsStringProp(top, ['category', 'occasion', 'categorySlug', 'group']) || fallbackCategory;
  if (!id || (!name && !category)) return null;
  // Saring objek non-template (mis. field schema atau package)
  if (!category && !/^[a-z0-9-]+$/i.test(id)) return null;
  const tier = (extractTsStringProp(top, ['tier', 'plan']) || 'standard').toLowerCase();
  const description = clip(extractTsStringProp(top, ['description', 'tagline', 'summary', 'subtitle']), 95);
  const hasResponseProp = extractTsPrimitiveProp(top, ['hasResponse', 'interactive', 'isInteractive']);
  return {
    id,
    name: name || id,
    category: category || 'general',
    tier: tier === 'premium' ? 'premium' : 'standard',
    description,
    interactive: hasResponseProp === 'true',
  };
}

function parseTemplatesFromSource(source, fallbackCategory = '') {
  const results = [];
  for (const block of extractBalancedObjectBlocks(source)) {
    const entry = parseTemplateEntryFromBlock(block, fallbackCategory);
    if (entry) results.push(entry);
  }
  return results;
}

function resolveImportToFile(webRoot, fromFile, spec) {
  let base;
  if (spec.startsWith('@/') || spec.startsWith('~/')) {
    const rel = spec.slice(2);
    const direct = path.resolve(webRoot, rel);
    const inSrc = path.resolve(webRoot, 'src', rel);
    base = fs.existsSync(direct) || fs.existsSync(`${direct}.ts`) || fs.existsSync(`${direct}.tsx`) ? direct : inSrc;
  } else if (spec.startsWith('.')) {
    base = path.resolve(path.dirname(fromFile), spec);
  } else {
    return null;
  }
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

function scanModularTemplateConfigs(webRoot) {
  const found = [];
  const roots = [path.join(webRoot, 'components/templates'), path.join(webRoot, 'src/components/templates')];
  for (const tplRoot of roots) {
    if (!fs.existsSync(tplRoot)) continue;
    let categories = [];
    try {
      categories = fs.readdirSync(tplRoot, { withFileTypes: true }).filter((d) => d.isDirectory());
    } catch {
      continue;
    }
    for (const catDir of categories) {
      const catPath = path.join(tplRoot, catDir.name);
      let tplDirs = [];
      try {
        tplDirs = fs.readdirSync(catPath, { withFileTypes: true }).filter((d) => d.isDirectory());
      } catch {
        continue;
      }
      for (const td of tplDirs) {
        const cfgFile = path.join(catPath, td.name, 'config.ts');
        const raw = readFileSafe(cfgFile);
        if (!raw) continue;
        const parsed = parseTemplatesFromSource(raw, catDir.name);
        if (parsed.length > 0) {
          found.push(parsed[0]);
        } else {
          found.push({ id: td.name, name: td.name, category: catDir.name, tier: 'standard', description: '' });
        }
      }
    }
  }
  return found;
}

function parsePackagesFromSource(source) {
  const packages = [];
  const seen = new Set();
  for (const block of extractBalancedObjectBlocks(source)) {
    const top = stripNestedObjectsForTopProps(block);
    const id = extractTsStringProp(top, ['id', 'slug', 'key', 'code']);
    const name = extractTsStringProp(top, ['name', 'label', 'title']);
    if (!id || !name || seen.has(id)) continue;
    const price = extractTsPrimitiveProp(top, ['price', 'basePrice', 'harga']);
    const duration = extractTsStringProp(top, ['duration', 'durationLabel', 'activePeriod']) || extractTsPrimitiveProp(top, ['durationMonths', 'activeMonths', 'months']);
    const allowText = extractTsPrimitiveProp(top, ['allowText']);
    const allowMusic = extractTsPrimitiveProp(top, ['allowMusic']);
    const description = clip(extractTsStringProp(top, ['description', 'summary', 'tagline']), 90);
    // Pastikan memang objek paket (punya harga, izin fitur, durasi, atau deskripsi)
    if (!price && !allowText && !allowMusic && !duration && !description) continue;
    seen.add(id);
    packages.push({
      id,
      name,
      price: price ? Number(price) : null,
      duration,
      allowText: allowText === '' ? null : allowText === 'true',
      allowMusic: allowMusic === '' ? null : allowMusic === 'true',
      description,
    });
  }
  return packages;
}

function buildCompactCatalogSummary(templates, packages) {
  const lines = [];
  if (templates.length > 0) {
    const byCat = new Map();
    let premiumCount = 0;
    for (const t of templates) {
      if (t.tier === 'premium') premiumCount++;
      const list = byCat.get(t.category) ?? [];
      list.push(t);
      byCat.set(t.category, list);
    }
    lines.push(`Katalog Live Repo TRUELOVE (${templates.length} template aktif, ${premiumCount} Premium, ${byCat.size} occasion):`);
    for (const [cat, list] of byCat.entries()) {
      const compactItems = list.map((t) => {
        const desc = t.description ? ` — ${clip(t.description, 52)}` : '';
        return `${t.id} ("${t.name}" [${t.tier}]${desc})`;
      });
      lines.push(`- ${cat} (${list.length}): ${compactItems.join('; ')}`);
    }
  }
  if (packages.length > 0) {
    lines.push(`Paket Resmi Live (${packages.length} paket):`);
    for (const p of packages) {
      const flags = [];
      if (p.price !== null) flags.push(`Rp${p.price.toLocaleString('id-ID')}`);
      if (p.duration) flags.push(`durasi:${p.duration}`);
      if (p.allowText !== null) flags.push(`allowText:${p.allowText}`);
      if (p.allowMusic !== null) flags.push(`allowMusic:${p.allowMusic}`);
      const detail = flags.length ? ` (${flags.join(', ')})` : '';
      const desc = p.description ? ` — ${p.description}` : '';
      lines.push(`- ${p.id}: ${p.name}${detail}${desc}`);
    }
  }
  return lines.join('\n').slice(0, 6000);
}

export function resolveTrueloveWebPath(rootDir, env = {}) {
  const configured = String(env.TRUELOVE_WEB_PATH ?? '').trim() || DEFAULT_TRUELOVE_WEB_PATH;
  return {
    configuredPath: configured,
    resolvedPath: path.resolve(rootDir, configured),
  };
}

/** Memetakan folder template secara aman (read-only, anti path-traversal) di dalam <webRoot>/components/templates/ */
function findTemplateDirectories(webRoot) {
  const map = new Map();
  const roots = [path.join(webRoot, 'components/templates'), path.join(webRoot, 'src/components/templates')];

  for (const tplRoot of roots) {
    if (!fs.existsSync(tplRoot)) continue;
    let realRoot;
    try {
      realRoot = fs.realpathSync(tplRoot);
    } catch {
      continue;
    }

    let entries = [];
    try {
      entries = fs.readdirSync(realRoot, { withFileTypes: true }).filter((d) => d.isDirectory());
    } catch {
      continue;
    }

    for (const catDir of entries) {
      const catPath = path.join(realRoot, catDir.name);
      // Cek jika template langsung berada di level 1
      if (
        fs.existsSync(path.join(catPath, 'index.tsx')) ||
        fs.existsSync(path.join(catPath, 'config.ts')) ||
        fs.existsSync(path.join(catPath, 'schema.json'))
      ) {
        const key = catDir.name.toLowerCase();
        if (!map.has(key)) map.set(key, catPath);
      }

      let subDirs = [];
      try {
        subDirs = fs.readdirSync(catPath, { withFileTypes: true }).filter((d) => d.isDirectory());
      } catch {
        continue;
      }

      for (const td of subDirs) {
        const fullDir = path.join(catPath, td.name);
        try {
          const realDir = fs.realpathSync(fullDir);
          const rel = path.relative(realRoot, realDir);
          if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) continue;
          const key = td.name.toLowerCase();
          if (!map.has(key)) map.set(key, realDir);
        } catch {
          continue;
        }
      }
    }
  }
  return map;
}

function detectInteractiveCount(webRoot, templates) {
  const dirMap = findTemplateDirectories(webRoot);
  let count = 0;
  let inspectedFiles = 0;

  for (const t of templates) {
    if (t.interactive) {
      count++;
      continue;
    }
    const dir = dirMap.get(String(t.id ?? '').toLowerCase());
    if (!dir) continue;
    const idxRaw = readFileSafe(path.join(dir, 'index.tsx'));
    if (idxRaw) {
      inspectedFiles++;
      if (/saveWebsiteResponse/.test(idxRaw)) {
        count++;
      }
    }
  }
  return count > 0 || inspectedFiles > 0 ? count : null;
}

export const TEMPLATE_ID_RE = /\b(dear-you|(?:anniversary|loveletter|surprise|ourstory|apology|date|proposal)-\d{2})\b/gi;
const SAFE_TEMPLATE_ID_RE = /^[a-z0-9][a-z0-9-]{1,40}$/i;

export function extractTargetTemplateIds({ explicitTemplateId = '', texts = [], maxCount = 2 } = {}) {
  const ids = [];
  const seen = new Set();
  const pushId = (raw) => {
    const id = String(raw ?? '').trim().toLowerCase();
    if (!id || !SAFE_TEMPLATE_ID_RE.test(id) || seen.has(id) || ids.length >= maxCount) return;
    seen.add(id);
    ids.push(id);
  };

  if (explicitTemplateId) pushId(explicitTemplateId);

  for (const text of texts) {
    if (!text || ids.length >= maxCount) break;
    const matches = String(text).matchAll(TEMPLATE_ID_RE);
    for (const m of matches) {
      pushId(m[1]);
      if (ids.length >= maxCount) break;
    }
  }
  return ids;
}

function compactTemplateIndexTsx(rawTsx, maxChars = 12000) {
  let code = String(rawTsx ?? '').replace(/\r\n/g, '\n');
  // Ringkas blok <style>{`...`}</style> yang panjang agar hemat token sambil menjaga JSX, copy UI, Framer Motion & saveWebsiteResponse
  code = code.replace(/<style\b([^>]*)>\s*\{`([\s\S]*?)`\}\s*<\/style>/gi, (full, attrs, cssBody) => {
    if (cssBody.length <= 600) return full;
    return `<style${attrs}>{/* [CSS diringkas ${cssBody.length} karakter untuk hemat token] */}</style>`;
  });
  if (code.length > maxChars) {
    return `${code.slice(0, maxChars).trimEnd()}\n// ... [index.tsx dipangkas aman di ${maxChars} karakter]`;
  }
  return code.trim();
}

/** Helper read-only On-Demand Deep Read kode template (`config.ts`, `schema.json`, `index.tsx`) dengan proteksi path traversal. */
export function readTemplateDeepContext(webPath, templateIds = []) {
  const resolvedRoot = path.resolve(webPath);
  const safeIds = [];
  const seen = new Set();
  for (const raw of templateIds) {
    const id = String(raw ?? '').trim().toLowerCase();
    if (!id || !SAFE_TEMPLATE_ID_RE.test(id) || seen.has(id)) continue;
    seen.add(id);
    safeIds.push(id);
    if (safeIds.length >= 2) break;
  }

  if (safeIds.length === 0) {
    return { deepReadTemplates: [], contextText: '' };
  }

  let realWebRoot;
  try {
    if (!fs.existsSync(resolvedRoot) || !fs.statSync(resolvedRoot).isDirectory()) {
      return { deepReadTemplates: [], contextText: '' };
    }
    realWebRoot = fs.realpathSync(resolvedRoot);
  } catch {
    return { deepReadTemplates: [], contextText: '' };
  }

  const dirMap = findTemplateDirectories(realWebRoot);
  const deepReadTemplates = [];
  const sections = [];

  for (const id of safeIds) {
    const tplDir = dirMap.get(id);
    if (!tplDir) continue;

    // Verifikasi ekstra: pastikan tplDir berada di dalam realWebRoot (aman pada symlink macOS)
    const relFromRoot = path.relative(realWebRoot, tplDir);
    if (!relFromRoot || relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) continue;

    const configRaw = readFileSafe(path.join(tplDir, 'config.ts'));
    const schemaRaw = readFileSafe(path.join(tplDir, 'schema.json'));
    const indexRaw = readFileSafe(path.join(tplDir, 'index.tsx'));

    if (!configRaw && !schemaRaw && !indexRaw) continue;

    deepReadTemplates.push(id);
    const parts = [`### DEEP READ KODE TEMPLATE: \`${id}\` (${relFromRoot})`];
    if (configRaw) {
      parts.push(`#### config.ts\n\`\`\`ts\n${configRaw.trim().slice(0, 4000)}\n\`\`\``);
    }
    if (schemaRaw) {
      parts.push(`#### schema.json\n\`\`\`json\n${schemaRaw.trim().slice(0, 4000)}\n\`\`\``);
    }
    if (indexRaw) {
      parts.push(`#### index.tsx (JSX, Copy UI, Animasi & Interaksi)\n\`\`\`tsx\n${compactTemplateIndexTsx(indexRaw, 12000)}\n\`\`\``);
    }
    sections.push(parts.join('\n\n'));
  }

  if (sections.length === 0) {
    return { deepReadTemplates: [], contextText: '' };
  }

  return {
    deepReadTemplates,
    contextText: [
      `=== ON-DEMAND DEEP READ KODE TEMPLATE AKTUAL (${deepReadTemplates.join(', ')}) ===`,
      'Gunakan detail komponen, field schema.json, teks UI, animasi Framer Motion, <FloatingMusicPlayer />, dan alur saveWebsiteResponse berikut agar naskah/storyboard/brief/panduan CS 100% akurat dengan implementasi nyata:',
      sections.join('\n\n'),
    ].join('\n\n'),
  };
}

/* ---------- Ekstraksi Palet Warna Otomatis dari Kode Template Spesifik ---------- */

const ARCHETYPE_FALLBACK_PALETTES = {
  'cinema-velvet': {
    bgPrimary: '#0D070A',
    bgSecondary: '#2A0E17',
    accentColor: '#D4AF37',
    textPrimary: '#FAF6F0',
    textMuted: '#D9CFC3',
    isDark: true,
    motionArchetype: 'cinema-velvet',
  },
  'starlight-vow': {
    bgPrimary: '#080D1F',
    bgSecondary: '#141D3D',
    accentColor: '#C8A96E',
    textPrimary: '#FAF6F0',
    textMuted: '#C7D2FE',
    isDark: true,
    motionArchetype: 'starlight-vow',
  },
  'warm-letter': {
    bgPrimary: '#FBF5EC',
    bgSecondary: '#F2E6D6',
    accentColor: '#B85D43',
    textPrimary: '#1A1614',
    textMuted: '#5E5148',
    isDark: false,
    motionArchetype: 'warm-letter',
  },
  'playful-polaroid': {
    bgPrimary: '#FFF6F8',
    bgSecondary: '#FFE4EC',
    accentColor: '#E63963',
    textPrimary: '#1A1614',
    textMuted: '#6B4E57',
    isDark: false,
    motionArchetype: 'playful-polaroid',
  },
  'minimal-luxury': {
    bgPrimary: '#151314',
    bgSecondary: '#242022',
    accentColor: '#D6B78A',
    textPrimary: '#FAF6F0',
    textMuted: '#CFC5BC',
    isDark: true,
    motionArchetype: 'minimal-luxury',
  },
};

const TAILWIND_COLOR_MAP = {
  black: '#0A0A0A',
  white: '#FFFFFF',
  'slate-950': '#020617', 'slate-900': '#0F172A', 'slate-800': '#1E293B', 'slate-100': '#F1F5F9', 'slate-50': '#F8FAFC',
  'zinc-950': '#09090B', 'zinc-900': '#18181B', 'zinc-800': '#27272A', 'zinc-100': '#F4F4F5', 'zinc-50': '#FAFAFA',
  'neutral-950': '#0A0A0A', 'neutral-900': '#171717', 'neutral-800': '#262626', 'neutral-100': '#F5F5F5', 'neutral-50': '#FAFAFA',
  'stone-950': '#0C0A09', 'stone-900': '#1C1917', 'stone-800': '#292524', 'stone-100': '#F5F5F4', 'stone-50': '#FAFAF9',
  'red-950': '#450A0A', 'red-900': '#7F1D1D', 'red-600': '#DC2626', 'red-500': '#EF4444', 'red-400': '#F87171', 'red-100': '#FEE2E2', 'red-50': '#FEF2F2',
  'orange-950': '#431407', 'orange-600': '#EA580C', 'orange-500': '#F97316', 'orange-400': '#FB923C', 'orange-100': '#FFEDD5', 'orange-50': '#FFF7ED',
  'amber-950': '#451A03', 'amber-600': '#D97706', 'amber-500': '#F59E0B', 'amber-400': '#FBBF24', 'amber-300': '#FCD34D', 'amber-100': '#FEF3C7', 'amber-50': '#FFFBEB',
  'yellow-500': '#EAB308', 'yellow-400': '#FACC15', 'yellow-300': '#FDE047', 'yellow-100': '#FEF9C3', 'yellow-50': '#FEFCE8',
  'emerald-950': '#022C22', 'emerald-600': '#059669', 'emerald-500': '#10B981', 'emerald-400': '#34D399', 'emerald-100': '#D1FAE5', 'emerald-50': '#ECFDF5',
  'teal-950': '#042F2E', 'teal-500': '#14B8A6', 'teal-400': '#2DD4BF', 'teal-50': '#F0FDFA',
  'sky-950': '#082F49', 'sky-500': '#0EA5E9', 'sky-400': '#38BDF8', 'sky-50': '#F0F9FF',
  'blue-950': '#172554', 'blue-900': '#1E3A8A', 'blue-500': '#3B82F6', 'blue-400': '#60A5FA', 'blue-50': '#EFF6FF',
  'indigo-950': '#1E1B4B', 'indigo-900': '#312E81', 'indigo-500': '#6366F1', 'indigo-400': '#818CF8', 'indigo-50': '#EEF2FF',
  'violet-950': '#2E1065', 'violet-900': '#4C1D95', 'violet-500': '#8B5CF6', 'violet-400': '#A78BFA', 'violet-50': '#F5F3FF',
  'purple-950': '#3B0764', 'purple-900': '#581C87', 'purple-500': '#A855F7', 'purple-400': '#C084FC', 'purple-50': '#FAF5FF',
  'pink-950': '#500724', 'pink-900': '#831843', 'pink-600': '#DB2777', 'pink-500': '#EC4899', 'pink-400': '#F472B6', 'pink-200': '#FBCFE8', 'pink-100': '#FCE7F3', 'pink-50': '#FDF2F8',
  'rose-950': '#4C0519', 'rose-900': '#881337', 'rose-600': '#E11D48', 'rose-500': '#F43F5E', 'rose-400': '#FB7185', 'rose-200': '#FECDD3', 'rose-100': '#FFE4E6', 'rose-50': '#FFF1F2',
};

function normalizeHexColor(raw) {
  const clean = String(raw ?? '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean.split('').map((c) => c + c).join('').toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean.toUpperCase()}`;
  }
  return null;
}

function hexToRgbObj(hex) {
  const norm = normalizeHexColor(hex) || '#0D070A';
  const num = Number.parseInt(norm.slice(1), 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function computeRelativeLuminance(hex) {
  const { r, g, b } = hexToRgbObj(hex);
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function colorSaturation(hex) {
  const { r, g, b } = hexToRgbObj(hex);
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === 0) return 0;
  return (max - min) / max;
}

function mixHex(hexA, hexB, ratio = 0.2) {
  const a = hexToRgbObj(hexA);
  const b = hexToRgbObj(hexB);
  const mix = (x, y) => Math.round(x + (y - x) * ratio);
  const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(mix(a.r, b.r))}${toHex(mix(a.g, b.g))}${toHex(mix(a.b, b.b))}`;
}

function colorDistance(hexA, hexB) {
  const a = hexToRgbObj(hexA);
  const b = hexToRgbObj(hexB);
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

function inferMotionArchetype(templateId, combinedSource = '', isDark = true) {
  const id = String(templateId ?? '').toLowerCase();
  const src = String(combinedSource ?? '').toLowerCase();
  if (id === 'anniversary-04' || /\b(cinema|velvet|bioskop|theater|theatre|curtain|tirai)\b/.test(src)) {
    return 'cinema-velvet';
  }
  if (id.startsWith('proposal') || /\b(starlight|constellation|midnight|galaxy|malam|bintang|vow)\b/.test(src)) {
    return 'starlight-vow';
  }
  if (
    id.startsWith('loveletter') ||
    id === 'dear-you' ||
    id.startsWith('apology') ||
    id.startsWith('ourstory') ||
    /\b(letter|amplop|surat|paper|parchment|diary|vintage)\b/.test(src)
  ) {
    return 'warm-letter';
  }
  if (
    id.startsWith('birthday') ||
    id.startsWith('surprise') ||
    id.startsWith('date') ||
    /\b(polaroid|confetti|birthday|kado|gift|party|rsvp)\b/.test(src)
  ) {
    return 'playful-polaroid';
  }
  return isDark ? 'minimal-luxury' : 'warm-letter';
}

/**
 * Helper read-only dengan proteksi path traversal: membaca config.ts, schema.json, dan index.tsx
 * milik template spesifik di `<TRUELOVE_WEB_PATH>/components/templates/` untuk mengekstrak
 * bgPrimary, bgSecondary, accentColor, kontras teks otomatis, dan motionArchetype.
 */
export function extractTemplateVisualProfile(webPath, templateId) {
  const safeId = String(templateId ?? '').trim().toLowerCase();
  if (!safeId || !SAFE_TEMPLATE_ID_RE.test(safeId)) {
    return { ...ARCHETYPE_FALLBACK_PALETTES['cinema-velvet'], source: 'fallback-default' };
  }

  let tplDir = null;
  if (webPath) {
    try {
      const resolvedRoot = path.resolve(webPath);
      if (fs.existsSync(resolvedRoot) && fs.statSync(resolvedRoot).isDirectory()) {
        const realWebRoot = fs.realpathSync(resolvedRoot);
        const dirMap = findTemplateDirectories(realWebRoot);
        const candidate = dirMap.get(safeId);
        if (candidate) {
          const relFromRoot = path.relative(realWebRoot, candidate);
          if (relFromRoot && !relFromRoot.startsWith('..') && !path.isAbsolute(relFromRoot)) {
            tplDir = candidate;
          }
        }
      }
    } catch {
      tplDir = null;
    }
  }

  const configRaw = tplDir ? readFileSafe(path.join(tplDir, 'config.ts')) : null;
  const schemaRaw = tplDir ? readFileSafe(path.join(tplDir, 'schema.json')) : null;
  const indexRaw = tplDir ? readFileSafe(path.join(tplDir, 'index.tsx')) : null;
  const combined = [configRaw || '', schemaRaw || '', indexRaw || ''].join('\n');

  if (!combined.trim()) {
    const archetype = inferMotionArchetype(safeId, '', true);
    return { ...ARCHETYPE_FALLBACK_PALETTES[archetype], source: 'fallback-archetype' };
  }

  const bgScores = new Map();
  const surfaceScores = new Map();
  const accentScores = new Map();
  const addScore = (map, hex, weight) => {
    const norm = normalizeHexColor(hex);
    if (!norm) return;
    map.set(norm, (map.get(norm) ?? 0) + weight);
  };

  // 1) Ekstrak hex (#RRGGBB / #RGB) dengan bobot konteks properti CSS/TS
  for (const line of combined.split(/\r?\n/)) {
    const matches = line.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g);
    if (!matches) continue;
    const lower = line.toLowerCase();
    const isSurfaceLine = /(card|surface|panel|paper|modal|sheet|box|--bg-secondary|--card|container)/.test(lower);
    const isBgLine =
      !isSurfaceLine &&
      /(background-color|backgroundcolor|background\s*:|--bg\b|--bg-primary|--background|page-bg|canvas|body\s*\{|min-height:\s*100)/.test(lower);
    const isAccentLine = /(accent|primary|gold|rose|pink|crimson|button|btn|cta|border-color|bordercolor|badge|highlight|ribbon|seal|--accent|--primary)/.test(lower);

    for (const rawHex of matches) {
      const hex = normalizeHexColor(rawHex);
      if (!hex) continue;
      if (isBgLine) addScore(bgScores, hex, 6);
      if (isSurfaceLine) addScore(surfaceScores, hex, 5);
      if (isAccentLine) addScore(accentScores, hex, 6);
      // Skor umum berdasarkan karakter warna
      const sat = colorSaturation(hex);
      const lum = computeRelativeLuminance(hex);
      if (sat >= 0.35 && lum >= 0.08 && lum <= 0.82) addScore(accentScores, hex, 2);
      if (lum <= 0.14 || lum >= 0.82) addScore(bgScores, hex, 1.5);
      else addScore(surfaceScores, hex, 1);
    }
  }

  // 2) Ekstrak kelas warna Tailwind (bg-[#...], bg-rose-950, text-amber-400, border-pink-400, from-..., dll.)
  const twArbitraryRe = /\b(bg|from|via|to|border|text|ring)-\[#([0-9a-fA-F]{3,6})\]/g;
  for (const m of combined.matchAll(twArbitraryRe)) {
    const prefix = m[1];
    const hex = normalizeHexColor(m[2]);
    if (!hex) continue;
    if (prefix === 'bg' || prefix === 'from' || prefix === 'to') addScore(bgScores, hex, 5);
    else if (prefix === 'via') addScore(surfaceScores, hex, 4);
    else addScore(accentScores, hex, 4);
  }
  const twNamedRe = /\b(bg|from|via|to|border|text|ring)-([a-z]+-(?:50|100|200|300|400|500|600|700|800|900|950)|black|white)\b/g;
  for (const m of combined.matchAll(twNamedRe)) {
    const prefix = m[1];
    const hex = TAILWIND_COLOR_MAP[m[2]];
    if (!hex) continue;
    if (prefix === 'bg' || prefix === 'from' || prefix === 'to') addScore(bgScores, hex, 4);
    else if (prefix === 'via') addScore(surfaceScores, hex, 3);
    else addScore(accentScores, hex, 4);
  }

  const pickTop = (map, filterFn = () => true) => {
    const ranked = [...map.entries()].filter(([hex]) => filterFn(hex)).sort((a, b) => b[1] - a[1]);
    return ranked[0]?.[0] ?? null;
  };

  const fallbackArchetype = inferMotionArchetype(safeId, combined, true);
  const fallback = ARCHETYPE_FALLBACK_PALETTES[fallbackArchetype];

  const bgPrimary = pickTop(bgScores) || fallback.bgPrimary;
  const isDark = computeRelativeLuminance(bgPrimary) < 0.36;
  const textPrimary = isDark ? '#FAF6F0' : '#1A1614';
  const textMuted = isDark ? '#D9CFC3' : '#5C524C';

  // Pilih bgSecondary yang serasi dan berbeda sedikit dari bgPrimary
  const bgSecondary =
    pickTop(surfaceScores, (h) => colorDistance(h, bgPrimary) >= 18 && colorDistance(h, bgPrimary) <= 180) ||
    pickTop(bgScores, (h) => colorDistance(h, bgPrimary) >= 18 && colorDistance(h, bgPrimary) <= 180) ||
    mixHex(bgPrimary, isDark ? '#FFFFFF' : '#000000', isDark ? 0.12 : 0.06);

  // Pilih accentColor yang cukup kontras terhadap bgPrimary
  const accentColor =
    pickTop(accentScores, (h) => colorDistance(h, bgPrimary) >= 65 && colorSaturation(h) >= 0.25) ||
    pickTop(accentScores, (h) => colorDistance(h, bgPrimary) >= 65) ||
    fallback.accentColor;

  const motionArchetype = inferMotionArchetype(safeId, combined, isDark);

  return {
    bgPrimary,
    bgSecondary,
    accentColor,
    textPrimary,
    textMuted,
    isDark,
    motionArchetype,
    source: 'template-code',
  };
}

/** Sinkronisasi metrik katalog ke array `angka` di src/laporan.json dengan proteksi anti-loop HMR (hanya tulis jika nilai berubah). */
export function syncCatalogMetricsToLaporan(rootDir, catalog) {
  if (!catalog?.connected || !catalog.templateCount) return false;
  const laporanPath = path.resolve(rootDir, 'src/laporan.json');
  if (!fs.existsSync(laporanPath)) return false;

  const currentRaw = fs.readFileSync(laporanPath, 'utf8');
  let laporan;
  try {
    laporan = JSON.parse(currentRaw);
  } catch {
    return false;
  }

  let changed = false;

  // 1. Jumlah template & occasion pada metrik Trian
  if (laporan.trian && Array.isArray(laporan.trian.angka) && laporan.trian.angka.length > 0) {
    const metric = laporan.trian.angka[0];
    const nextNilai = `${catalog.templateCount} tema`;
    const nextLabel = catalog.occasionCount > 0 ? `${catalog.occasionCount} Occasion` : metric.label;
    if (metric.nilai !== nextNilai || metric.label !== nextLabel) {
      metric.nilai = nextNilai;
      metric.label = nextLabel;
      changed = true;
    }
  }

  // 2. Jumlah desain Premium pada metrik Ray
  if (catalog.premiumCount > 0 && laporan.ray && Array.isArray(laporan.ray.angka) && laporan.ray.angka.length > 0) {
    const metric = laporan.ray.angka[0];
    const nextNilai = `${catalog.premiumCount} desain`;
    if (metric.nilai !== nextNilai) {
      metric.nilai = nextNilai;
      changed = true;
    }
  }

  // 3. Jumlah template interaktif pada metrik Wibi (hanya bila terdeteksi > 0)
  if (
    typeof catalog.interactiveCount === 'number' &&
    catalog.interactiveCount > 0 &&
    laporan.wibi &&
    Array.isArray(laporan.wibi.angka) &&
    laporan.wibi.angka.length > 0
  ) {
    const metric = laporan.wibi.angka[0];
    const nextNilai = `${catalog.interactiveCount} tema`;
    if (metric.nilai !== nextNilai) {
      metric.nilai = nextNilai;
      changed = true;
    }
  }

  if (!changed) return false;

  const nextRaw = `${JSON.stringify(laporan, null, 2)}\n`;
  if (nextRaw === currentRaw) return false;

  safeWriteFile(rootDir, 'src/laporan.json', nextRaw);
  console.info(
    `[TRUELOVE Local API] Metrik katalog disinkronkan ke src/laporan.json (${catalog.templateCount} tema, ${catalog.premiumCount} Premium${
      typeof catalog.interactiveCount === 'number' ? `, ${catalog.interactiveCount} interaktif` : ''
    }).`,
  );
  return true;
}

/** Helper server-side READ-ONLY untuk membaca katalog template & paket dari repo web TRUELOVE. */
export function loadTrueloveCatalog(webPath) {
  const resolvedPath = path.resolve(webPath);
  const emptyResult = (error) => ({
    connected: false,
    resolvedPath,
    templateCount: 0,
    packageCount: 0,
    premiumCount: 0,
    occasionCount: 0,
    interactiveCount: null,
    templates: [],
    packages: [],
    summaryText: '',
    error,
  });

  try {
    if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isDirectory()) {
      return emptyResult(`Folder repo web tidak ditemukan di ${resolvedPath}`);
    }
  } catch (err) {
    return emptyResult(`Tidak dapat mengakses ${resolvedPath}: ${err instanceof Error ? err.message : 'izin ditolak'}`);
  }

  const templatesCandidates = [path.join(resolvedPath, 'config/templates.ts'), path.join(resolvedPath, 'src/config/templates.ts')];
  const packagesCandidates = [path.join(resolvedPath, 'config/packages.ts'), path.join(resolvedPath, 'src/config/packages.ts')];

  const templatesFile = templatesCandidates.find((p) => fs.existsSync(p)) ?? null;
  const packagesFile = packagesCandidates.find((p) => fs.existsSync(p)) ?? null;

  if (!templatesFile && !packagesFile) {
    return emptyResult(`File config/templates.ts & config/packages.ts tidak ditemukan di ${resolvedPath}`);
  }

  const templateMap = new Map();
  const addTemplate = (t) => {
    if (!t?.id || templateMap.has(t.id)) return;
    templateMap.set(t.id, t);
  };

  if (templatesFile) {
    const rawTemplates = readFileSafe(templatesFile) ?? '';
    const importRe = /import\s+[\s\S]*?from\s+['"]([^'"]+)['"]/g;
    let m;
    while ((m = importRe.exec(rawTemplates)) !== null) {
      const spec = m[1];
      if (!/templates\//i.test(spec)) continue;
      const importedFile = resolveImportToFile(resolvedPath, templatesFile, spec);
      if (!importedFile) continue;
      const importedRaw = readFileSafe(importedFile);
      if (!importedRaw) continue;
      const catMatch = spec.match(/templates\/([^/]+)\//i);
      for (const item of parseTemplatesFromSource(importedRaw, catMatch?.[1] ?? '')) {
        addTemplate(item);
      }
    }
    for (const item of parseTemplatesFromSource(rawTemplates)) {
      addTemplate(item);
    }
  }

  if (templateMap.size < 5) {
    for (const item of scanModularTemplateConfigs(resolvedPath)) {
      addTemplate(item);
    }
  }

  const templates = [...templateMap.values()];
  const packagesRaw = packagesFile ? readFileSafe(packagesFile) ?? '' : '';
  const packages = packagesRaw ? parsePackagesFromSource(packagesRaw) : [];
  const premiumCount = templates.filter((t) => t.tier === 'premium').length;
  const occasionCount = new Set(templates.map((t) => t.category).filter(Boolean)).size;
  const interactiveCount = templates.length > 0 ? detectInteractiveCount(resolvedPath, templates) : null;

  return {
    connected: templates.length > 0 || packages.length > 0,
    resolvedPath,
    templateCount: templates.length,
    packageCount: packages.length,
    premiumCount,
    occasionCount,
    interactiveCount,
    templates,
    packages,
    summaryText: buildCompactCatalogSummary(templates, packages),
    error: templates.length === 0 && packages.length === 0 ? 'File ditemukan namun gagal mengekstrak daftar template/paket.' : undefined,
  };
}

export function getCatalogStatusPayload(rootDir, env = {}, { syncLaporan = false } = {}) {
  const { configuredPath, resolvedPath } = resolveTrueloveWebPath(rootDir, env);
  const catalog = loadTrueloveCatalog(resolvedPath);
  const syncedLaporan = syncLaporan ? syncCatalogMetricsToLaporan(rootDir, catalog) : false;

  return {
    connected: catalog.connected,
    configuredPath,
    resolvedPath: catalog.resolvedPath,
    templateCount: catalog.templateCount,
    packageCount: catalog.packageCount,
    premiumCount: catalog.premiumCount,
    occasionCount: catalog.occasionCount,
    interactiveCount: catalog.interactiveCount,
    templates: catalog.templates.map((t) => ({
      id: t.id,
      name: t.name,
      category: t.category,
      tier: t.tier,
    })),
    syncedLaporan,
    ...(catalog.error ? { error: catalog.error } : {}),
  };
}

/* ---------- Helper Prompt Coding & Gemini Call ---------- */

export function buildWibiAntigravityPrompt(title, filePath, rayName = 'Ray', wibiName = 'Wibi', webPathLabel = DEFAULT_TRUELOVE_WEB_PATH) {
  return `Handoff Coding ${wibiName} (key: wibi) dari brief ${rayName} (key: ray) yang sudah disetujui: "${title}" (${filePath}). Baca brief tersebut secara lengkap, lalu implementasikan komponen template produksi di repo web TRUELOVE (${webPathLabel}) menggunakan Next.js 15, React 19, TypeScript strict, Custom CSS (scoped <style>, TANPA Tailwind CSS), Framer Motion 12, dan 4 guardrails wajib GEMINI.md: (1) key wajib receiverName, heroTitle, eventDate konsisten di config/schema/demo; (2) struktur standar schema.fields; (3) guard website.status === 'published' (kecuali /demo/[templateId] atau preview pemilik); (4) mount awal <FloatingMusicPlayer /> sejak tampilan pembuka + saveWebsiteResponse 2-state anti-lockout. Daftarkan di config/templates.ts & lib/website-renderer.tsx, pastikan npm run db:seed & npx tsc --noEmit lulus, lalu catat ringkasannya di outputs/wibi/ dan sinkronkan src/laporan.json.`;
}

function isCodingRestrictedTask(agentKey, task) {
  if (agentKey === 'wibi') return true;
  const lower = String(task ?? '').toLowerCase();
  return /\.\.\/truelove(?:-platform)?|truelove(?:-platform)?\/|tulis kode produksi|coding komponen|edit .*\.tsx|buat .*index\.tsx|db:seed|prisma/.test(lower);
}

function extractGeminiJson(rawText) {
  const trimmed = String(rawText ?? '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

function resolveUniqueOutputPath(rootDir, agentKey, dateStr, titleSlug) {
  const safeAgent = slugify(agentKey, 24);
  let rel = `outputs/${safeAgent}/${dateStr}_${titleSlug}.md`;
  let counter = 2;
  while (fs.existsSync(path.resolve(rootDir, rel))) {
    rel = `outputs/${safeAgent}/${dateStr}_${titleSlug}-${counter}.md`;
    counter++;
  }
  assertAllowedWritePath(rootDir, rel);
  return rel;
}

const RETRYABLE_GEMINI_STATUSES = new Set([503, 429]);
const FALLBACK_TRIGGER_STATUSES = new Set([503, 429, 404, 504]);
const DEFAULT_RETRY_DELAYS_MS = [2000];
const DEFAULT_REQUEST_TIMEOUT_MS = 25000;
const FLASH_MODELS_CACHE_TTL_MS = 10 * 60 * 1000;
const EXCLUDED_MODEL_RE =
  /-tts|-image|-transcribe|preview|2\.5|robotics|computer-use|lyria|deep-research|nano-banana|antigravity|gemma|omni|audio|live|embedding/i;
let cachedFlashModelsLocal = null;

function stripWrappingQuotes(value) {
  let s = String(value ?? '').trim();
  while (
    s.length >= 2 &&
    ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")))
  ) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

function normalizeGeminiModel(rawModel) {
  const cleaned = stripWrappingQuotes(rawModel) || DEFAULT_GEMINI_MODEL;
  return cleaned.replace(/^(?:publishers\/google\/)?(?:models\/)+/i, '').replace(/^\/+|\/+$/g, '') || DEFAULT_GEMINI_MODEL;
}

function redactSecret(text, secret) {
  if (!secret) return text;
  return String(text ?? '').split(secret).join('[REDACTED]');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutOrAbortError(err) {
  if (!(err instanceof Error)) return false;
  return err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout|aborted/i.test(err.message);
}

function isSafeTextFlashModel(modelId) {
  if (!modelId || !/flash/i.test(modelId)) return false;
  return !EXCLUDED_MODEL_RE.test(modelId);
}

function buildModelQueue(primaryModel, fallbackModel) {
  const ordered = [primaryModel, fallbackModel, ...BUILTIN_FALLBACK_MODELS];
  const seen = new Set();
  const queue = [];
  for (const candidate of ordered) {
    if (!candidate) continue;
    const key = candidate.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push(candidate);
  }
  return queue;
}

async function parseGoogleErrorResponse(res, apiKey) {
  let rawText = '';
  try {
    rawText = typeof res.text === 'function' ? await res.text() : JSON.stringify(await res.json());
  } catch {
    rawText = '';
  }

  let googleStatus = '';
  let message = '';

  if (rawText.trim()) {
    try {
      const parsed = JSON.parse(rawText);
      const errObj = Array.isArray(parsed) ? parsed[0]?.error : parsed?.error;
      googleStatus = String(errObj?.status ?? '').trim();
      message = String(errObj?.message ?? '').trim();
    } catch {
      message = rawText.trim().slice(0, 400);
    }
  }

  if (!message) {
    message = res.statusText || `HTTP ${res.status}`;
  }

  return {
    httpStatus: res.status,
    googleStatus: redactSecret(googleStatus, apiKey),
    message: redactSecret(message, apiKey),
  };
}

async function lookupCachedSafeFlashModelsLocal(apiKey, triedModels, fetchImpl) {
  const now = Date.now();
  if (!cachedFlashModelsLocal || now - cachedFlashModelsLocal.fetchedAt > FLASH_MODELS_CACHE_TTL_MS) {
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    try {
      const res = await fetchImpl(listUrl, { method: 'GET', signal: AbortSignal.timeout(12000) });
      if (!res.ok) return [];
      const data = await res.json();
      const safeIds = (data.models ?? [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => normalizeGeminiModel(m.name ?? ''))
        .filter((id) => isSafeTextFlashModel(id));
      cachedFlashModelsLocal = { fetchedAt: now, models: [...new Set(safeIds)] };
    } catch {
      return [];
    }
  }
  return cachedFlashModelsLocal.models.filter((id) => !triedModels.has(id.toLowerCase()));
}

async function attemptSingleModelLocal(apiKey, model, payload, fetchImpl, retryDelaysMs, timeoutMs) {
  const encodedModel = encodeURIComponent(model);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const safeUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent`;

  let lastErr = null;
  const maxRetries = retryDelaysMs.length;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let res;
    try {
      res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      if (isTimeoutOrAbortError(err)) {
        return {
          ok: false,
          shouldFallback: true,
          err: {
            httpStatus: 504,
            googleStatus: 'TIMEOUT',
            message: `Timeout (${Math.round(timeoutMs / 1000)} detik) pada model "${model}".`,
            isTimeout: true,
          },
        };
      }
      const errMsg = redactSecret(err instanceof Error ? err.message : 'Koneksi bermasalah', apiKey);
      console.error('[TRUELOVE Local API] Network error pada Gemini Developer API', {
        endpoint: safeUrl,
        model,
        error: errMsg,
      });
      throw httpError(502, `[${model}] Gagal menghubungi Google AI: ${errMsg}`);
    }

    if (res.ok) {
      return { ok: true, data: await res.json() };
    }

    const parsedErr = await parseGoogleErrorResponse(res, apiKey);
    lastErr = parsedErr;

    if (RETRYABLE_GEMINI_STATUSES.has(parsedErr.httpStatus) && attempt < maxRetries) {
      const delayMs = retryDelaysMs[attempt];
      console.warn(
        `[TRUELOVE Local API] Server sibuk (${parsedErr.httpStatus}) pada model "${model}", mencoba ulang ${attempt + 1}/${maxRetries} (${delayMs / 1000}s)...`,
      );
      await sleep(delayMs);
      continue;
    }

    const shouldFallback = FALLBACK_TRIGGER_STATUSES.has(parsedErr.httpStatus);
    if (!shouldFallback) {
      console.error('[TRUELOVE Local API] Gemini Developer API gagal', {
        endpoint: safeUrl,
        model,
        httpStatus: parsedErr.httpStatus,
        googleStatus: parsedErr.googleStatus || undefined,
        message: parsedErr.message,
      });
    }
    return { ok: false, err: parsedErr, shouldFallback };
  }

  return { ok: false, err: lastErr, shouldFallback: FALLBACK_TRIGGER_STATUSES.has(lastErr.httpStatus) };
}

function shortFailReason(err) {
  if (err.isTimeout || err.httpStatus === 504) return 'timeout';
  if (err.httpStatus === 503) return 'sibuk (503)';
  if (err.httpStatus === 429) return 'rate limit (429)';
  if (err.httpStatus === 404) return 'tidak tersedia (404)';
  return `gagal (${err.httpStatus})`;
}

/** Fallback default untuk pemanggilan Gemini Developer API (fast-fail 25s, 1x retry 2s, antrean model teks aman). */
export async function defaultCallGeminiApi(rawApiKey, rawModel, payload, options = {}) {
  const apiKey = stripWrappingQuotes(rawApiKey);
  const primaryModel = normalizeGeminiModel(rawModel);
  const fetchImpl = options.fetchImpl ?? fetch;
  const retryDelaysMs = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const configuredFallback = options.fallbackModel ? normalizeGeminiModel(options.fallbackModel) : '';

  const queue = buildModelQueue(primaryModel, configuredFallback);
  const tried = new Set();
  const failures = [];
  let autoLookupDone = false;

  for (let i = 0; i < queue.length; i++) {
    const model = queue[i];
    tried.add(model.toLowerCase());

    const result = await attemptSingleModelLocal(apiKey, model, payload, fetchImpl, retryDelaysMs, timeoutMs);
    if (result.ok) {
      const usedFallback = model.toLowerCase() !== primaryModel.toLowerCase();
      console.info(`[TRUELOVE Local API] Berhasil menggunakan model "${model}"${usedFallback ? ' (fallback)' : ''}.`);
      return { ...result.data, _usedModel: model, _usedFallback: usedFallback };
    }

    failures.push({ model, err: result.err });
    if (!result.shouldFallback) {
      break;
    }

    if (i === queue.length - 1 && !autoLookupDone) {
      autoLookupDone = true;
      const discovered = await lookupCachedSafeFlashModelsLocal(apiKey, tried, fetchImpl);
      if (discovered.length > 0) {
        queue.push(...discovered.slice(0, 2));
      }
    }

    const nextModel = queue[i + 1];
    if (nextModel) {
      console.warn(`[TRUELOVE Local API] Model "${model}" ${shortFailReason(result.err)}, beralih ke "${nextModel}"...`);
    }
  }

  const last = failures[failures.length - 1];
  const detailLines = failures.map(
    (f) => `[${f.model}] HTTP ${f.err.httpStatus}${f.err.googleStatus ? ` (${f.err.googleStatus})` : ''}: ${f.err.message}`,
  );
  const statusCode =
    last.err.httpStatus === 429 || last.err.httpStatus === 503 || last.err.httpStatus === 504
      ? last.err.httpStatus
      : last.err.httpStatus >= 400 && last.err.httpStatus < 500
        ? last.err.httpStatus
        : 502;
  throw httpError(statusCode, detailLines.join(' | '));
}

async function callGeminiStructured({
  apiKey,
  model,
  fallbackModel = '',
  systemInstruction,
  userPrompt,
  responseSchema,
  fetchImpl = fetch,
  geminiCaller = defaultCallGeminiApi,
}) {
  const requestBody = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.7,
      responseMimeType: 'application/json',
      responseSchema,
    },
  };

  const payloadRes = await geminiCaller(apiKey, model, requestBody, { fetchImpl, fallbackModel });
  const usedModel = typeof payloadRes?._usedModel === 'string' && payloadRes._usedModel ? payloadRes._usedModel : model;
  const fallbackUsed = Boolean(payloadRes?._usedFallback);
  const rawPartText = payloadRes?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!rawPartText.trim()) {
    throw httpError(502, `Gemini API (${usedModel}) mengembalikan respons kosong. Silakan ulangi dengan instruksi yang lebih spesifik.`);
  }

  try {
    return { parsed: extractGeminiJson(rawPartText), usedModel, fallbackUsed };
  } catch {
    throw httpError(502, `Format output terstruktur dari Gemini (${usedModel}) tidak valid. Silakan coba jalankan kembali.`);
  }
}

function buildCatalogContextSection(rootDir, env) {
  const { resolvedPath } = resolveTrueloveWebPath(rootDir, env);
  const catalog = loadTrueloveCatalog(resolvedPath);
  if (catalog.connected && catalog.summaryText) {
    return `=== KATALOG LIVE REPO WEB TRUELOVE (READ-ONLY DARI ${catalog.resolvedPath}) ===\nGunakan daftar template & paket aktual berikut agar desain 100% anti-duplikat dan copy/CS akurat:\n${catalog.summaryText}`;
  }
  return '';
}

function requireGeminiEnv(env) {
  const apiKey = stripWrappingQuotes(env.GEMINI_API_KEY ?? '');
  const model = normalizeGeminiModel(env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL);
  const rawFallback = stripWrappingQuotes(env.GEMINI_FALLBACK_MODEL ?? '');
  const fallbackModel = rawFallback ? normalizeGeminiModel(rawFallback) : '';
  if (!apiKey || apiKey === 'your_api_key_here' || apiKey.length < 10) {
    throw httpError(
      400,
      'GEMINI_API_KEY belum diisi di file .env. Tambahkan GEMINI_API_KEY=<api_key_anda> di root repo kantor-truelove lalu coba lagi.',
    );
  }
  return { apiKey, model, fallbackModel };
}

/* ---------- AI Eksekutor Server-Side (POST /api/local/execute) ---------- */

export async function processExecuteAction(rootDir, payload, env = {}, fetchImpl = fetch, geminiCaller = defaultCallGeminiApi) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload JSON tidak valid.');
  }

  const agentKey = String(payload.agentKey ?? '').trim().toLowerCase();
  const task = String(payload.task ?? '').trim();
  const sourceFilePath = payload.sourceFilePath ? String(payload.sourceFilePath).trim() : null;
  const explicitTemplateId = payload.templateId ? String(payload.templateId).trim() : '';
  let contentTrack = normalizeContentTrack(payload.contentTrack);

  if (!agentKey) throw httpError(400, 'Pilih agen terlebih dahulu.');
  if (!task || task.length < 4) throw httpError(400, 'Instruksi tugas wajib diisi (minimal 4 karakter).');
  if (task.length > 2000) throw httpError(400, 'Instruksi tugas maksimal 2000 karakter.');

  if (isCodingRestrictedTask(agentKey, task)) {
    throw httpError(
      400,
      'Batas aman Hybrid: tugas coding Wibi atau perubahan repo web TRUELOVE (../truelove) tidak dijalankan lewat Gemini API Key. Gunakan tombol Handoff ke Antigravity agar kode produksi terverifikasi penuh.',
    );
  }

  const agents = getAllWorkspaceAgents(rootDir);
  const agent = agents.find((a) => a.key === agentKey);
  if (!agent) {
    throw httpError(404, `Agen "${agentKey}" tidak ditemukan di daftar agen HQ.`);
  }

  const { apiKey, model, fallbackModel } = requireGeminiEnv(env);

  const geminiDocPath = path.resolve(rootDir, 'GEMINI.md');
  const geminiContext = fs.existsSync(geminiDocPath) ? fs.readFileSync(geminiDocPath, 'utf8') : '';
  const catalogSection = buildCatalogContextSection(rootDir, env);

  let sourceContextBlock = '';
  let sourceRawForDetect = '';
  if (sourceFilePath) {
    const resolvedSrc = assertAllowedWritePath(rootDir, sourceFilePath);
    if (fs.existsSync(resolvedSrc)) {
      const srcRaw = fs.readFileSync(resolvedSrc, 'utf8');
      const parsedSrc = parseFrontmatterMeta(srcRaw);
      if (!contentTrack) {
        contentTrack = normalizeContentTrack(parsedSrc.meta.content_track ?? parsedSrc.meta.contenttrack);
      }
      sourceRawForDetect = `${parsedSrc.meta.title ?? ''}\n${sourceFilePath}\n${parsedSrc.body}`;
      sourceContextBlock = `\n\n--- DOKUMEN REFERENSI UPSTREAM (${sourceFilePath}) ---\nJudul: ${parsedSrc.meta.title ?? sourceFilePath}\nIsi:\n${parsedSrc.body.slice(0, 6000)}\n--- AKHIR DOKUMEN REFERENSI ---`;
    }
  }
  if (agentKey === 'adam') {
    contentTrack = 'remotion';
  }
  const trackDirective = buildContentTrackSystemDirective(agentKey, contentTrack);

  const { resolvedPath: webRootPath } = resolveTrueloveWebPath(rootDir, env);
  const targetTemplateIds = extractTargetTemplateIds({
    explicitTemplateId,
    texts: [task, sourceRawForDetect],
    maxCount: 2,
  });
  const { deepReadTemplates, contextText: deepReadSection } = readTemplateDeepContext(webRootPath, targetTemplateIds);

  const systemInstruction = [
    '=== PRIORITAS UTAMA: IDENTITAS AGEN AKTIF (SUMBER TUNGGAL: src/data/agents.json) ===',
    `Kamu bertindak sebagai **${agent.nama}** (key internal: \`${agent.key}\`, ruang: ${ROOM_LABELS[agent.ruang] ?? agent.ruang}, peran: ${agent.peran ?? 'eksekutor'}).`,
    `Jobdesc / Tugas aktif kamu: ${agent.tugas}.`,
    'Jika nama atau tugas di src/data/agents.json berbeda dengan nama historis di catatan lama, WAJIB gunakan nama, peran, dan jobdesc terbaru dari src/data/agents.json di atas (sambil tetap menggunakan key internal untuk folder outputs/<key>/).',
    'Daftar lengkap tim agen aktif saat ini (src/data/agents.json):',
    JSON.stringify(agents.map((a) => ({ key: a.key, nama: a.nama, ruang: a.ruang, peran: a.peran ?? 'eksekutor', tugas: a.tugas }))),
    catalogSection,
    deepReadSection,
    trackDirective,
    '=== KONTEKS BISNIS & STANDAR PRODUK TRUELOVE (GEMINI.md) ===',
    'WAJIB ikuti seluruh fakta produk, 7 occasion aktif, 47 template (12 Premium), 5 paket resmi, standar Custom CSS tanpa Tailwind CSS, fitur <FloatingMusicPlayer />, saveWebsiteResponse & Reset Jawaban Penerima, serta aturan output pada GEMINI.md berikut:',
    geminiContext,
    '=== ATURAN OUTPUT WAJIB ===',
    '- Jawab HANYA dalam objek JSON valid sesuai schema: { "title", "summary", "status", "body" }.',
    '- "title": judul singkat dokumen (maks. 85 karakter, Bahasa Indonesia).',
    '- "summary": ringkasan 1 kalimat MAKSIMAL 110 karakter, DILARANG mencantumkan nominal uang/rupiah, angka omzet, nomor rekening, atau data pribadi pelanggan (aman untuk HUD video publik).',
    '- "status": pilih "waiting_approval" jika dokumen adalah brief/strategi/konsep/naskah/rencana yang butuh persetujuan CEO, atau "done" jika merupakan template/SOP final siap pakai.',
    '- "body": konten Markdown lengkap, terstruktur (heading ##, bullet list, blockquote, dll.), praktis dan langsung bisa dipakai tim TRUELOVE. Jangan sertakan YAML frontmatter di dalam "body".',
  ]
    .filter(Boolean)
    .join('\n\n');

  const { parsed, usedModel, fallbackUsed } = await callGeminiStructured({
    apiKey,
    model,
    fallbackModel,
    systemInstruction,
    userPrompt: `Instruksi tugas dari CEO untuk ${agent.nama}:\n${task}${sourceContextBlock}`,
    responseSchema: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        summary: { type: 'STRING' },
        status: { type: 'STRING', enum: ['waiting_approval', 'done'] },
        body: { type: 'STRING' },
      },
      required: ['title', 'summary', 'status', 'body'],
    },
    fetchImpl,
    geminiCaller,
  });

  const title = clip(parsed.title || `Output ${agent.nama}`, 90);
  const summary = sanitizePublicHudText(parsed.summary || `Dokumen baru dari ${agent.nama} siap ditinjau.`, 110);
  const status = parsed.status === 'done' ? 'done' : 'waiting_approval';
  const body = String(parsed.body ?? '').trim();
  if (!body) {
    throw httpError(502, 'Isi Markdown dokumen dari Gemini kosong.');
  }

  const dateStr = formatWibDate();
  const fileSlug = slugify(title, 44);
  const filePath = resolveUniqueOutputPath(rootDir, agentKey, dateStr, fileSlug);

  const mdContent = [
    '---',
    `title: "${escapeYamlString(title)}"`,
    `agent: "${agentKey}"`,
    `date: "${dateStr}"`,
    `status: "${status}"`,
    `summary: "${escapeYamlString(summary)}"`,
    ...(contentTrack ? [`content_track: "${contentTrack}"`] : []),
    '---',
    '',
    body,
    '',
  ].join('\n');

  safeWriteFile(rootDir, filePath, mdContent);

  const laporan = readJson(rootDir, 'src/laporan.json');
  const entry = laporan[agentKey] ?? {};
  entry.ringkasan = sanitizePublicHudText(summary, 110);
  if (status === 'waiting_approval') {
    const waitingItem = sanitizePublicHudText(title, 76);
    const existing = Array.isArray(entry.menunggu) ? entry.menunggu.filter((w) => w !== waitingItem) : [];
    entry.menunggu = [waitingItem, ...existing].slice(0, 2);
  }
  laporan[agentKey] = entry;
  safeWriteFile(rootDir, 'src/laporan.json', `${JSON.stringify(laporan, null, 2)}\n`);

  return {
    ok: true,
    filePath,
    model: usedModel,
    fallbackUsed,
    deepReadTemplates,
    output: {
      path: filePath,
      filename: path.basename(filePath),
      title,
      agent: agentKey,
      date: dateStr,
      status,
      summary,
      ...(contentTrack ? { contentTrack } : {}),
      body,
    },
  };
}

/* ---------- Revisi 1-Klik Tulis Ulang Otomatis via AI (POST /api/local/revise) ---------- */

export async function processReviseWithAiAction(rootDir, payload, env = {}, fetchImpl = fetch, geminiCaller = defaultCallGeminiApi) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload JSON tidak valid.');
  }

  const filePath = String(payload.filePath ?? '').trim();
  const note = String(payload.note ?? '').trim();
  if (!filePath) throw httpError(400, 'filePath wajib diisi.');
  if (!note || note.length < 3) throw httpError(400, 'Catatan revisi CEO wajib diisi (minimal 3 karakter).');
  if (note.length > 1500) throw httpError(400, 'Catatan revisi maksimal 1500 karakter.');

  const resolved = assertAllowedWritePath(rootDir, filePath);
  const outputsDir = path.resolve(rootDir, 'outputs');
  const relFromOutputs = path.relative(outputsDir, resolved);
  if (!relFromOutputs || relFromOutputs.startsWith('..') || path.isAbsolute(relFromOutputs)) {
    throw httpError(403, 'filePath harus berada di dalam folder outputs/**/*.md.');
  }
  if (!fs.existsSync(resolved)) {
    throw httpError(404, `Dokumen tidak ditemukan: ${filePath}`);
  }

  // Cek env sebelum menyentuh file asli agar error API key/429 tidak pernah merusak file
  const { apiKey, model, fallbackModel } = requireGeminiEnv(env);

  const originalRaw = fs.readFileSync(resolved, 'utf8');
  const parsedOriginal = parseFrontmatterMeta(originalRaw);
  const folderAgent = relFromOutputs.split(path.sep)[0] || 'trian';
  const agentKey = (parsedOriginal.meta.agent || folderAgent).toLowerCase();
  const originalTitle = parsedOriginal.meta.title || path.basename(resolved, '.md');
  const originalDate = parsedOriginal.meta.date || formatWibDate();

  const agents = getAllWorkspaceAgents(rootDir);
  const agent = agents.find((a) => a.key === agentKey) ?? {
    key: agentKey,
    nama: agentKey,
    ruang: 'studio',
    peran: 'eksekutor',
    tugas: 'Agen spesialis TRUELOVE',
  };

  const geminiDocPath = path.resolve(rootDir, 'GEMINI.md');
  const geminiContext = fs.existsSync(geminiDocPath) ? fs.readFileSync(geminiDocPath, 'utf8') : '';
  const catalogSection = buildCatalogContextSection(rootDir, env);

  const { resolvedPath: webRootPath } = resolveTrueloveWebPath(rootDir, env);
  const explicitTemplateId = payload.templateId ? String(payload.templateId).trim() : '';
  const targetTemplateIds = extractTargetTemplateIds({
    explicitTemplateId,
    texts: [note, originalTitle, filePath, parsedOriginal.body],
    maxCount: 2,
  });
  const { deepReadTemplates, contextText: deepReadSection } = readTemplateDeepContext(webRootPath, targetTemplateIds);
  const contentTrack =
    normalizeContentTrack(parsedOriginal.meta.content_track ?? parsedOriginal.meta.contenttrack) ||
    (agentKey === 'adam' ? 'remotion' : '');
  const trackDirective = buildContentTrackSystemDirective(agentKey, contentTrack);

  const systemInstruction = [
    '=== PRIORITAS UTAMA: IDENTITAS AGEN AKTIF (SUMBER TUNGGAL: src/data/agents.json) ===',
    `Kamu bertindak sebagai **${agent.nama}** (key internal: \`${agent.key}\`, ruang: ${ROOM_LABELS[agent.ruang] ?? agent.ruang}, peran: ${agent.peran ?? 'eksekutor'}).`,
    `Jobdesc / Tugas aktif kamu: ${agent.tugas}.`,
    'Tugas kamu saat ini adalah **MENULIS ULANG (REVISI PENUH)** dokumen Markdown lama berdasarkan masukan revisi langsung dari CEO, sambil menjaga struktur rapi dan konsistensi dengan konteks produk TRUELOVE.',
    catalogSection,
    deepReadSection,
    trackDirective,
    '=== KONTEKS BISNIS & STANDAR PRODUK TRUELOVE (GEMINI.md) ===',
    geminiContext,
    '=== ATURAN OUTPUT REVISI WAJIB ===',
    '- Jawab HANYA dalam objek JSON valid: { "title", "summary", "body" }.',
    '- "title": judul dokumen (pertahankan judul lama kecuali CEO meminta menggantinya, maks. 85 karakter).',
    '- "summary": ringkasan terbaru 1 kalimat MAKSIMAL 110 karakter yang mencerminkan hasil revisi, TANPA nominal rupiah/uang, omzet, nomor rekening, atau data pribadi.',
    '- "body": seluruh isi Markdown dokumen hasil revisi yang sudah ditulis ulang secara utuh & bersih (JANGAN sertakan blok YAML frontmatter dan JANGAN buat baris `> Revisi terakhir` sendiri karena sistem akan menambahkannya otomatis).',
  ]
    .filter(Boolean)
    .join('\n\n');

  const userPrompt = [
    `Dokumen lama (${filePath}):`,
    `Judul: ${originalTitle}`,
    `Ringkasan lama: ${parsedOriginal.meta.summary ?? '-'}`,
    '',
    '--- ISI DOKUMEN LAMA ---',
    parsedOriginal.body.slice(0, 12000),
    '--- AKHIR DOKUMEN LAMA ---',
    '',
    '=== CATATAN REVISI DARI CEO (WAJIB DITERAPKAN) ===',
    note,
  ].join('\n');

  const { parsed: rewritten, usedModel, fallbackUsed } = await callGeminiStructured({
    apiKey,
    model,
    fallbackModel,
    systemInstruction,
    userPrompt,
    responseSchema: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        summary: { type: 'STRING' },
        body: { type: 'STRING' },
      },
      required: ['title', 'summary', 'body'],
    },
    fetchImpl,
    geminiCaller,
  });

  const nextTitle = clip(rewritten.title || originalTitle, 90);
  const nextSummary = sanitizePublicHudText(rewritten.summary || `Revisi ${nextTitle} siap ditinjau ulang CEO.`, 110);
  const rawNextBody = String(rewritten.body ?? '').trim();
  if (!rawNextBody) {
    throw httpError(502, 'Gemini API mengembalikan isi revisi kosong; dokumen asli tidak diubah.');
  }

  const todayWib = formatWibDate();
  const shortNote = clip(note, 180);
  const cleanedBody = rawNextBody.replace(/\n*---\n*> Revisi terakhir \([^)]+\):[\s\S]*$/m, '').trimEnd();
  const finalBody = `${cleanedBody}\n\n---\n\n> Revisi terakhir (${todayWib}): ${shortNote}`;

  const nextMd = [
    '---',
    `title: "${escapeYamlString(nextTitle)}"`,
    `agent: "${agentKey}"`,
    `date: "${escapeYamlString(originalDate)}"`,
    'status: "waiting_approval"',
    `summary: "${escapeYamlString(nextSummary)}"`,
    ...(contentTrack ? [`content_track: "${contentTrack}"`] : []),
    '---',
    '',
    finalBody,
    '',
  ].join('\n');

  safeWriteFile(rootDir, filePath, nextMd);

  // Sinkronkan ringkasan & menunggu di src/laporan.json (bebas data sensitif / rupiah)
  const laporan = readJson(rootDir, 'src/laporan.json');
  const entry = laporan[agentKey] ?? {};
  entry.ringkasan = sanitizePublicHudText(nextSummary, 110);
  const waitingLabel = sanitizePublicHudText(`Review revisi: ${nextTitle}`, 76);
  const existingWaiting = Array.isArray(entry.menunggu) ? entry.menunggu : [];
  const docTokens = new Set([...tokensFromText(nextTitle), ...tokensFromText(originalTitle), ...tokensFromText(path.basename(resolved, '.md'))]);
  const deduped = existingWaiting.filter((item) => {
    const overlap = tokensFromText(item).filter((tok) => docTokens.has(tok)).length;
    return overlap === 0 && !item.toLowerCase().startsWith('revisi');
  });
  entry.menunggu = [waitingLabel, ...deduped].slice(0, 2);
  laporan[agentKey] = entry;
  safeWriteFile(rootDir, 'src/laporan.json', `${JSON.stringify(laporan, null, 2)}\n`);

  return {
    ok: true,
    mode: 'ai_rewrite',
    filePath,
    model: usedModel,
    fallbackUsed,
    deepReadTemplates,
    output: {
      path: filePath,
      filename: path.basename(filePath),
      title: nextTitle,
      agent: agentKey,
      date: originalDate,
      status: 'waiting_approval',
      summary: nextSummary,
      ...(contentTrack ? { contentTrack } : {}),
      body: finalBody,
    },
  };
}

/* ---------- Kelola Tim CRUD ---------- */

export function processAgentsAction(rootDir, payload) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload JSON tidak valid.');
  }

  const { action } = payload;
  const agents = readJson(rootDir, 'src/data/agents.json');
  const deskSlots = readJson(rootDir, 'src/data/desk-slots.json');

  if (action === 'create') {
    const nama = String(payload.nama ?? '').trim();
    const tugas = String(payload.tugas ?? '').trim();
    const ruang = String(payload.ruang ?? '').trim();
    const warna = String(payload.warna ?? '#e63963').trim();
    const peran = VALID_ROLES.has(payload.peran) ? payload.peran : 'eksekutor';

    if (!nama || nama.length > 32) throw httpError(400, 'Nama agen wajib diisi (maksimal 32 karakter).');
    if (!tugas || tugas.length > 220) throw httpError(400, 'Tugas/jobdesc wajib diisi (maksimal 220 karakter).');
    if (!VALID_ROOMS.has(ruang)) throw httpError(400, 'Ruangan harus bizdev, keuangan, atau studio.');
    if (!HEX_COLOR_RE.test(warna)) throw httpError(400, 'Format warna harus hex valid, mis. #e63963.');

    const slot = findFreeDeskSlot(ruang, agents, deskSlots);
    if (!slot) {
      throw httpError(409, `Ruangan ${ROOM_LABELS[ruang]} sudah penuh (maksimal ${(deskSlots[ruang] ?? []).length} meja).`);
    }

    const existingKeys = new Set(agents.map((a) => a.key));
    const key = slugifyKey(nama, existingKeys);
    const newAgent = {
      key,
      nama,
      tugas,
      ruang,
      warna,
      x: slot.x,
      z: slot.z,
      peran,
      bawaan: false,
      jadwal: defaultScheduleForRole(peran),
    };

    const nextAgents = [...agents, newAgent];
    safeWriteFile(rootDir, 'src/data/agents.json', `${JSON.stringify(nextAgents, null, 2)}\n`);
    const geminiSynced = syncGeminiAgentsSection(rootDir, nextAgents);

    const laporan = readJson(rootDir, 'src/laporan.json');
    const peranLabel = peran === 'manager' ? 'Manager' : 'Eksekutor';
    laporan[key] = {
      ringkasan: sanitizePublicHudText(`${nama} (${peranLabel}) aktif di ${ROOM_LABELS[ruang]} dan siap menerima tugas.`, 110),
    };
    safeWriteFile(rootDir, 'src/laporan.json', `${JSON.stringify(laporan, null, 2)}\n`);

    return { ok: true, action: 'create', agent: newAgent, agents: nextAgents, geminiSynced };
  }

  if (action === 'update') {
    const key = String(payload.key ?? '').trim();
    const idx = agents.findIndex((a) => a.key === key);
    if (idx === -1) throw httpError(404, `Agen "${key}" tidak ditemukan.`);

    const current = agents[idx];
    const nama = payload.nama !== undefined ? String(payload.nama).trim() : current.nama;
    const tugas = payload.tugas !== undefined ? String(payload.tugas).trim() : current.tugas;
    const ruang = payload.ruang !== undefined ? String(payload.ruang).trim() : current.ruang;
    const warna = payload.warna !== undefined ? String(payload.warna).trim() : current.warna;
    const peran = payload.peran !== undefined && VALID_ROLES.has(payload.peran) ? payload.peran : current.peran ?? 'eksekutor';

    if (!nama || nama.length > 32) throw httpError(400, 'Nama agen wajib diisi (maksimal 32 karakter).');
    if (!tugas || tugas.length > 220) throw httpError(400, 'Tugas/jobdesc wajib diisi (maksimal 220 karakter).');
    if (!VALID_ROOMS.has(ruang)) throw httpError(400, 'Ruangan harus bizdev, keuangan, atau studio.');
    if (!HEX_COLOR_RE.test(warna)) throw httpError(400, 'Format warna harus hex valid, mis. #e63963.');

    let x = current.x;
    let z = current.z;
    if (ruang !== current.ruang) {
      const slot = findFreeDeskSlot(ruang, agents, deskSlots, current.key);
      if (!slot) {
        throw httpError(409, `Ruangan ${ROOM_LABELS[ruang]} sudah penuh (maksimal ${(deskSlots[ruang] ?? []).length} meja).`);
      }
      x = slot.x;
      z = slot.z;
    }

    const updated = { ...current, nama, tugas, ruang, warna, peran, x, z };
    const nextAgents = [...agents];
    nextAgents[idx] = updated;
    safeWriteFile(rootDir, 'src/data/agents.json', `${JSON.stringify(nextAgents, null, 2)}\n`);
    const geminiSynced = syncGeminiAgentsSection(rootDir, nextAgents);

    return { ok: true, action: 'update', agent: updated, agents: nextAgents, geminiSynced };
  }

  if (action === 'delete') {
    const key = String(payload.key ?? '').trim();
    const idx = agents.findIndex((a) => a.key === key);
    if (idx === -1) throw httpError(404, `Agen "${key}" tidak ditemukan.`);
    if (agents[idx].bawaan) {
      throw httpError(400, '7 agen bawaan HQ tidak dapat dihapus agar struktur kantor & unit test tetap aman.');
    }

    const nextAgents = agents.filter((a) => a.key !== key);
    safeWriteFile(rootDir, 'src/data/agents.json', `${JSON.stringify(nextAgents, null, 2)}\n`);
    const geminiSynced = syncGeminiAgentsSection(rootDir, nextAgents);

    const laporan = readJson(rootDir, 'src/laporan.json');
    if (key in laporan) {
      delete laporan[key];
      safeWriteFile(rootDir, 'src/laporan.json', `${JSON.stringify(laporan, null, 2)}\n`);
    }

    return { ok: true, action: 'delete', key, agents: nextAgents, geminiSynced };
  }

  throw httpError(400, 'Aksi tidak dikenal. Gunakan create, update, atau delete.');
}

/* ---------- Keputusan 1-Klik & Handoff Hybrid ---------- */

export async function processDecisionAction(rootDir, payload, env = {}, fetchImpl = fetch, geminiCaller = defaultCallGeminiApi) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload JSON tidak valid.');
  }

  const action = String(payload.action ?? '').trim();
  const note = String(payload.note ?? '').trim();
  const autoHandoff = Boolean(payload.autoHandoff);
  const aiRewrite = Boolean(payload.ai_rewrite);

  if (action !== 'approve' && action !== 'revise') {
    throw httpError(400, 'Action harus "approve" atau "revise".');
  }
  if (action === 'revise' && !note) {
    throw httpError(400, 'Catatan revisi wajib diisi saat memilih Revisi.');
  }

  // Jika mode revisi otomatis AI diminta via /api/local/decision
  if (action === 'revise' && aiRewrite && payload.filePath) {
    return processReviseWithAiAction(rootDir, { filePath: payload.filePath, note }, env, fetchImpl, geminiCaller);
  }

  // Mode 1: Keputusan terhadap dokumen outputs/**/*.md
  if (payload.filePath) {
    const filePath = String(payload.filePath).trim();
    const resolved = assertAllowedWritePath(rootDir, filePath);
    const outputsDir = path.resolve(rootDir, 'outputs');
    const relFromOutputs = path.relative(outputsDir, resolved);
    if (!relFromOutputs || relFromOutputs.startsWith('..') || path.isAbsolute(relFromOutputs)) {
      throw httpError(403, 'filePath harus berada di dalam folder outputs/**/*.md.');
    }
    if (!fs.existsSync(resolved)) {
      throw httpError(404, `Dokumen tidak ditemukan: ${filePath}`);
    }

    const raw = fs.readFileSync(resolved, 'utf8');
    const { meta, body: docBody } = parseFrontmatterMeta(raw);
    const folderAgent = relFromOutputs.split(path.sep)[0] || 'trian';
    const agentKey = (meta.agent || folderAgent).toLowerCase();
    const title = meta.title || path.basename(resolved, '.md');
    const shortTitle = clip(title, 48);

    let nextContent;
    if (action === 'approve') {
      nextContent = updateFrontmatterStatus(raw, 'approved');
    } else {
      const base = updateFrontmatterStatus(raw, 'waiting_approval').trimEnd();
      const stamp = formatWibTimestamp();
      const quotedNote = note
        .split(/\r?\n/)
        .map((l) => `> ${l}`)
        .join('\n');
      nextContent = `${base}\n\n---\n\n### Catatan Revisi CEO (${stamp})\n\n${quotedNote}\n`;
    }
    safeWriteFile(rootDir, filePath, nextContent);

    const laporan = readJson(rootDir, 'src/laporan.json');
    if (laporan[agentKey]) {
      const entry = laporan[agentKey];
      const existingWaiting = Array.isArray(entry.menunggu) ? [...entry.menunggu] : [];
      const docTokens = new Set([...tokensFromText(title), ...tokensFromText(path.basename(resolved, '.md'))]);

      if (action === 'approve') {
        let filtered = existingWaiting.filter((item) => {
          const itemTokens = tokensFromText(item);
          const overlap = itemTokens.filter((tok) => docTokens.has(tok)).length;
          return overlap === 0;
        });
        if (filtered.length === existingWaiting.length && existingWaiting.length === 1) {
          filtered = [];
        }
        if (filtered.length > 0) entry.menunggu = filtered;
        else delete entry.menunggu;
        entry.ringkasan = sanitizePublicHudText(
          agentKey === 'adam'
            ? `${shortTitle} disetujui CEO; siap lanjut produksi di Studio Video.`
            : `${shortTitle} disetujui CEO; siap lanjut ke tahap berikutnya.`,
          110,
        );
      } else {
        const revItem = sanitizePublicHudText(`Revisi ${shortTitle}: ${note}`, 85);
        const deduped = existingWaiting.filter((item) => {
          const itemTokens = tokensFromText(item);
          return !item.toLowerCase().startsWith('revisi') && itemTokens.filter((tok) => docTokens.has(tok)).length === 0;
        });
        entry.menunggu = [revItem, ...deduped].slice(0, 3);
        entry.ringkasan = sanitizePublicHudText(`Catatan revisi CEO diterima untuk ${shortTitle}; sedang diperbarui.`, 110);
      }
      safeWriteFile(rootDir, 'src/laporan.json', `${JSON.stringify(laporan, null, 2)}\n`);
    }

    const response = {
      ok: true,
      action,
      filePath,
      status: action === 'approve' ? 'approved' : 'waiting_approval',
      agent: agentKey,
    };

    const liveAgents = getAllWorkspaceAgents(rootDir);
    const nameOf = (k, fallback) => liveAgents.find((a) => a.key === k)?.nama ?? fallback;
    const { configuredPath, resolvedPath } = resolveTrueloveWebPath(rootDir, env);
    const webPathForPrompt = fs.existsSync(resolvedPath) ? resolvedPath : configuredPath;

    // Batas aman coding: Ray -> Wibi SELALU lewat Antigravity (TIDAK via API Key)
    if (action === 'approve' && agentKey === 'ray') {
      response.handoff = {
        mode: 'antigravity_coding',
        targetAgent: 'wibi',
        prompt: buildWibiAntigravityPrompt(title, filePath, nameOf('ray', 'Ray'), nameOf('wibi', 'Wibi'), webPathForPrompt),
      };
      return response;
    }

    // Tahap akhir persiapan naskah: Adam -> langsung ke Studio Video (TIDAK estafet otomatis ke Ricko)
    if (action === 'approve' && agentKey === 'adam') {
      const explicitCodeMatch = docBody.match(/templateCode[^:\n]*:\s*[`"']?([a-z0-9][a-z0-9-]{1,40})[`"']?/i);
      const detectedTemplateId =
        extractTargetTemplateIds({
          explicitTemplateId: explicitCodeMatch?.[1] ?? '',
          texts: [title, filePath, docBody],
          maxCount: 1,
        })[0] ?? '';
      response.handoff = {
        mode: 'studio_video',
        templateId: detectedTemplateId || undefined,
      };
      return response;
    }

    // Handoff otomatis untuk rantai dokumen: Trian -> Ray, Rivan -> Salsa (ikut contentTrack), Salsa -> Ricko (kamera-hp) atau Adam (remotion)
    const docContentTrack = normalizeContentTrack(meta.content_track ?? meta.contenttrack);
    const handoffRule = action === 'approve' && autoHandoff ? AUTO_HANDOFF_MAP[agentKey] : null;
    if (handoffRule) {
      const targetAgent =
        typeof handoffRule.resolveTargetAgent === 'function'
          ? handoffRule.resolveTargetAgent(docContentTrack)
          : handoffRule.targetAgent;
      try {
        const execResult = await processExecuteAction(
          rootDir,
          {
            agentKey: targetAgent,
            task: handoffRule.buildTask(title, filePath, nameOf(agentKey, agentKey), nameOf('wibi', 'Wibi'), docContentTrack),
            sourceFilePath: filePath,
            ...(docContentTrack ? { contentTrack: docContentTrack } : {}),
          },
          env,
          fetchImpl,
          geminiCaller,
        );
        response.handoff = {
          mode: 'auto_document',
          ok: true,
          targetAgent,
          filePath: execResult.filePath,
          title: execResult.output.title,
          model: execResult.model,
          fallbackUsed: execResult.fallbackUsed,
          deepReadTemplates: execResult.deepReadTemplates ?? [],
          output: execResult.output,
        };
      } catch (err) {
        response.handoff = {
          mode: 'auto_document',
          ok: false,
          targetAgent,
          error: err instanceof Error ? err.message : 'Gagal menjalankan handoff otomatis.',
        };
      }
    }

    return response;
  }

  // Mode 2: Keputusan langsung pada butir menunggu di src/laporan.json (Mission Board)
  if (payload.boardAgentKey && payload.boardItemText) {
    const agentKey = String(payload.boardAgentKey).trim();
    const itemText = String(payload.boardItemText).trim();
    const laporan = readJson(rootDir, 'src/laporan.json');
    const entry = laporan[agentKey];
    if (!entry) throw httpError(404, `Agen "${agentKey}" tidak ditemukan di src/laporan.json.`);

    const waiting = Array.isArray(entry.menunggu) ? [...entry.menunggu] : [];
    if (action === 'approve') {
      const nextWaiting = waiting.filter((w) => w !== itemText);
      if (nextWaiting.length > 0) entry.menunggu = nextWaiting;
      else delete entry.menunggu;
      entry.ringkasan = sanitizePublicHudText(`Disetujui CEO: ${itemText}`, 110);
    } else {
      const updatedText = sanitizePublicHudText(`Revisi: ${note}`, 85);
      const nextWaiting = waiting.map((w) => (w === itemText ? updatedText : w));
      if (!nextWaiting.includes(updatedText)) nextWaiting.unshift(updatedText);
      entry.menunggu = nextWaiting;
      entry.ringkasan = sanitizePublicHudText(`Revisi CEO diterima: ${note}`, 110);
    }

    safeWriteFile(rootDir, 'src/laporan.json', `${JSON.stringify(laporan, null, 2)}\n`);
    return { ok: true, action, agent: agentKey };
  }

  throw httpError(400, 'Sertakan filePath (outputs/**/*.md) atau boardAgentKey + boardItemText.');
}

function getAllWorkspaceAgents(rootDir) {
  const officeAgents = readJson(rootDir, 'src/data/agents.json');
  const seen = new Set(officeAgents.map((a) => a.key));
  return [...officeAgents, ...STUDIO_AGENTS.filter((sa) => !seen.has(sa.key))];
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        reject(httpError(413, `Ukuran payload upload melebihi batas ${Math.round(maxBytes / (1024 * 1024))} MB.`));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(httpError(400, 'Format JSON tidak valid.'));
      }
    });
    req.on('error', () => {
      if (settled) return;
      settled = true;
      reject(httpError(400, 'Gagal membaca body request.'));
    });
  });
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

const LOCALHOST_ORIGIN_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i;

function applyLocalCorsHeaders(req, res) {
  const origin = String(req.headers.origin ?? '').trim();
  const allowOrigin = LOCALHOST_ORIGIN_RE.test(origin) ? origin : 'http://localhost:3002';
  res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export function attachLocalApiMiddleware(server, getEnv = () => ({}), geminiCaller = defaultCallGeminiApi) {
  const rootDir = server.config.root;
  const postRoutes = new Set([
    '/api/local/agents',
    '/api/local/decision',
    '/api/local/execute',
    '/api/local/revise',
    '/api/local/video/capture-demo',
    '/api/local/video/upload-audio',
    '/api/local/video/upload-voice-ref',
    '/api/local/video/upload-brand-image',
    '/api/local/video/brand-motion-props',
    '/api/local/video/brand-motion-tts',
    '/api/brand-motion/tts',
    '/api/local/video/generate-clone-vn',
    '/api/local/video/update-timeline',
    '/api/local/video/select-template',
    '/api/local/video/sync-vn',
    '/api/local/video/open-studio',
    '/api/local/video/render',
  ]);

  server.middlewares.use(async (req, res, next) => {
    const urlPath = (req.url ?? '').split('?')[0];

    // Izinkan sinkronisasi 2 arah antara Remotion Studio (http://localhost:3002) dan HQ Workspace
    if (urlPath.startsWith('/api/local/video/') || urlPath.startsWith('/api/brand-motion/')) {
      applyLocalCorsHeaders(req, res);
      if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.end();
        return;
      }
    }

    // Sajikan hasil render MP4 lokal di /outputs/videos/<filename>.mp4 dan VO MP3 di /audio/vo/<filename>.mp3
    if (tryServeRenderedVideo(rootDir, req, res)) {
      return;
    }
    if (tryServeBrandVoAudio(rootDir, req, res)) {
      return;
    }

    if (urlPath === '/api/local/catalog-status') {
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, error: 'Gunakan method GET.' });
      }
      try {
        const status = getCatalogStatusPayload(rootDir, getEnv(), { syncLaporan: true });
        return sendJson(res, 200, status);
      } catch (err) {
        return sendJson(res, 200, {
          connected: false,
          resolvedPath: resolveTrueloveWebPath(rootDir, getEnv()).resolvedPath,
          templateCount: 0,
          packageCount: 0,
          premiumCount: 0,
          occasionCount: 0,
          interactiveCount: null,
          templates: [],
          syncedLaporan: false,
          error: err instanceof Error ? err.message : 'Gagal membaca status katalog.',
        });
      }
    }

    if (urlPath === '/api/local/video/state') {
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, error: 'Gunakan method GET.' });
      }
      try {
        const state = await getVideoStatePayload(rootDir);
        return sendJson(res, 200, state);
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Gagal membaca state Studio Video.' });
      }
    }

    if (!postRoutes.has(urlPath)) {
      return next();
    }
    if (req.method !== 'POST') {
      return sendJson(res, 405, { ok: false, error: 'Gunakan method POST.' });
    }

    try {
      const maxBytes =
        urlPath === '/api/local/video/upload-audio' ||
        urlPath === '/api/local/video/upload-voice-ref' ||
        urlPath === '/api/local/video/upload-brand-image'
          ? MAX_UPLOAD_BODY_BYTES
          : MAX_BODY_BYTES;
      const body = await readJsonBody(req, maxBytes);
      const env = getEnv();
      let result;

      if (urlPath === '/api/local/agents') {
        result = processAgentsAction(rootDir, body);
      } else if (urlPath === '/api/local/decision') {
        result = await processDecisionAction(rootDir, body, env, fetch, geminiCaller);
      } else if (urlPath === '/api/local/revise') {
        result = await processReviseWithAiAction(rootDir, body, env, fetch, geminiCaller);
      } else if (urlPath === '/api/local/execute') {
        result = await processExecuteAction(rootDir, body, env, fetch, geminiCaller);
      } else if (urlPath === '/api/local/video/capture-demo') {
        const { resolvedPath } = resolveTrueloveWebPath(rootDir, env);
        result = await processCaptureDemoAction(rootDir, body, env, resolvedPath);
      } else if (urlPath === '/api/local/video/upload-audio') {
        result = processUploadAudioAction(rootDir, body);
      } else if (urlPath === '/api/local/video/upload-voice-ref') {
        result = await processUploadVoiceRefAction(rootDir, body);
      } else if (urlPath === '/api/local/video/upload-brand-image') {
        result = processUploadBrandImageAction(rootDir, body);
      } else if (urlPath === '/api/local/video/brand-motion-props') {
        result = processUpdateBrandMotionPropsAction(rootDir, body);
      } else if (urlPath === '/api/brand-motion/tts' || urlPath === '/api/local/video/brand-motion-tts') {
        result = await processBrandMotionTtsAction(rootDir, body);
      } else if (urlPath === '/api/local/video/generate-clone-vn') {
        result = await processGenerateCloneVnAction(rootDir, body);
      } else if (urlPath === '/api/local/video/update-timeline') {
        result = processUpdateTimelineAction(rootDir, body);
      } else if (urlPath === '/api/local/video/select-template') {
        const { resolvedPath } = resolveTrueloveWebPath(rootDir, env);
        result = processSelectTemplateAction(rootDir, body, resolvedPath, extractTemplateVisualProfile);
      } else if (urlPath === '/api/local/video/sync-vn') {
        result = await processSyncVnAction(rootDir, body);
      } else if (urlPath === '/api/local/video/open-studio') {
        result = await processOpenStudioAction(rootDir);
      } else if (urlPath === '/api/local/video/render') {
        result = await processRenderVideoAction(rootDir, body);
      }
      return sendJson(res, 200, result);
    } catch (err) {
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 500;
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan pada Local API.';
      return sendJson(res, status, { ok: false, error: message });
    }
  });
}
