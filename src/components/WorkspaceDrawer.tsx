import { Fragment, memo, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AGEN, RUANGAN, SLOT_MEJA, STUDIO_AGENTS, type Agen, type PeranAgen, type RoomKey } from '../config';
import { AGENT_OUTPUTS, type AgentOutput, type ContentTrack, type OutputStatus } from '../lib/outputs';
import type { DeskState } from '../office';
import VideoStudioTab, { type StudioHandoffPayload, type StudioVnCues } from './VideoStudioTab';

type TabKey = 'tugas' | 'keputusan' | 'hasil' | 'video' | 'tim' | 'report';

export interface WorkspaceOpenIntent {
  token: number;
  tab: 'hasil' | 'video';
  agentKey?: string;
}

interface BoardMetric {
  label: string;
  nilai: string;
  name: string;
}

interface BoardItem {
  key: string;
  name: string;
  color: string;
  text: string;
}

export interface CatalogTemplateItem {
  id: string;
  name: string;
  category: string;
  tier: string;
}

export interface CatalogStatus {
  connected: boolean;
  configuredPath?: string;
  resolvedPath?: string;
  templateCount: number;
  packageCount: number;
  premiumCount?: number;
  occasionCount?: number;
  interactiveCount?: number | null;
  templates?: CatalogTemplateItem[];
  syncedLaporan?: boolean;
  error?: string;
}

interface WorkspaceDrawerProps {
  open: boolean;
  onClose: () => void;
  desks: readonly DeskState[];
  boardItems: readonly BoardItem[];
  boardMetrics: readonly BoardMetric[];
  catalogStatus: CatalogStatus | null;
  catalogLoading: boolean;
  onRefreshCatalog: (manual?: boolean) => Promise<void>;
  openIntent?: WorkspaceOpenIntent | null;
}

interface ExecuteApiResponse {
  ok: boolean;
  filePath: string;
  model: string;
  fallbackUsed?: boolean;
  deepReadTemplates?: string[];
  output: {
    path: string;
    filename: string;
    title: string;
    agent: string;
    date: string;
    status: OutputStatus;
    summary: string;
    contentTrack?: ContentTrack;
    body: string;
  };
}

interface DecisionApiResponse {
  ok: boolean;
  action: 'approve' | 'revise';
  filePath?: string;
  status?: OutputStatus;
  agent?: string;
  handoff?:
    | { mode: 'antigravity_coding'; targetAgent: 'wibi'; prompt: string }
    | { mode: 'studio_video'; templateId?: string }
    | {
        mode: 'auto_document';
        ok: true;
        targetAgent: string;
        filePath: string;
        title: string;
        model?: string;
        fallbackUsed?: boolean;
        deepReadTemplates?: string[];
        output?: ExecuteApiResponse['output'];
      }
    | { mode: 'auto_document'; ok: false; targetAgent: string; error: string };
}

interface ActionBanner {
  kind: 'approved' | 'handoff_done' | 'ray_wibi' | 'deep_read' | 'warn';
  title: string;
  detail?: string;
  openDocPath?: string;
  openDocLabel?: string;
  openStudioDoc?: AgentOutput;
  copyPrompt?: string;
  copyLabel?: string;
  deepReadTemplates?: string[];
}

const STATUS_LABEL: Record<OutputStatus, string> = {
  waiting_approval: 'Menunggu Approval',
  approved: 'Disetujui',
  done: 'Selesai',
};

const TRACK_BADGE_LABEL: Record<ContentTrack, string> = {
  'kamera-hp': '📱 Kamera HP',
  remotion: '🎬 Remotion',
};

function getAutoHandoffNextForDoc(doc: Pick<AgentOutput, 'agent' | 'contentTrack'>): { targetKey: string; suffix: string } | null {
  if (doc.agent === 'trian') return { targetKey: 'ray', suffix: 'Desain' };
  if (doc.agent === 'rivan') {
    return {
      targetKey: 'salsa',
      suffix: doc.contentTrack === 'kamera-hp' ? 'Storyboard Kamera HP' : 'Visual 4 Tahap Remotion',
    };
  }
  if (doc.agent === 'salsa') {
    if (doc.contentTrack === 'kamera-hp') {
      return { targetKey: 'ricko', suffix: 'Jadwal Tayang' };
    }
    return { targetKey: 'adam', suffix: 'Paket Video 4 Segmen' };
  }
  return null;
}

const QUICK_TASKS: { agent: string; label: string; prompt: string }[] = [
  {
    agent: 'rivan',
    label: '3 Hook Date RSVP',
    prompt: 'Buatkan 3 hook TikTok 3 detik, naskah POV singkat, caption, dan pinned comment kategori Date Invitation yang menonjolkan fitur jawaban RSVP tersimpan permanen & live demo HP.',
  },
  {
    agent: 'ray',
    label: 'Brief proposal-07',
    prompt: 'Susun brief konsep visual anti-duplikat untuk proposal-07 (Standard/Premium), lengkap dengan palet warna, Opening Screen audio, alur 2-state saveWebsiteResponse, dan handoff Custom CSS untuk Wibi.',
  },
  {
    agent: 'arga',
    label: 'Draf Follow-up WA',
    prompt: 'Buatkan 3 draf balasan WhatsApp ramah untuk follow-up calon pembeli yang sudah cek live demo tapi belum memilih paket (arahkan ke 5 paket resmi & add-on Premium tanpa hard-selling).',
  },
];

const COLOR_SWATCHES = ['#e63963', '#ff6b6b', '#ff8fab', '#f4a261', '#9b5de5', '#3a86ff', '#2a9d8f', '#10b981', '#0ea5e9', '#f59e0b'];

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

const TEMPLATE_ID_MATCH_RE = /\b(dear-you|(?:anniversary|loveletter|surprise|ourstory|apology|date|proposal)-\d{2})\b/i;

function resolveCatalogTemplateId(rawCandidate: string, templates: readonly CatalogTemplateItem[]): string {
  const clean = rawCandidate.trim().toLowerCase();
  if (!clean) return '';
  if (templates.length === 0) return clean;
  const exact = templates.find((t) => t.id.toLowerCase() === clean);
  if (exact) return exact.id;
  // Mis. Adam menulis "birthday-surprise-02" sedangkan ID katalog adalah "surprise-02"
  const suffixMatch = templates.find((t) => clean.endsWith(t.id.toLowerCase()) || t.id.toLowerCase().endsWith(clean));
  if (suffixMatch) return suffixMatch.id;
  return clean;
}

