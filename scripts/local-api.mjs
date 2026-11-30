import fs from 'node:fs';
import path from 'node:path';

const ROOM_LABELS = {
  bizdev: 'Engineering & Ops',
  keuangan: 'Strategi & Produk',
  studio: 'Kreatif & Konten',
};

const VALID_ROOMS = new Set(['bizdev', 'keuangan', 'studio']);
const VALID_ROLES = new Set(['manager', 'eksekutor']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_BODY_BYTES = 128 * 1024;
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const AGENTS_SYNC_START = '<!-- AGENTS_SYNC_START -->';
const AGENTS_SYNC_END = '<!-- AGENTS_SYNC_END -->';

/** Peta handoff otomatis khusus dokumen (non-coding). Coding Ray -> Wibi wajib lewat Antigravity. */
export const AUTO_HANDOFF_MAP = {
  trian: {
    targetAgent: 'ray',
    buildTask: (title, filePath, sourceName, wibiName) =>
      `Berdasarkan dokumen PRD/strategi ${sourceName} yang baru disetujui berjudul "${title}" (${filePath}), susun Brief Desain template/UI mobile-first lengkap: konsep visual anti-duplikat (dibanding 47 template aktif), palet warna, tipografi, Opening Screen audio (<FloatingMusicPlayer />), pola 2-state anti-lockout (saveWebsiteResponse bila interaktif), serta spesifikasi handoff untuk ${wibiName} (Custom CSS scoped tanpa Tailwind & schema.json camelCase).`,
  },
  rivan: {
    targetAgent: 'salsa',
    buildTask: (title, filePath, sourceName) =>
      `Berdasarkan dokumen strategi konten ${sourceName} yang baru disetujui berjudul "${title}" (${filePath}), susun Storyboard & Script Produksi POV HP lengkap: framing tangan memegang HP, pencahayaan ruangan, urutan klik live demo (/demo/[templateId]) menonjolkan fitur interaktif (amplop/stempel SAH/kartu RSVP), daftar shot detik-per-detik, dan rekomendasi background sound tren Indonesia.`,
  },
  salsa: {
    targetAgent: 'ricko',
    buildTask: (title, filePath, sourceName) =>
      `Berdasarkan storyboard produksi ${sourceName} yang baru disetujui berjudul "${title}" (${filePath}), susun Jadwal Tayang optimal (slot 12.30 WIB & 20.00 WIB) selama 7 hari ke depan beserta rencana pengukuran metrik (retention rate 3 detik, completion rate, CTR menuju Landing Page /explore, dan evaluasi konversi).`,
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

export function buildWibiAntigravityPrompt(title, filePath, rayName = 'Ray', wibiName = 'Wibi') {
  return `Handoff Coding ${wibiName} (key: wibi) dari brief ${rayName} (key: ray) yang sudah disetujui: "${title}" (${filePath}). Baca brief tersebut secara lengkap, lalu implementasikan komponen template produksi di repo ../truelove-platform/ menggunakan Next.js 15, React 19, TypeScript strict, Custom CSS (scoped <style>, TANPA Tailwind CSS), Framer Motion 12, schema.json camelCase (hanya 5 tipe valid: text, textarea, date, media, music), <FloatingMusicPlayer />, dan saveWebsiteResponse (2-state anti-lockout). Daftarkan di config/templates.ts & lib/website-renderer.tsx, pastikan npm run db:seed & npx tsc --noEmit lulus, lalu catat ringkasannya di outputs/wibi/ dan sinkronkan src/laporan.json.`;
}

function isCodingRestrictedTask(agentKey, task) {
  if (agentKey === 'wibi') return true;
  const lower = String(task ?? '').toLowerCase();
  return /\.\.\/truelove-platform|truelove-platform\/|tulis kode produksi|coding komponen|edit .*\.tsx|buat .*index\.tsx|db:seed|prisma/.test(lower);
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

/* ---------- AI Eksekutor Server-Side (Gemini REST API) ---------- */

export async function processExecuteAction(rootDir, payload, env = {}, fetchImpl = fetch) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload JSON tidak valid.');
  }

  const agentKey = String(payload.agentKey ?? '').trim().toLowerCase();
  const task = String(payload.task ?? '').trim();
  const sourceFilePath = payload.sourceFilePath ? String(payload.sourceFilePath).trim() : null;

  if (!agentKey) throw httpError(400, 'Pilih agen terlebih dahulu.');
  if (!task || task.length < 4) throw httpError(400, 'Instruksi tugas wajib diisi (minimal 4 karakter).');
  if (task.length > 2000) throw httpError(400, 'Instruksi tugas maksimal 2000 karakter.');

  if (isCodingRestrictedTask(agentKey, task)) {
    throw httpError(
      400,
      'Batas aman Hybrid: tugas coding Wibi atau perubahan repo ../truelove-platform tidak dijalankan lewat Gemini API Key. Gunakan tombol Handoff ke Antigravity agar kode produksi terverifikasi penuh.',
    );
  }

  const agents = readJson(rootDir, 'src/data/agents.json');
  const agent = agents.find((a) => a.key === agentKey);
  if (!agent) {
    throw httpError(404, `Agen "${agentKey}" tidak ditemukan di src/data/agents.json.`);
  }

  const apiKey = String(env.GEMINI_API_KEY ?? '').trim();
  const model = String(env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  if (!apiKey || apiKey === 'your_api_key_here' || apiKey.length < 10) {
    throw httpError(
      400,
      'GEMINI_API_KEY belum diisi di file .env. Tambahkan GEMINI_API_KEY=<api_key_anda> (opsional GEMINI_MODEL=gemini-2.5-flash) di root repo kantor-truelove lalu coba lagi.',
    );
  }

  const geminiDocPath = path.resolve(rootDir, 'GEMINI.md');
  const geminiContext = fs.existsSync(geminiDocPath) ? fs.readFileSync(geminiDocPath, 'utf8') : '';

  let sourceContextBlock = '';
  if (sourceFilePath) {
    const resolvedSrc = assertAllowedWritePath(rootDir, sourceFilePath);
    if (fs.existsSync(resolvedSrc)) {
      const srcRaw = fs.readFileSync(resolvedSrc, 'utf8');
      const parsedSrc = parseFrontmatterMeta(srcRaw);
      sourceContextBlock = `\n\n--- DOKUMEN REFERENSI UPSTREAM (${sourceFilePath}) ---\nJudul: ${parsedSrc.meta.title ?? sourceFilePath}\nIsi:\n${parsedSrc.body.slice(0, 6000)}\n--- AKHIR DOKUMEN REFERENSI ---`;
    }
  }

  const systemInstruction = [
    '=== PRIORITAS UTAMA: IDENTITAS AGEN AKTIF (SUMBER TUNGGAL: src/data/agents.json) ===',
    `Kamu bertindak sebagai **${agent.nama}** (key internal: \`${agent.key}\`, ruang: ${ROOM_LABELS[agent.ruang] ?? agent.ruang}, peran: ${agent.peran ?? 'eksekutor'}).`,
    `Jobdesc / Tugas aktif kamu: ${agent.tugas}.`,
    'Jika nama atau tugas di src/data/agents.json berbeda dengan nama historis di catatan lama, WAJIB gunakan nama, peran, dan jobdesc terbaru dari src/data/agents.json di atas (sambil tetap menggunakan key internal untuk folder outputs/<key>/).',
    'Daftar lengkap tim agen aktif saat ini (src/data/agents.json):',
    JSON.stringify(agents.map((a) => ({ key: a.key, nama: a.nama, ruang: a.ruang, peran: a.peran ?? 'eksekutor', tugas: a.tugas }))),
    '=== KONTEKS BISNIS & STANDAR PRODUK TRUELOVE (GEMINI.md) ===',
    'WAJIB ikuti seluruh fakta produk, 7 occasion aktif, 47 template (12 Premium), 5 paket resmi, standar Custom CSS tanpa Tailwind CSS, fitur <FloatingMusicPlayer />, saveWebsiteResponse & Reset Jawaban Penerima, serta aturan output pada GEMINI.md berikut:',
    geminiContext,
    '=== ATURAN OUTPUT WAJIB ===',
    '- Jawab HANYA dalam objek JSON valid sesuai schema: { "title", "summary", "status", "body" }.',
    '- "title": judul singkat dokumen (maks. 85 karakter, Bahasa Indonesia).',
    '- "summary": ringkasan 1 kalimat MAKSIMAL 110 karakter, DILARANG mencantumkan nominal uang/rupiah, angka omzet, nomor rekening, atau data pribadi pelanggan (aman untuk HUD video publik).',
    '- "status": pilih "waiting_approval" jika dokumen adalah brief/strategi/konsep/naskah/rencana yang butuh persetujuan CEO, atau "done" jika merupakan template/SOP final siap pakai.',
    '- "body": konten Markdown lengkap, terstruktur (heading ##, bullet list, blockquote, dll.), praktis dan langsung bisa dipakai tim TRUELOVE. Jangan sertakan YAML frontmatter di dalam "body".',
  ].join('\n\n');

  const userPrompt = `Instruksi tugas dari CEO untuk ${agent.nama}:\n${task}${sourceContextBlock}`;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let res;
  try {
    res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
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
        },
      }),
      signal: AbortSignal.timeout(45000),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError') {
      throw httpError(504, 'Permintaan ke Gemini API timeout (>45 detik). Coba persingkat instruksi atau ulangi sebentar lagi.');
    }
    throw httpError(502, `Gagal menghubungi Gemini API: ${err instanceof Error ? err.message : 'koneksi bermasalah'}.`);
  }

  if (res.status === 429) {
    throw httpError(429, 'Rate limit Gemini API tercapai (HTTP 429). Tunggu 15–60 detik sejenak lalu coba jalankan lagi.');
  }
  if (res.status === 401 || res.status === 403) {
    throw httpError(401, `GEMINI_API_KEY ditolak oleh Google AI (${res.status}). Periksa kembali kunci API & izin model "${model}" di file .env.`);
  }
  if (res.status === 404) {
    throw httpError(400, `Model Gemini "${model}" tidak ditemukan. Gunakan GEMINI_MODEL=gemini-2.5-flash di file .env.`);
  }
  if (!res.ok) {
    let detail = '';
    try {
      const errData = await res.json();
      detail = errData?.error?.message ? `: ${errData.error.message}` : '';
    } catch {
      /* abaikan */
    }
    throw httpError(502, `Gemini API mengembalikan HTTP ${res.status}${detail}.`);
  }

  const payloadRes = await res.json();
  const rawPartText = payloadRes?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!rawPartText.trim()) {
    throw httpError(502, 'Gemini API mengembalikan respons kosong. Silakan ulangi dengan instruksi yang lebih spesifik.');
  }

  let parsed;
  try {
    parsed = extractGeminiJson(rawPartText);
  } catch {
    throw httpError(502, 'Format output terstruktur dari Gemini tidak valid. Silakan coba jalankan kembali.');
  }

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
    '---',
    '',
    body,
    '',
  ].join('\n');

  safeWriteFile(rootDir, filePath, mdContent);

  // Sinkronisasi src/laporan.json (bebas data sensitif / nominal uang)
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
    model,
    output: {
      path: filePath,
      filename: path.basename(filePath),
      title,
      agent: agentKey,
      date: dateStr,
      status,
      summary,
      body,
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

export async function processDecisionAction(rootDir, payload, env = {}, fetchImpl = fetch) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, 'Payload JSON tidak valid.');
  }

  const action = String(payload.action ?? '').trim();
  const note = String(payload.note ?? '').trim();
  const autoHandoff = Boolean(payload.autoHandoff);

  if (action !== 'approve' && action !== 'revise') {
    throw httpError(400, 'Action harus "approve" atau "revise".');
  }
  if (action === 'revise' && !note) {
    throw httpError(400, 'Catatan revisi wajib diisi saat memilih Revisi.');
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
    const { meta } = parseFrontmatterMeta(raw);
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

    // Sinkronisasi src/laporan.json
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
        entry.ringkasan = sanitizePublicHudText(`${shortTitle} disetujui CEO; siap lanjut ke tahap berikutnya.`, 110);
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

    // Batas aman coding: Ray -> Wibi SELALU lewat Antigravity (TIDAK via API Key)
    const liveAgents = readJson(rootDir, 'src/data/agents.json');
    const nameOf = (k, fallback) => liveAgents.find((a) => a.key === k)?.nama ?? fallback;

    if (action === 'approve' && agentKey === 'ray') {
      response.handoff = {
        mode: 'antigravity_coding',
        targetAgent: 'wibi',
        prompt: buildWibiAntigravityPrompt(title, filePath, nameOf('ray', 'Ray'), nameOf('wibi', 'Wibi')),
      };
      return response;
    }

    // Handoff otomatis untuk rantai dokumen: Trian -> Ray, Rivan -> Salsa, Salsa -> Ricko
    const handoffRule = action === 'approve' && autoHandoff ? AUTO_HANDOFF_MAP[agentKey] : null;
    if (handoffRule) {
      try {
        const execResult = await processExecuteAction(
          rootDir,
          {
            agentKey: handoffRule.targetAgent,
            task: handoffRule.buildTask(title, filePath, nameOf(agentKey, agentKey), nameOf('wibi', 'Wibi')),
            sourceFilePath: filePath,
          },
          env,
          fetchImpl,
        );
        response.handoff = {
          mode: 'auto_document',
          ok: true,
          targetAgent: handoffRule.targetAgent,
          filePath: execResult.filePath,
          title: execResult.output.title,
        };
      } catch (err) {
        response.handoff = {
          mode: 'auto_document',
          ok: false,
          targetAgent: handoffRule.targetAgent,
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

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(httpError(413, 'Ukuran body request melebihi batas 128 KB.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(httpError(400, 'Format JSON tidak valid.'));
      }
    });
    req.on('error', () => reject(httpError(400, 'Gagal membaca body request.')));
  });
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export function attachLocalApiMiddleware(server, getEnv = () => ({})) {
  const rootDir = server.config.root;
  const routes = new Set(['/api/local/agents', '/api/local/decision', '/api/local/execute']);

  server.middlewares.use(async (req, res, next) => {
    const urlPath = (req.url ?? '').split('?')[0];
    if (!routes.has(urlPath)) {
      return next();
    }
    if (req.method !== 'POST') {
      return sendJson(res, 405, { ok: false, error: 'Gunakan method POST.' });
    }

    try {
      const body = await readJsonBody(req);
      let result;
      if (urlPath === '/api/local/agents') {
        result = processAgentsAction(rootDir, body);
      } else if (urlPath === '/api/local/decision') {
        result = await processDecisionAction(rootDir, body, getEnv());
      } else {
        result = await processExecuteAction(rootDir, body, getEnv());
      }
      return sendJson(res, 200, result);
    } catch (err) {
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 500;
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan pada Local API.';
      return sendJson(res, status, { ok: false, error: message });
    }
  });
}