function cleanCueLine(raw: string): string {
  return raw
    .replace(/^[-*>\d.)\s#]+/, '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/^["""'']+|["""'']+$/g, '')
    .trim();
}

function extractAdamVideoBrief(
  doc: AgentOutput,
  templates: readonly CatalogTemplateItem[],
  serverTemplateId?: string,
): {
  templateId: string;
  templateTitle?: string;
  hookText?: string;
  highlights?: string[];
  ctaTitle?: string;
  ctaButton?: string;
  cues: StudioVnCues;
} {
  const body = doc.body.replace(/\r\n/g, '\n');
  const lines = body.split('\n');

  // 1. Deteksi templateId (prioritas: templateCode eksplisit -> regex ID -> nama di katalog)
  const codeMatch = body.match(/templateCode[^:\n]*:\s*[`"']?([a-z0-9][a-z0-9-]{1,40})[`"']?/i);
  const regexMatch = `${doc.title}\n${doc.path}\n${body}`.match(TEMPLATE_ID_MATCH_RE);
  let templateId = resolveCatalogTemplateId(codeMatch?.[1] || serverTemplateId || regexMatch?.[1] || '', templates);
  if (!templateId && templates.length > 0) {
    const lowerAll = `${doc.title} ${body}`.toLowerCase();
    const byName = templates.find((t) => t.name.length >= 4 && lowerAll.includes(t.name.toLowerCase()));
    if (byName) templateId = byName.id;
  }

  // 2. Ekstrak metadata copy (templateTitle, hookText, highlights, ctaTitle, ctaButton)
  const pickMetaLine = (keyRe: RegExp): string | undefined => {
    for (const line of lines) {
      const m = line.match(keyRe);
      if (m?.[1]) {
        const val = cleanCueLine(m[1]);
        if (val) return val;
      }
    }
    return undefined;
  };
  const templateTitle = pickMetaLine(/templateTitle\**\s*:\**\s*(.+)$/i);
  const hookText = pickMetaLine(/hookText\**\s*:\**\s*(.+)$/i);
  const ctaTitle = pickMetaLine(/ctaTitle\**\s*:\**\s*(.+)$/i);
  const ctaButton = pickMetaLine(/ctaButton\**\s*:\**\s*(.+)$/i);

  const highlights: string[] = [];
  const hlIdx = lines.findIndex((l) => /highlights\**\s*:/i.test(l));
  if (hlIdx !== -1) {
    for (let i = hlIdx + 1; i < lines.length && highlights.length < 3; i++) {
      const cur = lines[i]!;
      if (/^\s*[-*]\s*\*\*/.test(cur) || /^\s*#{1,4}\s+/.test(cur) || /^---/.test(cur.trim())) break;
      if (/^\s*(?:\d+[.)]|[-*])\s+/.test(cur)) {
        const cleaned = cleanCueLine(cur);
        if (cleaned) highlights.push(cleaned);
      }
    }
  }

  // 3. Ekstrak 4 segmen naskah lisan VN (prioritas format [HOOK]/[DEMO]/[HIGHLIGHTS]/[CTA], fallback #### Segmen 1..4)
  const bracketCues: Partial<Record<keyof StudioVnCues, string>> = {};
  const bracketRe = /^\s*(?:#{1,5}\s*)?(?:\*\*)?\[(HOOK|DEMO|HIGHLIGHTS|CTA)\](?:\*\*)?\s*:?\s*(.*)$/i;
  let activeBracket: keyof StudioVnCues | null = null;
  const bracketBuf: Record<keyof StudioVnCues, string[]> = { hook: [], demo: [], highlights: [], cta: [] };

  for (const line of lines) {
    const m = line.match(bracketRe);
    if (m) {
      const key = m[1]!.toLowerCase() as keyof StudioVnCues;
      activeBracket = key;
      const inlineText = cleanCueLine(m[2] ?? '');
      if (inlineText) bracketBuf[key].push(inlineText);
      continue;
    }
    if (activeBracket) {
      const trimmed = line.trim();
      if (/^---+$/.test(trimmed) || /^#{1,4}\s+/.test(trimmed)) {
        activeBracket = null;
        continue;
      }
      if (trimmed) {
        const cleaned = cleanCueLine(trimmed);
        if (cleaned) bracketBuf[activeBracket].push(cleaned);
      }
    }
  }
  for (const k of ['hook', 'demo', 'highlights', 'cta'] as const) {
    if (bracketBuf[k].length > 0) {
      bracketCues[k] = bracketBuf[k].join(' ').replace(/\s+/g, ' ').trim();
    }
  }

  const segBlocks: Record<keyof StudioVnCues, string[]> = {
    hook: [],
    demo: [],
    highlights: [],
    cta: [],
  };
  let activeSeg: keyof StudioVnCues | null = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^#{2,5}\s+/.test(trimmed) || /^\*{2}segmen\s+\d/i.test(trimmed)) {
      if (/segmen\s*1|\bhook\b/i.test(trimmed)) {
        activeSeg = 'hook';
        continue;
      }
      if (/segmen\s*2|\bdemo\b/i.test(trimmed)) {
        activeSeg = 'demo';
        continue;
      }
      if (/segmen\s*3|highlight|keunggulan/i.test(trimmed)) {
        activeSeg = 'highlights';
        continue;
      }
      if (/segmen\s*4|\bcta\b|penutup/i.test(trimmed)) {
        activeSeg = 'cta';
        continue;
      }
      if (/^#{2,3}\s+/.test(trimmed)) {
        activeSeg = null;
      }
    }
    if (activeSeg && trimmed) {
      segBlocks[activeSeg].push(trimmed);
    }
  }

  const pickCueFromBlock = (blockLines: string[], fallback?: string): string => {
    const audioLine = blockLines.find((l) => /(audio|vn\s*ceo|voice\s*over|\bvo\b|narasi|dialog|skrip)/i.test(l));
    if (audioLine) {
      const afterColon = audioLine.split(':').slice(1).join(':').trim();
      const cleaned = cleanCueLine(afterColon || audioLine);
      if (cleaned) return cleaned;
    }
    const textLine = blockLines.find((l) => /(teks\s*on-?screen|caption|layar)/i.test(l));
    if (textLine) {
      const afterColon = textLine.split(':').slice(1).join(':').trim();
      const cleaned = cleanCueLine(afterColon || textLine);
      if (cleaned) return cleaned;
    }
    const firstNonVisual = blockLines.find((l) => !/^[-*]\s*\*\*visual/i.test(l));
    if (firstNonVisual) return cleanCueLine(firstNonVisual);
    return fallback ?? '';
  };

  const cues: StudioVnCues = {
    hook: bracketCues.hook || pickCueFromBlock(segBlocks.hook, hookText || doc.summary),
    demo: bracketCues.demo || pickCueFromBlock(segBlocks.demo, 'Tunjukkan live demo interaktif di layar HP & alur tombol pembukanya.'),
    highlights: bracketCues.highlights || pickCueFromBlock(segBlocks.highlights, highlights.join(' · ')),
    cta: bracketCues.cta || pickCueFromBlock(segBlocks.cta, ctaTitle ? `${ctaTitle}${ctaButton ? ` — ${ctaButton}` : ''}` : 'Cek link di bio sekarang!'),
  };

  return {
    templateId,
    templateTitle,
    hookText: hookText || cues.hook.slice(0, 110),
    highlights: highlights.length > 0 ? highlights : undefined,
    ctaTitle: ctaTitle || undefined,
    ctaButton: ctaButton || undefined,
    cues,
  };
}

function buildWibiAntigravityPrompt(
  doc: Pick<AgentOutput, 'title' | 'path'>,
  rayName: string,
  wibiName: string,
  webPathLabel = '../truelove',
): string {
  return `Handoff Coding ${wibiName} (key: wibi) dari brief ${rayName} (key: ray) yang sudah disetujui: "${doc.title}" (${doc.path}). Baca brief tersebut secara lengkap, lalu implementasikan komponen template produksi di repo web TRUELOVE (${webPathLabel}) menggunakan Next.js 15, React 19, TypeScript strict, Custom CSS (scoped <style>, TANPA Tailwind CSS), Framer Motion 12, dan 4 guardrails wajib GEMINI.md: (1) key wajib receiverName, heroTitle, eventDate konsisten di config/schema/demo; (2) struktur standar schema.fields; (3) guard website.status === 'published' (kecuali /demo/[templateId] atau preview pemilik); (4) mount awal <FloatingMusicPlayer /> sejak tampilan pembuka + saveWebsiteResponse 2-state anti-lockout. Daftarkan di config/templates.ts & lib/website-renderer.tsx, pastikan npm run db:seed & npx tsc --noEmit lulus, lalu catat ringkasannya di outputs/wibi/ dan sinkronkan src/laporan.json.`;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* lanjut ke fallback textarea */
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

async function postLocalApi<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('Local API hanya aktif saat dijalankan lewat npm run dev.');
  }
  const data = (await res.json()) as T & { ok?: boolean; error?: string };
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Gagal memproses permintaan (${res.status}).`);
  }
  return data;
}

/* ---------- Renderer Markdown ringan tanpa dependency eksternal ---------- */

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={key}>{renderInline(token.slice(2, -2), `${key}-b`)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={key}>{renderInline(token.slice(1, -1), `${key}-i`)}</em>);
    } else if (match[2] && match[3]) {
      const href = match[3];
      const external = href.startsWith('http');
      nodes.push(
        <a key={key} href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer noopener' : undefined}>
          {match[2]}
        </a>,
      );
    } else {
      nodes.push(token);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function renderMarkdown(markdown: string): ReactNode[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let keyIdx = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith('```')) {
        codeLines.push(lines[i]!);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre key={`code-${keyIdx++}`} className="ko-md-pre" data-lang={lang || undefined}>
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${keyIdx++}`} className="ko-md-hr" />);
      i++;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1]!.length;
      const content = renderInline(headingMatch[2]!, `h-${keyIdx}`);
      const k = `h-${keyIdx++}`;
      if (level === 1) blocks.push(<h1 key={k}>{content}</h1>);
      else if (level === 2) blocks.push(<h2 key={k}>{content}</h2>);
      else if (level === 3) blocks.push(<h3 key={k}>{content}</h3>);
      else blocks.push(<h4 key={k}>{content}</h4>);
      i++;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith('>')) {
        quoteLines.push(lines[i]!.trim().replace(/^>\s?/, ''));
        i++;
      }
      const qKey = `q-${keyIdx++}`;
      blocks.push(
        <blockquote key={qKey} className="ko-md-quote">
          {quoteLines.map((ql, qi) =>
            ql.trim() ? (
              <p key={`${qKey}-${qi}`}>{renderInline(ql, `${qKey}-${qi}`)}</p>
            ) : (
              <span key={`${qKey}-${qi}`} className="ko-md-quote-gap" />
            ),
          )}
        </blockquote>,
      );
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: { text: string; nested: boolean }[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]!)) {
        const rawLine = lines[i]!;
        const indent = rawLine.match(/^(\s*)/)?.[1]?.length ?? 0;
        items.push({ text: rawLine.replace(/^\s*[-*]\s+/, ''), nested: indent >= 2 });
        i++;
      }
      const ulKey = `ul-${keyIdx++}`;
      blocks.push(
        <ul key={ulKey} className="ko-md-list">
          {items.map((it, li) => (
            <li key={`${ulKey}-${li}`} className={it.nested ? 'is-nested' : undefined}>
              {renderInline(it.text, `${ulKey}-${li}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: { text: string; sub: string[] }[] = [];
      while (i < lines.length) {
        const cur = lines[i]!;
        if (/^\s*\d+\.\s+/.test(cur)) {
          items.push({ text: cur.replace(/^\s*\d+\.\s+/, ''), sub: [] });
          i++;
        } else if (/^\s{2,}[-*]\s+/.test(cur) && items.length > 0) {
          items[items.length - 1]!.sub.push(cur.replace(/^\s*[-*]\s+/, ''));
          i++;
        } else {
          break;
        }
      }
      const olKey = `ol-${keyIdx++}`;
      blocks.push(
        <ol key={olKey} className="ko-md-list ko-md-ol">
          {items.map((it, li) => (
            <li key={`${olKey}-${li}`}>
              <span>{renderInline(it.text, `${olKey}-${li}`)}</span>
              {it.sub.length > 0 && (
                <ul className="ko-md-sublist">
                  {it.sub.map((s, si) => (
                    <li key={`${olKey}-${li}-${si}`}>{renderInline(s, `${olKey}-${li}-${si}`)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !lines[i]!.trim().startsWith('```') &&
      !lines[i]!.trim().startsWith('>') &&
      !/^#{1,4}\s+/.test(lines[i]!.trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i]!.trim()) &&
      !/^\s*[-*]\s+/.test(lines[i]!) &&
      !/^\s*\d+\.\s+/.test(lines[i]!)
    ) {
      paraLines.push(lines[i]!.trim());
      i++;
    }
    const pKey = `p-${keyIdx++}`;
    blocks.push(
      <p key={pKey}>
        {paraLines.map((pl, pi) => (
          <Fragment key={`${pKey}-${pi}`}>
            {pi > 0 && <br />}
            {renderInline(pl, `${pKey}-${pi}`)}
          </Fragment>
        ))}
      </p>,
    );
  }

  return blocks;
}

/* ---------- Komponen Sidebar Drawer HQ Workspace ---------- */

const WorkspaceDrawer = memo(function WorkspaceDrawer({
  open,
  onClose,
  desks,
  boardItems,
  boardMetrics,
  catalogStatus,
  catalogLoading,
  onRefreshCatalog,
  openIntent,
}: WorkspaceDrawerProps) {
  const [tab, setTab] = useState<TabKey>('keputusan');
  const [agentFilter, setAgentFilter] = useState<string>('all');
  const [selectedDocPath, setSelectedDocPath] = useState<string | null>(null);
  const [studioHandoff, setStudioHandoff] = useState<StudioHandoffPayload | null>(null);
  const [liveOutputs, setLiveOutputs] = useState<AgentOutput[]>([]);
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [handoffLoadingLabel, setHandoffLoadingLabel] = useState<string | null>(null);
  const [reviseTarget, setReviseTarget] = useState<string | null>(null);
  const [reviseNote, setReviseNote] = useState('');
  const [actionBanner, setActionBanner] = useState<ActionBanner | null>(null);

  // State tab Beri Tugas (AI Eksekutor Gemini + On-Demand Deep Read + Jalur Konten Rivan/Emed)
  const [taskAgent, setTaskAgent] = useState<string>('rivan');
  const [taskContentTrack, setTaskContentTrack] = useState<ContentTrack>('remotion');
  const [taskTemplateId, setTaskTemplateId] = useState<string>('');
  const [taskInput, setTaskInput] = useState('');
  const [taskError, setTaskError] = useState<string | null>(null);

  // State tab Kelola Tim
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNama, setNewNama] = useState('');
  const [newTugas, setNewTugas] = useState('');
  const [newRuang, setNewRuang] = useState<RoomKey>('keuangan');
  const [newWarna, setNewWarna] = useState('#10b981');
  const [newPeran, setNewPeran] = useState<PeranAgen>('eksekutor');

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editTugas, setEditTugas] = useState('');
  const [editRuang, setEditRuang] = useState<RoomKey>('bizdev');
  const [editWarna, setEditWarna] = useState('#e63963');
  const [editPeran, setEditPeran] = useState<PeranAgen>('eksekutor');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const toastTimer = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  // Sinkronisasi klik avatar/meja 3D -> buka langsung profil/hasil agen atau Studio Video
  useEffect(() => {
    if (!openIntent) return;
    setTab(openIntent.tab);
    if (openIntent.tab === 'hasil') {
      setAgentFilter(openIntent.agentKey ?? 'all');
      setSelectedDocPath(null);
    }
  }, [openIntent]);

  // Lookup langsung ke AGEN (meja 3D) + STUDIO_AGENTS (Adam & Fathan virtual studio agar aman WebGL)
  const allWorkspaceAgents = [...AGEN, ...STUDIO_AGENTS.filter((sa) => !AGEN.some((a) => a.key === sa.key))];
  const agentMap = new Map<string, Pick<Agen, 'key' | 'nama' | 'tugas' | 'ruang' | 'warna' | 'peran'>>(
    allWorkspaceAgents.map((a) => [a.key, a]),
  );
  const getAgentName = (key: string, fallback?: string) => agentMap.get(key)?.nama ?? fallback ?? key;
  const getAgentColor = (key: string, fallback = '#e63963') => agentMap.get(key)?.warna ?? fallback;
  const executableAgents = allWorkspaceAgents.filter((a) => a.key !== 'wibi');
  const roomMap = new Map<RoomKey, string>(RUANGAN.map((r) => [r.key, r.label]));
  const roomCounts: Record<RoomKey, number> = { bizdev: 0, keuangan: 0, studio: 0 };
  for (const a of AGEN) roomCounts[a.ruang] = (roomCounts[a.ruang] ?? 0) + 1;

  const trianName = getAgentName('trian', 'Trian');
  const rayName = getAgentName('ray', 'Ray');
  const wibiName = getAgentName('wibi', 'Wibi');
  const rivanName = getAgentName('rivan', 'Rivan');
  const salsaName = getAgentName('salsa', 'Salsa');
  const adamName = getAgentName('adam', 'Adam');
  const trueloveWebPathLabel = catalogStatus?.connected && catalogStatus.resolvedPath
    ? catalogStatus.resolvedPath
    : catalogStatus?.configuredPath || '../truelove';

  // Gabungkan hasil HMR AGENT_OUTPUTS dengan cache liveOutputs agar dokumen baru langsung terbuka instan
  const allOutputs = useMemo(() => {
    const byPath = new Map<string, AgentOutput>();
    for (const o of AGENT_OUTPUTS) byPath.set(o.path, o);
    for (const o of liveOutputs) byPath.set(o.path, o);
    return [...byPath.values()].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.path.localeCompare(a.path);
    });
  }, [liveOutputs, desks]);

  const selectedDoc = useMemo(
    () => (selectedDocPath ? allOutputs.find((o) => o.path === selectedDocPath) ?? null : null),
    [selectedDocPath, allOutputs],
  );
  const waitingDocs = useMemo(() => allOutputs.filter((o) => o.status === 'waiting_approval'), [allOutputs]);
  const urgentItems = useMemo(
    () => desks.flatMap((d) => d.urgent.map((text) => ({ key: d.agen.key, name: d.agen.nama, color: d.agen.warna, text }))),
    [desks],
  );
  const filteredDocs = useMemo(
    () => (agentFilter === 'all' ? allOutputs : allOutputs.filter((o) => o.agent === agentFilter)),
    [agentFilter, allOutputs],
  );

  const showToast = (msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const triggerCopy = async (id: string, text: string, label: string) => {
    const ok = await copyToClipboard(text);
    setCopiedId(id);
    showToast(ok ? `${label} — Tersalin!` : 'Gagal menyalin ke clipboard', ok ? 'ok' : 'err');
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
  };

  const groupedTemplates = useMemo(() => {
    const groups = new Map<string, CatalogTemplateItem[]>();
    for (const t of catalogStatus?.templates ?? []) {
      const cat = t.category || 'general';
      const list = groups.get(cat) ?? [];
      list.push(t);
      groups.set(cat, list);
    }
    return [...groups.entries()];
  }, [catalogStatus?.templates]);

  const handleRunAgentTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!taskInput.trim()) {
      setTaskError('Tulis instruksi tugas terlebih dahulu.');
      return;
    }
    setTaskError(null);
    setBusyKey('execute-task');
    try {
      const res = await postLocalApi<ExecuteApiResponse>('/api/local/execute', {
        agentKey: taskAgent,
        task: taskInput.trim(),
        templateId: taskTemplateId || undefined,
        contentTrack: taskAgent === 'rivan' || taskAgent === 'salsa' ? taskContentTrack : undefined,
      });
      const createdDoc: AgentOutput = {
        ...res.output,
        raw: res.output.body,
      };
      setLiveOutputs((prev) => [createdDoc, ...prev.filter((x) => x.path !== createdDoc.path)]);
      setTaskInput('');
      setSelectedDocPath(createdDoc.path);
      setTab('hasil');
      const deepIds = res.deepReadTemplates ?? [];
      if (deepIds.length > 0) {
        setActionBanner({
          kind: 'deep_read',
          title: `${getAgentName(taskAgent)} selesai membuat dokumen (${res.model}${res.fallbackUsed ? ' · fallback' : ''}).`,
          detail: createdDoc.title,
          deepReadTemplates: deepIds,
        });
      }
      showToast(
        `✓ ${getAgentName(taskAgent)} selesai (${res.model}${res.fallbackUsed ? ' · fallback' : ''})${
          deepIds.length ? ` · Kode dibaca: ${deepIds.join(', ')}` : ''
        }!`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menjalankan agen.';
      setTaskError(message);
      showToast(message, 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDocAiRevise = async (doc: AgentOutput, note: string) => {
    const trimmed = note.trim();
    if (!trimmed) {
      showToast('Isi catatan revisi singkat terlebih dahulu.', 'err');
      return;
    }
    const key = `revise-ai-${doc.path}`;
    setBusyKey(key);
    try {
      const res = await postLocalApi<ExecuteApiResponse>('/api/local/revise', {
        filePath: doc.path,
        note: trimmed,
      });
      const updatedDoc: AgentOutput = {
        ...res.output,
        raw: res.output.body,
      };
      setLiveOutputs((prev) => [updatedDoc, ...prev.filter((x) => x.path !== updatedDoc.path)]);
      setReviseTarget(null);
      setReviseNote('');
      setSelectedDocPath(updatedDoc.path);
      setTab('hasil');
      const deepIds = res.deepReadTemplates ?? [];
      if (deepIds.length > 0) {
        setActionBanner({
          kind: 'deep_read',
          title: `Dokumen ditulis ulang oleh AI (${res.model}${res.fallbackUsed ? ' · fallback' : ''}).`,
          detail: updatedDoc.title,
          deepReadTemplates: deepIds,
        });
      }
      showToast(
        `✓ Dokumen "${updatedDoc.title}" ditulis ulang AI (${res.model}${res.fallbackUsed ? ' · fallback' : ''})${
          deepIds.length ? ` · Kode dibaca: ${deepIds.join(', ')}` : ''
        }!`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menjalankan revisi otomatis AI.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDocDecision = async (doc: AgentOutput, action: 'approve' | 'revise', opts?: { note?: string; autoHandoff?: boolean }) => {
    const autoHandoff = Boolean(opts?.autoHandoff);
    const key = `${action}${autoHandoff ? '-auto' : ''}-${doc.path}`;
    if (action === 'revise' && !opts?.note?.trim()) {
      showToast('Isi catatan revisi singkat terlebih dahulu.', 'err');
      return;
    }
    setBusyKey(key);
    if (action === 'approve' && autoHandoff) {
      const nextCfg = getAutoHandoffNextForDoc(doc);
      const nextLabel = nextCfg ? getAgentName(nextCfg.targetKey) : 'agen berikutnya';
      setHandoffLoadingLabel(`Menyetujui & menjalankan estafet ke ${nextLabel}…`);
    }
    try {
      const res = await postLocalApi<DecisionApiResponse>('/api/local/decision', {
        filePath: doc.path,
        action,
        note: opts?.note?.trim(),
        autoHandoff,
      });
      setReviseTarget(null);
      setReviseNote('');

      if (action === 'approve') {
        setLiveOutputs((prev) => {
          const exists = prev.some((x) => x.path === doc.path);
          if (exists) return prev.map((x) => (x.path === doc.path ? { ...x, status: 'approved' } : x));
          return [{ ...doc, status: 'approved' }, ...prev];
        });
      }

      if (res.handoff?.mode === 'antigravity_coding') {
        setActionBanner({
          kind: 'ray_wibi',
          title: `Brief ${rayName} disetujui! Lanjutkan implementasi ${wibiName} di workspace truelove.`,
          detail: doc.title,
          copyPrompt: res.handoff.prompt,
          copyLabel: `Copy Prompt Handoff ${wibiName}`,
          openDocPath: doc.path,
          openDocLabel: 'Buka di Hasil Agen',
        });
        showToast(`✓ Brief ${rayName} disetujui! Siap handoff ke ${wibiName}.`);
      } else if (res.handoff?.mode === 'studio_video') {
        setActionBanner({
          kind: 'approved',
          title: `Paket video ${adamName} disetujui! Siap lanjut produksi di Studio Video.`,
          detail: res.handoff.templateId ? `Template terdeteksi: ${res.handoff.templateId}` : doc.title,
          openStudioDoc: { ...doc, status: 'approved' },
          openDocPath: doc.path,
          openDocLabel: 'Baca Naskah',
        });
        showToast(`✓ Paket video ${adamName} disetujui! Siap lanjut ke Studio Video.`);
      } else if (res.handoff?.mode === 'auto_document') {
        const nextName = getAgentName(res.handoff.targetAgent);
        if (res.handoff.ok) {
          if (res.handoff.output) {
            const newDoc: AgentOutput = { ...res.handoff.output, raw: res.handoff.output.body };
            setLiveOutputs((prev) => [newDoc, ...prev.filter((x) => x.path !== newDoc.path)]);
          }
          const deepIds = res.handoff.deepReadTemplates ?? [];
          setActionBanner({
            kind: 'handoff_done',
            title: `Estafet selesai! ${nextName} telah membuat: ${res.handoff.title}`,
            detail: res.handoff.model ? `Model: ${res.handoff.model}${res.handoff.fallbackUsed ? ' (fallback)' : ''}` : undefined,
            openDocPath: res.handoff.filePath,
            openDocLabel: 'Buka Dokumen Baru',
            deepReadTemplates: deepIds,
          });
          showToast(`✓ Estafet ke ${nextName} selesai!`);
        } else {
          setActionBanner({
            kind: 'warn',
            title: `Disetujui! Namun estafet otomatis ke ${nextName} gagal.`,
            detail: res.handoff.error,
            openDocPath: doc.path,
            openDocLabel: 'Buka di Hasil Agen',
          });
          showToast(`Disetujui, tapi estafet ke ${nextName} gagal: ${res.handoff.error}`, 'err');
        }
      } else if (action === 'approve') {
        setActionBanner({
          kind: 'approved',
          title: 'Disetujui! Dokumen dipindahkan ke arsip Hasil Agen.',
          detail: doc.title,
          openDocPath: doc.path,
          openDocLabel: 'Buka di Hasil Agen',
        });
        showToast(`✓ "${doc.title}" disetujui!`);
      } else {
        showToast('✓ Catatan revisi disimpan ke dokumen & laporan.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan keputusan.', 'err');
    } finally {
      setBusyKey(null);
      setHandoffLoadingLabel(null);
    }
  };

  const handleApproveAdamToStudio = async (doc: AgentOutput, skipApprove = false) => {
    const key = `adam-studio-${doc.path}`;
    setBusyKey(key);
    try {
      let serverTemplateId: string | undefined;
      if (!skipApprove && doc.status === 'waiting_approval') {
        const res = await postLocalApi<DecisionApiResponse>('/api/local/decision', {
          filePath: doc.path,
          action: 'approve',
          autoHandoff: false,
        });
        if (res.handoff?.mode === 'studio_video') {
          serverTemplateId = res.handoff.templateId;
        }
        setLiveOutputs((prev) => {
          const exists = prev.some((x) => x.path === doc.path);
          if (exists) return prev.map((x) => (x.path === doc.path ? { ...x, status: 'approved' } : x));
          return [{ ...doc, status: 'approved' }, ...prev];
        });
      }

      const brief = extractAdamVideoBrief(doc, catalogStatus?.templates ?? [], serverTemplateId);
      const matchedTpl = (catalogStatus?.templates ?? []).find((t) => t.id === brief.templateId);

      // Ekstrak palet warna template otomatis + sinkronkan metadata & naskah 4 adegan Adam ke timeline-data.json
      try {
        if (brief.templateId) {
          await postLocalApi('/api/local/video/select-template', {
            templateId: brief.templateId,
            templateTitle: brief.templateTitle || matchedTpl?.name,
          });
        }
        await postLocalApi('/api/local/video/update-timeline', {
          ...(brief.templateId ? { templateCode: brief.templateId } : {}),
          ...(brief.templateTitle || matchedTpl?.name ? { templateTitle: brief.templateTitle || matchedTpl?.name } : {}),
          ...(brief.hookText ? { hookText: brief.hookText } : {}),
          ...(brief.highlights ? { highlights: brief.highlights } : {}),
          ...(brief.ctaTitle ? { ctaTitle: brief.ctaTitle } : {}),
          ...(brief.ctaButton ? { ctaButton: brief.ctaButton } : {}),
          scriptSegments: brief.cues,
        });
      } catch {
        /* abaikan bila hanya preview statis */
      }

      setReviseTarget(null);
      setReviseNote('');
      setStudioHandoff({
        token: Date.now(),
        templateId: brief.templateId || undefined,
        sourceTitle: doc.title,
        sourceFilename: doc.filename,
        cues: brief.cues,
      });
      setTab('video');
      setActionBanner({
        kind: 'handoff_done',
        title: skipApprove
          ? `Naskah 4 segmen ${adamName} dimuat ke Studio Video.`
          : `Naskah ${adamName} disetujui & dimuat ke Studio Video!`,
        detail: brief.templateId
          ? `Template aktif: ${brief.templateId} · cue 4 segmen VN CEO siap dibaca di bawah.`
          : 'Cue 4 segmen VN CEO dari Adam siap dibaca di bawah.',
      });
      showToast(
        brief.templateId
          ? `🎬 Lanjut ke Studio Video (${brief.templateId})!`
          : '🎬 Naskah 4 segmen Adam dimuat ke Studio Video!',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal melanjutkan naskah Adam ke Studio Video.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const handleBoardDecision = async (item: BoardItem, action: 'approve' | 'revise', note?: string) => {
    const key = `mb-${action}-${item.key}-${item.text}`;
    if (action === 'revise' && !note?.trim()) {
      showToast('Isi catatan revisi singkat terlebih dahulu.', 'err');
      return;
    }
    setBusyKey(key);
    try {
      await postLocalApi<DecisionApiResponse>('/api/local/decision', {
        boardAgentKey: item.key,
        boardItemText: item.text,
        action,
        note: note?.trim(),
      });
      setReviseTarget(null);
      setReviseNote('');
      showToast(action === 'approve' ? `✓ Keputusan ${item.name} disetujui!` : `✓ Revisi ${item.name} tersimpan!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan keputusan.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const startEditAgent = (a: Agen) => {
    setEditingKey(a.key);
    setEditNama(a.nama);
    setEditTugas(a.tugas);
    setEditRuang(a.ruang);
    setEditWarna(a.warna);
    setEditPeran(a.peran ?? 'eksekutor');
    setConfirmDeleteKey(null);
  };

  const handleCreateAgent = async (e: FormEvent) => {
    e.preventDefault();
    if (!newNama.trim() || !newTugas.trim()) {
      showToast('Nama dan tugas agen wajib diisi.', 'err');
      return;
    }
    setBusyKey('create-agent');
    try {
      await postLocalApi('/api/local/agents', {
        action: 'create',
        nama: newNama.trim(),
        tugas: newTugas.trim(),
        ruang: newRuang,
        warna: newWarna,
        peran: newPeran,
      });
      setNewNama('');
      setNewTugas('');
      setShowAddForm(false);
      showToast(`✓ Agen "${newNama.trim()}" ditambahkan ke kantor!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah agen.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateAgent = async (e: FormEvent, key: string) => {
    e.preventDefault();
    if (!editNama.trim() || !editTugas.trim()) {
      showToast('Nama dan tugas agen wajib diisi.', 'err');
      return;
    }
    setBusyKey(`update-${key}`);
    try {
      await postLocalApi('/api/local/agents', {
        action: 'update',
        key,
        nama: editNama.trim(),
        tugas: editTugas.trim(),
        ruang: editRuang,
        warna: editWarna,
        peran: editPeran,
      });
      setEditingKey(null);
      showToast(`✓ Profil "${editNama.trim()}" diperbarui!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui agen.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteAgent = async (a: Agen) => {
    setBusyKey(`delete-${a.key}`);
    try {
      await postLocalApi('/api/local/agents', { action: 'delete', key: a.key });
      setConfirmDeleteKey(null);
      showToast(`✓ Agen "${a.nama}" dihapus dari kantor.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus agen.', 'err');
    } finally {
      setBusyKey(null);
    }
  };

  const openDocument = (doc: AgentOutput) => {
    setSelectedDocPath(doc.path);
    setTab('hasil');
  };

  if (!open) return null;

  const decisionCount = waitingDocs.length + boardItems.length;
  const activeTaskAgent = agentMap.get(taskAgent);

  return (
    <div className="ko-ws-backdrop" role="presentation" onClick={onClose}>
      <aside className="ko-ws" role="dialog" aria-modal="true" aria-label="HQ Workspace TRUELOVE" onClick={(e) => e.stopPropagation()}>
        <header className="ko-ws-head">
          <div className="ko-ws-head-main">
            <h2>HQ Workspace</h2>
            <p>TRUELOVE · {allWorkspaceAgents.length} Agen · Hybrid AI Executor</p>
            {catalogStatus && (
              <div className="ko-ws-cat-row">
                <span
                  className={`ko-ws-cat-badge${catalogStatus.connected ? ' is-ok' : ' is-warn'}`}
                  title={
                    catalogStatus.connected
                      ? `Read-only terhubung ke ${catalogStatus.resolvedPath} (${catalogStatus.templateCount} template, ${catalogStatus.packageCount} paket)`
                      : `${catalogStatus.error || 'TRUELOVE_WEB_PATH belum ketemu'} (${catalogStatus.resolvedPath ?? '../truelove'})`
                  }
                >
                  <i />
                  {catalogStatus.connected
                    ? `Katalog TRUELOVE: ${catalogStatus.templateCount} template terhubung`
                    : 'Katalog TRUELOVE belum terhubung (fallback GEMINI.md)'}
                </span>
                <button
                  type="button"
                  className="ko-ws-cat-refresh"
                  disabled={catalogLoading}
                  onClick={() => void onRefreshCatalog(true)}
                  aria-label="Muat ulang status katalog TRUELOVE"
                  title="Muat ulang status katalog"
                >
                  {catalogLoading ? '…' : '↻'}
                </button>
              </div>
            )}
          </div>
          <button type="button" className="ko-ws-close" onClick={onClose} aria-label="Tutup HQ Workspace">
            ✕
          </button>
        </header>

        <nav className="ko-ws-tabs ko-ws-tabs-5" role="tablist" aria-label="Menu HQ Workspace">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tugas'}
            className={tab === 'tugas' ? 'is-active' : undefined}
            onClick={() => setTab('tugas')}
          >
            Beri Tugas
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'keputusan'}
            className={tab === 'keputusan' ? 'is-active' : undefined}
            onClick={() => setTab('keputusan')}
          >
            Keputusan
            {decisionCount > 0 && <span className="ko-ws-pill">{decisionCount}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'hasil'}
            className={tab === 'hasil' ? 'is-active' : undefined}
            onClick={() => setTab('hasil')}
          >
            Hasil
            <span className="ko-ws-pill">{allOutputs.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'video'}
            className={tab === 'video' ? 'is-active' : undefined}
            onClick={() => setTab('video')}
          >
            Studio Video
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tim'}
            className={tab === 'tim' ? 'is-active' : undefined}
            onClick={() => setTab('tim')}
          >
            Tim
            <span className="ko-ws-pill">{allWorkspaceAgents.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'report'}
            className={tab === 'report' ? 'is-active' : undefined}
            onClick={() => setTab('report')}
          >
            Report
          </button>
        </nav>

        <div className="ko-ws-body">
          {handoffLoadingLabel && (
            <div className="ko-ws-feedback-banner is-loading" role="status" aria-live="polite">
              <span className="ko-ws-spin is-dark" aria-hidden="true" />
              <span>{handoffLoadingLabel}</span>
            </div>
          )}

          {actionBanner && !handoffLoadingLabel && (
            <section className={`ko-ws-feedback-banner is-${actionBanner.kind}`} role="status" aria-live="polite">
              <div className="ko-ws-card-top">
                <strong>{actionBanner.title}</strong>
                <button
                  type="button"
                  className="ko-ws-x-mini"
                  onClick={() => setActionBanner(null)}
                  aria-label="Tutup notifikasi"
                >
                  ✕
                </button>
              </div>
              {actionBanner.detail && <p className="ko-ws-summary">{actionBanner.detail}</p>}
              {actionBanner.deepReadTemplates && actionBanner.deepReadTemplates.length > 0 && (
                <div className="ko-ws-deep-tags">
                  <span className="ko-ws-deep-pill">Kode dibaca: {actionBanner.deepReadTemplates.join(', ')}</span>
                </div>
              )}
              {(actionBanner.copyPrompt || actionBanner.openDocPath || actionBanner.openStudioDoc) && (
                <div className="ko-ws-actions">
                  {actionBanner.openStudioDoc && (
                    <button
                      type="button"
                      className="is-primary"
                      onClick={() => void handleApproveAdamToStudio(actionBanner.openStudioDoc!, true)}
                    >
                      🎬 Lanjut ke Studio Video
                    </button>
                  )}
                  {actionBanner.copyPrompt && (
                    <button
                      type="button"
                      className="is-antigravity"
                      onClick={() =>
                        triggerCopy('banner-wibi', actionBanner.copyPrompt!, actionBanner.copyLabel || `Prompt Handoff ${wibiName}`)
                      }
                    >
                      {copiedId === 'banner-wibi' ? '✓ Tersalin!' : actionBanner.copyLabel || `Copy Prompt Handoff ${wibiName}`}
                    </button>
                  )}
                  {actionBanner.openDocPath && (
                    <button
                      type="button"
                      className={actionBanner.copyPrompt || actionBanner.openStudioDoc ? 'is-ghost' : 'is-primary'}
                      onClick={() => {
                        setSelectedDocPath(actionBanner.openDocPath!);
                        setTab('hasil');
                      }}
                    >
                      {actionBanner.openDocLabel || 'Buka di Hasil Agen'}
                    </button>
                  )}
                </div>
              )}
            </section>
          )}

          {/* TAB 1: BERI TUGAS (AI EKSEKUTOR GEMINI FLASH) */}
          {tab === 'tugas' && (
            <div className="ko-ws-stack">
              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Tugaskan Agen Eksekutor</h3>
                  <small>Gemini Flash · Server-side</small>
                </div>

                <form className="ko-ws-form" onSubmit={handleRunAgentTask}>
                  <div className="ko-ws-field">
                    <label>Pilih Agen Dokumen / Konten / Strategi</label>
                    <div className="ko-ws-agent-grid" role="radiogroup" aria-label="Pilih agen eksekutor">
                      {executableAgents.map((ag) => (
                        <button
                          key={ag.key}
                          type="button"
                          role="radio"
                          aria-checked={taskAgent === ag.key}
                          className={`ko-ws-agent-pick${taskAgent === ag.key ? ' is-selected' : ''}`}
                          style={{ ['--agent' as string]: ag.warna }}
                          onClick={() => {
                            setTaskAgent(ag.key);
                            setTaskError(null);
                          }}
                        >
                          <i />
                          <span>{ag.nama}</span>
                        </button>
                      ))}
                    </div>
                    {activeTaskAgent && <p className="ko-ws-role">{activeTaskAgent.tugas}</p>}
                  </div>

                  {(taskAgent === 'rivan' || taskAgent === 'salsa') && (
                    <div className="ko-ws-field">
                      <label>Jalur Konten ({activeTaskAgent?.nama ?? taskAgent})</label>
                      <div className="ko-ws-track-grid" role="radiogroup" aria-label="Pilih jalur konten">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={taskContentTrack === 'kamera-hp'}
                          className={`ko-ws-track-pick${taskContentTrack === 'kamera-hp' ? ' is-selected' : ''}`}
                          disabled={busyKey === 'execute-task'}
                          onClick={() => setTaskContentTrack('kamera-hp')}
                        >
                          <strong>📱 Syuting Kamera HP (Organik)</strong>
                          <small>Bebas POV nyata · estafet {salsaName} → Ricko</small>
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={taskContentTrack === 'remotion'}
                          className={`ko-ws-track-pick${taskContentTrack === 'remotion' ? ' is-selected' : ''}`}
                          disabled={busyKey === 'execute-task'}
                          onClick={() => setTaskContentTrack('remotion')}
                        >
                          <strong>🎬 Produksi Remotion (Studio Video)</strong>
                          <small>4 tahap mockup HP · estafet {salsaName} → {adamName}</small>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="ko-ws-field">
                    <label htmlFor="ceo-task-template">Fokus Template (Opsional)</label>
                    <select
                      id="ceo-task-template"
                      disabled={busyKey === 'execute-task'}
                      value={taskTemplateId}
                      onChange={(e) => setTaskTemplateId(e.target.value)}
                    >
                      <option value="">Umum / Tanpa Template Spesifik</option>
                      {groupedTemplates.map(([cat, list]) => (
                        <optgroup key={cat} label={`${formatCategoryLabel(cat)} (${list.length})`}>
                          {list.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.id} — {t.name} ({t.tier === 'premium' ? 'Premium' : 'Standard'})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <small className="ko-ws-hint">
                      Saat dipilih (atau ID template disebut di instruksi), AI otomatis membaca <code>config.ts</code>, <code>schema.json</code> &amp; JSX <code>index.tsx</code> secara read-only.
                    </small>
                  </div>

                  <div className="ko-ws-field">
                    <label htmlFor="ceo-task-input">Instruksi Tugas</label>
                    <textarea
                      id="ceo-task-input"
                      rows={4}
                      maxLength={2000}
                      required
                      disabled={busyKey === 'execute-task'}
                      placeholder='Contoh: "Buatkan 3 hook TikTok kategori Date RSVP yang menonjolkan fitur jawaban tersimpan permanen"'
                      value={taskInput}
                      onChange={(e) => setTaskInput(e.target.value)}
                    />
                  </div>

                  <div className="ko-ws-quick-row">
                    {QUICK_TASKS.map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        className="ko-ws-quick-chip"
                        disabled={busyKey === 'execute-task'}
                        onClick={() => {
                          setTaskAgent(q.agent);
                          setTaskInput(q.prompt);
                          setTaskError(null);
                        }}
                      >
                        ✦ {q.label}
                      </button>
                    ))}
                  </div>

                  {taskError && (
                    <div className="ko-ws-callout is-err" role="alert">
                      {taskError}
                    </div>
                  )}

                  <div className="ko-ws-actions">
                    <button type="submit" className="is-primary ko-ws-run-btn" disabled={busyKey === 'execute-task'}>
                      {busyKey === 'execute-task' ? (
                        <>
                          <span className="ko-ws-spin" aria-hidden="true" />
                          Menjalankan {activeTaskAgent?.nama ?? taskAgent}…
                        </>
                      ) : (
                        `▶ Jalankan ${activeTaskAgent?.nama ?? 'Agen'}`
                      )}
                    </button>
                  </div>
                </form>
              </section>

              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Aturan Hybrid & Handoff Otomatis</h3>
                  <small>GEMINI.md</small>
                </div>
                <div className="ko-ws-callout">
                  <p>
                    <strong>Rantai Dokumen Otomatis (1 Tahap):</strong> Approve <b>{trianName} → {rayName}</b>, <b>{rivanName} → {salsaName}</b> (mewarisi jalur konten), lalu dari <b>{salsaName}</b>: jalur <code>kamera-hp</code> langsung menuju <b>Ricko</b> (lewati {adamName}), sedangkan jalur <code>remotion</code> menuju <b>{adamName} → Studio Video</b>.
                  </p>
                  <p>
                    <strong>Batas Aman Coding ({wibiName}):</strong> Penulisan kode produksi di <code>{trueloveWebPathLabel}</code> tidak dijalankan via API Key — gunakan tombol <b>Copy Handoff {wibiName} (Antigravity)</b> pada brief {rayName} yang disetujui.
                  </p>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: KEPUTUSAN SAYA (APPROVE, APPROVE & LANJUT, HANDOFF WIBI, REVISI) */}
          {tab === 'keputusan' && (
            <div className="ko-ws-stack">
              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Menunggu Approval Dokumen</h3>
                  <small>outputs/**/*.md</small>
                </div>
                {waitingDocs.length === 0 ? (
                  <p className="ko-ws-empty">Semua dokumen agen di outputs/ sudah disetujui atau selesai.</p>
                ) : (
                  <ul className="ko-ws-cards">
                    {waitingDocs.map((doc) => {
                      const ag = agentMap.get(doc.agent);
                      const targetId = `doc:${doc.path}`;
                      const isRevising = reviseTarget === targetId;
                      const autoNext = getAutoHandoffNextForDoc(doc);
                      const isRay = doc.agent === 'ray';
                      const isAdam = doc.agent === 'adam';
                      const isBusy =
                        busyKey === `approve-${doc.path}` ||
                        busyKey === `approve-auto-${doc.path}` ||
                        busyKey === `adam-studio-${doc.path}` ||
                        busyKey === `revise-${doc.path}` ||
                        busyKey === `revise-ai-${doc.path}`;
                      const wibiCopyId = `wibi-copy-${doc.path}`;
                      return (
                        <li key={doc.path} className="ko-ws-card">
                          <div className="ko-ws-card-top">
                            <span className="ko-ws-agent" style={{ ['--agent' as string]: ag?.warna ?? '#e63963' }}>
                              <i />
                              {ag?.nama ?? doc.agent}
                            </span>
                            <div className="ko-ws-badges">
                              {doc.contentTrack && (
                                <span className="ko-ws-status" data-status="done">
                                  {TRACK_BADGE_LABEL[doc.contentTrack]}
                                </span>
                              )}
                              <span className="ko-ws-status" data-status={doc.status}>
                                {STATUS_LABEL[doc.status]}
                              </span>
                            </div>
                          </div>
                          <h4>{doc.title}</h4>
                          <p className="ko-ws-summary">{doc.summary}</p>
                          <div className="ko-ws-meta">
                            <code>{doc.path}</code>
                            {doc.date && <span>{doc.date}</span>}
                          </div>
                          <div className="ko-ws-actions">
                            <button
                              type="button"
                              className="is-approve"
                              disabled={isBusy}
                              onClick={() => handleDocDecision(doc, 'approve')}
                            >
                              {busyKey === `approve-${doc.path}` ? 'Menyimpan…' : '✓ Approve'}
                            </button>
                            {isAdam && (
                              <button
                                type="button"
                                className="is-primary"
                                disabled={isBusy}
                                onClick={() => void handleApproveAdamToStudio(doc, false)}
                              >
                                {busyKey === `adam-studio-${doc.path}` ? (
                                  <>
                                    <span className="ko-ws-spin" aria-hidden="true" />
                                    Menyiapkan Studio Video…
                                  </>
                                ) : (
                                  '🎬 Approve & Lanjut ke Studio Video'
                                )}
                              </button>
                            )}
                            {autoNext && (
                              <button
                                type="button"
                                className="is-primary"
                                disabled={isBusy}
                                onClick={() => handleDocDecision(doc, 'approve', { autoHandoff: true })}
                              >
                                {busyKey === `approve-auto-${doc.path}` ? (
                                  <>
                                    <span className="ko-ws-spin" aria-hidden="true" />
                                    Menjalankan {getAgentName(autoNext.targetKey)}…
                                  </>
                                ) : (
                                  `⚡ Approve & Lanjut → ${getAgentName(autoNext.targetKey)} (${autoNext.suffix})`
                                )}
                              </button>
                            )}
                            {isRay && (
                              <button
                                type="button"
                                className="is-antigravity"
                                onClick={() =>
                                  triggerCopy(
                                    wibiCopyId,
                                    buildWibiAntigravityPrompt(doc, rayName, wibiName, trueloveWebPathLabel),
                                    `Prompt Handoff ${wibiName} (Antigravity)`,
                                  )
                                }
                              >
                                {copiedId === wibiCopyId ? '✓ Tersalin!' : `Copy Handoff ${wibiName} (Antigravity)`}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setReviseTarget(isRevising ? null : targetId);
                                setReviseNote('');
                              }}
                            >
                              Revisi
                            </button>
                            <button type="button" className="is-ghost" onClick={() => openDocument(doc)}>
                              Baca
                            </button>
                          </div>
                          {isRevising && (
                            <div className="ko-ws-revise-box">
                              <textarea
                                rows={2}
                                disabled={isBusy}
                                placeholder="Tulis catatan revisi singkat dari CEO (mis. ganti tone lebih hangat, tambah 1 contoh hook)…"
                                value={reviseNote}
                                onChange={(e) => setReviseNote(e.target.value)}
                              />
                              <div className="ko-ws-actions">
                                <button
                                  type="button"
                                  className="is-primary ko-ws-run-btn"
                                  disabled={isBusy}
                                  onClick={() => handleDocAiRevise(doc, reviseNote)}
                                >
                                  {busyKey === `revise-ai-${doc.path}` ? (
                                    <>
                                      <span className="ko-ws-spin" aria-hidden="true" />
                                      Menulis ulang (AI)…
                                    </>
                                  ) : (
                                    '✦ Revisi Otomatis (AI)'
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDocDecision(doc, 'revise', { note: reviseNote })}
                                >
                                  {busyKey === `revise-${doc.path}` ? 'Menyimpan…' : 'Simpan Catatan Saja'}
                                </button>
                                <button type="button" className="is-ghost" disabled={isBusy} onClick={() => setReviseTarget(null)}>
                                  Batal
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {urgentItems.length > 0 && (
                <section className="ko-ws-section">
                  <div className="ko-ws-sec-head">
                    <h3>Prioritas Mendesak</h3>
                    <small>src/laporan.json</small>
                  </div>
                  <ul className="ko-ws-cards">
                    {urgentItems.map((it, idx) => {
                      const urgKey = `urg-${it.key}-${idx}`;
                      return (
                        <li key={urgKey} className="ko-ws-card is-urgent">
                          <div className="ko-ws-card-top">
                            <span className="ko-ws-agent" style={{ ['--agent' as string]: it.color }}>
                              <i />
                              {it.name}
                            </span>
                            <span className="ko-ws-status" data-status="urgent">
                              ⚠ Mendesak
                            </span>
                          </div>
                          <p className="ko-ws-item-text">{it.text}</p>
                          <div className="ko-ws-actions">
                            <button
                              type="button"
                              onClick={() =>
                                triggerCopy(
                                  urgKey,
                                  `Tindak lanjuti item mendesak dari ${it.name}: "${it.text}". Simpan hasil kerja nyata ke outputs/${it.key}/ dan perbarui src/laporan.json sesuai GEMINI.md.`,
                                  'Prompt Tindak Lanjut',
                                )
                              }
                            >
                              {copiedId === urgKey ? '✓ Tersalin!' : 'Copy Prompt Antigravity'}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Menunggu di Mission Board</h3>
                  <small>src/laporan.json</small>
                </div>
                {boardItems.length === 0 ? (
                  <p className="ko-ws-empty">Tidak ada butir menunggu keputusan di Mission Board.</p>
                ) : (
                  <ul className="ko-ws-cards">
                    {boardItems.map((it, idx) => {
                      const targetId = `mb:${it.key}:${idx}`;
                      const isRevising = reviseTarget === targetId;
                      const isBusy = busyKey === `mb-approve-${it.key}-${it.text}` || busyKey === `mb-revise-${it.key}-${it.text}`;
                      return (
                        <li key={targetId} className="ko-ws-card">
                          <div className="ko-ws-card-top">
                            <span className="ko-ws-agent" style={{ ['--agent' as string]: getAgentColor(it.key, it.color) }}>
                              <i />
                              {getAgentName(it.key, it.name)}
                            </span>
                            <span className="ko-ws-status" data-status="waiting_approval">
                              ⏳ Menunggu
                            </span>
                          </div>
                          <p className="ko-ws-item-text">{it.text}</p>
                          <div className="ko-ws-actions">
                            <button
                              type="button"
                              className="is-approve"
                              disabled={isBusy}
                              onClick={() => handleBoardDecision(it, 'approve')}
                            >
                              {busyKey === `mb-approve-${it.key}-${it.text}` ? 'Menyimpan…' : '✓ Approve'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setReviseTarget(isRevising ? null : targetId);
                                setReviseNote('');
                              }}
                            >
                              Revisi
                            </button>
                          </div>
                          {isRevising && (
                            <div className="ko-ws-revise-box">
                              <textarea
                                rows={2}
                                placeholder="Catatan revisi singkat untuk Mission Board…"
                                value={reviseNote}
                                onChange={(e) => setReviseNote(e.target.value)}
                              />
                              <div className="ko-ws-actions">
                                <button
                                  type="button"
                                  className="is-primary"
                                  disabled={isBusy}
                                  onClick={() => handleBoardDecision(it, 'revise', reviseNote)}
                                >
                                  {busyKey === `mb-revise-${it.key}-${it.text}` ? 'Mengirim…' : 'Kirim Revisi'}
                                </button>
                                <button type="button" className="is-ghost" onClick={() => setReviseTarget(null)}>
                                  Batal
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: HASIL AGEN */}
          {tab === 'hasil' &&
            (selectedDoc ? (
              <article className="ko-ws-reader">
                <div className="ko-ws-reader-bar">
                  <button type="button" className="ko-ws-back" onClick={() => setSelectedDocPath(null)}>
                    ← Daftar Hasil
                  </button>
                  <button
                    type="button"
                    className="ko-ws-copy-doc"
                    onClick={() => triggerCopy(`doc-copy-${selectedDoc.path}`, selectedDoc.body, 'Teks dokumen')}
                  >
                    {copiedId === `doc-copy-${selectedDoc.path}` ? '✓ Tersalin!' : 'Copy Teks'}
                  </button>
                </div>

                <header className="ko-ws-reader-head">
                  <div className="ko-ws-card-top">
                    <span className="ko-ws-agent" style={{ ['--agent' as string]: agentMap.get(selectedDoc.agent)?.warna ?? '#e63963' }}>
                      <i />
                      {agentMap.get(selectedDoc.agent)?.nama ?? selectedDoc.agent}
                    </span>
                    <div className="ko-ws-badges">
                      {selectedDoc.contentTrack && (
                        <span className="ko-ws-status" data-status="done">
                          {TRACK_BADGE_LABEL[selectedDoc.contentTrack]}
                        </span>
                      )}
                      <span className="ko-ws-status" data-status={selectedDoc.status}>
                        {STATUS_LABEL[selectedDoc.status]}
                      </span>
                    </div>
                  </div>
                  <h3>{selectedDoc.title}</h3>
                  <p className="ko-ws-summary">{selectedDoc.summary}</p>
                  <div className="ko-ws-meta">
                    <code>{selectedDoc.path}</code>
                    {selectedDoc.date && <span>{selectedDoc.date}</span>}
                  </div>
                  <div className="ko-ws-actions">
                    {selectedDoc.status === 'waiting_approval' && (
                      <>
                        <button
                          type="button"
                          className="is-approve"
                          disabled={
                            busyKey === `approve-${selectedDoc.path}` ||
                            busyKey === `approve-auto-${selectedDoc.path}` ||
                            busyKey === `adam-studio-${selectedDoc.path}` ||
                            busyKey === `revise-${selectedDoc.path}`
                          }
                          onClick={() => handleDocDecision(selectedDoc, 'approve')}
                        >
                          {busyKey === `approve-${selectedDoc.path}` ? 'Menyimpan…' : '✓ Approve'}
                        </button>
                        {selectedDoc.agent === 'adam' && (
                          <button
                            type="button"
                            className="is-primary"
                            disabled={
                              busyKey === `approve-${selectedDoc.path}` ||
                              busyKey === `adam-studio-${selectedDoc.path}` ||
                              busyKey === `revise-${selectedDoc.path}`
                            }
                            onClick={() => void handleApproveAdamToStudio(selectedDoc, false)}
                          >
                            {busyKey === `adam-studio-${selectedDoc.path}`
                              ? 'Menyiapkan Studio Video…'
                              : '🎬 Approve & Lanjut ke Studio Video'}
                          </button>
                        )}
                        {(() => {
                          const readerAutoNext = getAutoHandoffNextForDoc(selectedDoc);
                          if (!readerAutoNext) return null;
                          return (
                            <button
                              type="button"
                              className="is-primary"
                              disabled={
                                busyKey === `approve-${selectedDoc.path}` ||
                                busyKey === `approve-auto-${selectedDoc.path}` ||
                                busyKey === `revise-${selectedDoc.path}`
                              }
                              onClick={() => handleDocDecision(selectedDoc, 'approve', { autoHandoff: true })}
                            >
                              {busyKey === `approve-auto-${selectedDoc.path}`
                                ? `Menjalankan ${getAgentName(readerAutoNext.targetKey)}…`
                                : `⚡ Approve & Lanjut → ${getAgentName(readerAutoNext.targetKey)} (${readerAutoNext.suffix})`}
                            </button>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() => {
                            const id = `rd:${selectedDoc.path}`;
                            setReviseTarget(reviseTarget === id ? null : id);
                            setReviseNote('');
                          }}
                        >
                          Revisi
                        </button>
                      </>
                    )}
                    {selectedDoc.agent === 'adam' && selectedDoc.status !== 'waiting_approval' && (
                      <button
                        type="button"
                        className="is-primary"
                        disabled={busyKey === `adam-studio-${selectedDoc.path}`}
                        onClick={() => void handleApproveAdamToStudio(selectedDoc, true)}
                      >
                        {busyKey === `adam-studio-${selectedDoc.path}` ? 'Memuat Studio Video…' : '🎬 Buka di Studio Video'}
                      </button>
                    )}
                    {selectedDoc.agent === 'ray' && (
                      <button
                        type="button"
                        className="is-antigravity"
                        onClick={() =>
                          triggerCopy(
                            `rd-wibi-${selectedDoc.path}`,
                            buildWibiAntigravityPrompt(selectedDoc, rayName, wibiName, trueloveWebPathLabel),
                            `Prompt Handoff ${wibiName} (Antigravity)`,
                          )
                        }
                      >
                        {copiedId === `rd-wibi-${selectedDoc.path}` ? '✓ Tersalin!' : `Copy Handoff ${wibiName} (Antigravity)`}
                      </button>
                    )}
                  </div>
                  {reviseTarget === `rd:${selectedDoc.path}` && (
                    <div className="ko-ws-revise-box">
                      <textarea
                        rows={2}
                        disabled={busyKey === `revise-${selectedDoc.path}` || busyKey === `revise-ai-${selectedDoc.path}`}
                        placeholder="Tulis catatan revisi singkat dari CEO untuk dokumen ini…"
                        value={reviseNote}
                        onChange={(e) => setReviseNote(e.target.value)}
                      />
                      <div className="ko-ws-actions">
                        <button
                          type="button"
                          className="is-primary ko-ws-run-btn"
                          disabled={busyKey === `revise-${selectedDoc.path}` || busyKey === `revise-ai-${selectedDoc.path}`}
                          onClick={() => handleDocAiRevise(selectedDoc, reviseNote)}
                        >
                          {busyKey === `revise-ai-${selectedDoc.path}` ? (
                            <>
                              <span className="ko-ws-spin" aria-hidden="true" />
                              Menulis ulang (AI)…
                            </>
                          ) : (
                            '✦ Revisi Otomatis (AI)'
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `revise-${selectedDoc.path}` || busyKey === `revise-ai-${selectedDoc.path}`}
                          onClick={() => handleDocDecision(selectedDoc, 'revise', { note: reviseNote })}
                        >
                          {busyKey === `revise-${selectedDoc.path}` ? 'Menyimpan…' : 'Simpan Catatan Saja'}
                        </button>
                        <button
                          type="button"
                          className="is-ghost"
                          disabled={busyKey === `revise-${selectedDoc.path}` || busyKey === `revise-ai-${selectedDoc.path}`}
                          onClick={() => setReviseTarget(null)}
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  )}
                </header>

                <div className="ko-md">{renderMarkdown(selectedDoc.body)}</div>
              </article>
            ) : (
              <div className="ko-ws-stack">
                <div className="ko-ws-filters" role="group" aria-label="Filter agen">
                  <button type="button" className={agentFilter === 'all' ? 'is-active' : undefined} onClick={() => setAgentFilter('all')}>
                    Semua ({allOutputs.length})
                  </button>
                  {allWorkspaceAgents.map((ag) => {
                    const count = allOutputs.filter((o) => o.agent === ag.key).length;
                    return (
                      <button
                        key={ag.key}
                        type="button"
                        className={agentFilter === ag.key ? 'is-active' : undefined}
                        style={{ ['--agent' as string]: ag.warna }}
                        onClick={() => setAgentFilter(ag.key)}
                      >
                        <i className="ko-ws-fdot" />
                        {ag.nama}
                        {count > 0 && <small>{count}</small>}
                      </button>
                    );
                  })}
                </div>

                {filteredDocs.length === 0 ? (
                  <p className="ko-ws-empty">
                    Belum ada dokumen tersimpan di <code>outputs/{agentFilter === 'all' ? '' : `${agentFilter}/`}</code>.
                  </p>
                ) : (
                  <ul className="ko-ws-cards">
                    {filteredDocs.map((doc) => {
                      const ag = agentMap.get(doc.agent);
                      return (
                        <li key={doc.path}>
                          <button type="button" className="ko-ws-doc-btn" onClick={() => setSelectedDocPath(doc.path)}>
                            <div className="ko-ws-card-top">
                              <span className="ko-ws-agent" style={{ ['--agent' as string]: ag?.warna ?? '#e63963' }}>
                                <i />
                                {ag?.nama ?? doc.agent}
                              </span>
                              <span className="ko-ws-status" data-status={doc.status}>
                                {STATUS_LABEL[doc.status]}
                              </span>
                            </div>
                            <h4>{doc.title}</h4>
                            <p className="ko-ws-summary">{doc.summary}</p>
                            <div className="ko-ws-meta">
                              <code>{doc.filename}</code>
                              {doc.date && <span>{doc.date}</span>}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}

          {/* TAB 4: STUDIO VIDEO (AUDIO-FIRST WHISPER + REMOTION) */}
          {tab === 'video' && (
            <VideoStudioTab
              templates={catalogStatus?.templates ?? []}
              outputs={allOutputs}
              onNotify={showToast}
              handoff={studioHandoff}
              onClearHandoff={() => setStudioHandoff(null)}
            />
          )}

          {/* TAB 5: KELOLA TIM */}
          {tab === 'tim' && (
            <div className="ko-ws-stack">
              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Kapasitas Meja Ruangan</h3>
                  <small>maks. 4 meja / ruang</small>
                </div>
                <div className="ko-ws-rooms">
                  {RUANGAN.map((r) => {
                    const used = roomCounts[r.key] ?? 0;
                    const max = SLOT_MEJA[r.key].length;
                    return (
                      <div key={r.key} className={`ko-ws-room-chip${used >= max ? ' is-full' : ''}`}>
                        <span>{r.label}</span>
                        <b>
                          {used}/{max}
                        </b>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Tambah Agen Baru</h3>
                  <button
                    type="button"
                    className="ko-ws-mini-btn"
                    onClick={() => {
                      setShowAddForm((v) => !v);
                      setEditingKey(null);
                    }}
                  >
                    {showAddForm ? 'Tutup Form' : '+ Tambah Agen'}
                  </button>
                </div>

                {showAddForm && (
                  <form className="ko-ws-form" onSubmit={handleCreateAgent}>
                    <div className="ko-ws-field">
                      <label htmlFor="new-agent-name">Nama Agen</label>
                      <input
                        id="new-agent-name"
                        type="text"
                        maxLength={32}
                        required
                        placeholder="Mis. Nadia / Dimas"
                        value={newNama}
                        onChange={(e) => setNewNama(e.target.value)}
                      />
                    </div>

                    <div className="ko-ws-form-row">
                      <div className="ko-ws-field">
                        <label htmlFor="new-agent-role">Peran</label>
                        <select id="new-agent-role" value={newPeran} onChange={(e) => setNewPeran(e.target.value as PeranAgen)}>
                          <option value="eksekutor">Eksekutor</option>
                          <option value="manager">Manager</option>
                        </select>
                      </div>
                      <div className="ko-ws-field">
                        <label htmlFor="new-agent-room">Ruangan</label>
                        <select id="new-agent-room" value={newRuang} onChange={(e) => setNewRuang(e.target.value as RoomKey)}>
                          {RUANGAN.map((r) => {
                            const used = roomCounts[r.key] ?? 0;
                            const max = SLOT_MEJA[r.key].length;
                            return (
                              <option key={r.key} value={r.key} disabled={used >= max}>
                                {r.label} ({used}/{max})
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    <div className="ko-ws-field">
                      <label htmlFor="new-agent-color">Warna Baju</label>
                      <div className="ko-ws-colors">
                        {COLOR_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`ko-ws-swatch${newWarna.toLowerCase() === hex ? ' is-selected' : ''}`}
                            style={{ background: hex }}
                            aria-label={`Pilih warna ${hex}`}
                            onClick={() => setNewWarna(hex)}
                          />
                        ))}
                        <input
                          id="new-agent-color"
                          type="color"
                          className="ko-ws-color-input"
                          value={newWarna}
                          onChange={(e) => setNewWarna(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="ko-ws-field">
                      <label htmlFor="new-agent-task">Tugas / Jobdesc</label>
                      <textarea
                        id="new-agent-task"
                        rows={2}
                        maxLength={220}
                        required
                        placeholder="Mis. QA Manager · cek responsif HP, audio & alur 2-state"
                        value={newTugas}
                        onChange={(e) => setNewTugas(e.target.value)}
                      />
                    </div>

                    <div className="ko-ws-actions">
                      <button type="submit" className="is-primary" disabled={busyKey === 'create-agent'}>
                        {busyKey === 'create-agent' ? 'Menyimpan…' : 'Simpan Agen Baru'}
                      </button>
                      <button type="button" className="is-ghost" onClick={() => setShowAddForm(false)}>
                        Batal
                      </button>
                    </div>
                  </form>
                )}
              </section>

              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Daftar Agen Aktif ({AGEN.length})</h3>
                  <small>src/data/agents.json</small>
                </div>
                <ul className="ko-ws-cards">
                  {AGEN.map((a) => {
                    const isEditing = editingKey === a.key;
                    const isDeleting = confirmDeleteKey === a.key;
                    return (
                      <li key={a.key} className="ko-ws-card">
                        {isEditing ? (
                          <form className="ko-ws-form is-inline" onSubmit={(e) => handleUpdateAgent(e, a.key)}>
                            <div className="ko-ws-card-top">
                              <span className="ko-ws-agent" style={{ ['--agent' as string]: editWarna }}>
                                <i />
                                Edit {a.nama}
                              </span>
                              <code>{a.key}</code>
                            </div>
                            <div className="ko-ws-field">
                              <label htmlFor={`edit-name-${a.key}`}>Nama</label>
                              <input
                                id={`edit-name-${a.key}`}
                                type="text"
                                maxLength={32}
                                required
                                value={editNama}
                                onChange={(e) => setEditNama(e.target.value)}
                              />
                            </div>
                            <div className="ko-ws-form-row">
                              <div className="ko-ws-field">
                                <label htmlFor={`edit-role-${a.key}`}>Peran</label>
                                <select id={`edit-role-${a.key}`} value={editPeran} onChange={(e) => setEditPeran(e.target.value as PeranAgen)}>
                                  <option value="eksekutor">Eksekutor</option>
                                  <option value="manager">Manager</option>
                                </select>
                              </div>
                              <div className="ko-ws-field">
                                <label htmlFor={`edit-room-${a.key}`}>Ruangan</label>
                                <select id={`edit-room-${a.key}`} value={editRuang} onChange={(e) => setEditRuang(e.target.value as RoomKey)}>
                                  {RUANGAN.map((r) => {
                                    const used = roomCounts[r.key] ?? 0;
                                    const max = SLOT_MEJA[r.key].length;
                                    const full = r.key !== a.ruang && used >= max;
                                    return (
                                      <option key={r.key} value={r.key} disabled={full}>
                                        {r.label} ({used}/{max})
                                      </option>
                                    );
                                  })}
                                </select>
                              </div>
                            </div>
                            <div className="ko-ws-field">
                              <label htmlFor={`edit-color-${a.key}`}>Warna Baju</label>
                              <div className="ko-ws-colors">
                                {COLOR_SWATCHES.map((hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    className={`ko-ws-swatch${editWarna.toLowerCase() === hex ? ' is-selected' : ''}`}
                                    style={{ background: hex }}
                                    aria-label={`Pilih warna ${hex}`}
                                    onClick={() => setEditWarna(hex)}
                                  />
                                ))}
                                <input
                                  id={`edit-color-${a.key}`}
                                  type="color"
                                  className="ko-ws-color-input"
                                  value={editWarna}
                                  onChange={(e) => setEditWarna(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="ko-ws-field">
                              <label htmlFor={`edit-task-${a.key}`}>Tugas / Jobdesc</label>
                              <textarea
                                id={`edit-task-${a.key}`}
                                rows={2}
                                maxLength={220}
                                required
                                value={editTugas}
                                onChange={(e) => setEditTugas(e.target.value)}
                              />
                            </div>
                            <div className="ko-ws-actions">
                              <button type="submit" className="is-primary" disabled={busyKey === `update-${a.key}`}>
                                {busyKey === `update-${a.key}` ? 'Menyimpan…' : 'Simpan'}
                              </button>
                              <button type="button" className="is-ghost" onClick={() => setEditingKey(null)}>
                                Batal
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="ko-ws-card-top">
                              <span className="ko-ws-agent" style={{ ['--agent' as string]: a.warna }}>
                                <i />
                                {a.nama}
                              </span>
                              <div className="ko-ws-badges">
                                <span className="ko-ws-status" data-status={a.peran === 'manager' ? 'approved' : 'done'}>
                                  {a.peran === 'manager' ? 'Manager' : 'Eksekutor'}
                                </span>
                                {a.bawaan && <span className="ko-ws-status">Inti</span>}
                              </div>
                            </div>
                            <p className="ko-ws-role">{a.tugas}</p>
                            <div className="ko-ws-meta">
                              <span>{roomMap.get(a.ruang) ?? a.ruang}</span>
                              <code>
                                meja ({a.x}, {a.z})
                              </code>
                            </div>
                            <div className="ko-ws-actions">
                              <button type="button" onClick={() => startEditAgent(a)}>
                                Edit Agen
                              </button>
                              {!a.bawaan &&
                                (isDeleting ? (
                                  <>
                                    <button
                                      type="button"
                                      className="is-danger"
                                      disabled={busyKey === `delete-${a.key}`}
                                      onClick={() => handleDeleteAgent(a)}
                                    >
                                      {busyKey === `delete-${a.key}` ? 'Menghapus…' : 'Konfirmasi Hapus'}
                                    </button>
                                    <button type="button" className="is-ghost" onClick={() => setConfirmDeleteKey(null)}>
                                      Batal
                                    </button>
                                  </>
                                ) : (
                                  <button type="button" className="is-danger-ghost" onClick={() => setConfirmDeleteKey(a.key)}>
                                    Hapus
                                  </button>
                                ))}
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Tim Sudut Video Studio ({STUDIO_AGENTS.length})</h3>
                  <small>Area 3D Video Studio · Tetap</small>
                </div>
                <ul className="ko-ws-cards">
                  {STUDIO_AGENTS.map((sa) => (
                    <li key={sa.key} className="ko-ws-card">
                      <div className="ko-ws-card-top">
                        <span className="ko-ws-agent" style={{ ['--agent' as string]: sa.warna }}>
                          <i />
                          {sa.nama}
                        </span>
                        <div className="ko-ws-badges">
                          <span className="ko-ws-status" data-status="done">
                            Eksekutor
                          </span>
                          <span className="ko-ws-status">Video Studio</span>
                        </div>
                      </div>
                      <p className="ko-ws-role">{sa.tugas}</p>
                      <div className="ko-ws-meta">
                        <span>Sudut Video Studio ({roomMap.get(sa.ruang) ?? sa.ruang})</span>
                        <code>
                          meja ({sa.x}, {sa.z})
                        </code>
                      </div>
                      <div className="ko-ws-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setAgentFilter(sa.key);
                            setSelectedDocPath(null);
                            setTab('hasil');
                          }}
                        >
                          Lihat Hasil
                        </button>
                        <button type="button" className="is-primary" onClick={() => setTab('video')}>
                          🎬 Buka Studio Video
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {/* TAB 5: REPORT HARIAN */}
          {tab === 'report' && (
            <div className="ko-ws-stack">
              {boardMetrics.length > 0 && (
                <section className="ko-ws-section">
                  <div className="ko-ws-sec-head">
                    <h3>Metrik Utama Hari Ini</h3>
                    <small>4 indikator aktif</small>
                  </div>
                  <dl className="ko-ws-metrics">
                    {boardMetrics.slice(0, 4).map((m, i) => (
                      <div key={i}>
                        <dd>{m.nilai}</dd>
                        <dt>{m.label}</dt>
                        <span>{m.name}</span>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {urgentItems.length > 0 && (
                <section className="ko-ws-section">
                  <div className="ko-ws-sec-head">
                    <h3>Butir Mendesak</h3>
                    <small>{urgentItems.length} item</small>
                  </div>
                  <ul className="ko-ws-urgent-list">
                    {urgentItems.map((it, i) => (
                      <li key={i}>
                        <strong style={{ color: it.color }}>{it.name}</strong>
                        <span>{it.text}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="ko-ws-section">
                <div className="ko-ws-sec-head">
                  <h3>Status {desks.length} Agen TRUELOVE</h3>
                  <small>sinkron src/laporan.json</small>
                </div>
                <ul className="ko-ws-cards">
                  {desks.map((d) => (
                    <li key={d.agen.key} className={`ko-ws-card${d.urgent.length ? ' is-urgent' : ''}`}>
                      <div className="ko-ws-card-top">
                        <span className="ko-ws-agent" style={{ ['--agent' as string]: d.agen.warna }}>
                          <i />
                          {d.agen.nama}
                        </span>
                        <span className="ko-ws-act-badge" data-act={d.doing.activity}>
                          {d.doing.label}
                        </span>
                      </div>
                      <p className="ko-ws-role">{d.agen.tugas}</p>
                      {d.bubble && <p className="ko-ws-report-sum">{d.bubble}</p>}
                      {d.urgent.length > 0 && (
                        <ul className="ko-ws-mini-list is-urgent">
                          {d.urgent.map((u, i) => (
                            <li key={i}>⚠ {u}</li>
                          ))}
                        </ul>
                      )}
                      {d.waiting.length > 0 && (
                        <ul className="ko-ws-mini-list">
                          {d.waiting.map((w, i) => (
                            <li key={i}>⏳ {w}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>

        {toast && (
          <div className={`ko-ws-toast${toast.kind === 'err' ? ' is-err' : ''}`} role="status" aria-live="polite">
            {toast.msg}
          </div>
        )}
      </aside>
    </div>
  );
});

export default WorkspaceDrawer;
