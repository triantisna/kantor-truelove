/** Loader dokumen output agen (`outputs/<agent>/*.md`) tanpa backend via Vite import.meta.glob. */

export type OutputStatus = 'waiting_approval' | 'approved' | 'done';
export type ContentTrack = 'kamera-hp' | 'remotion';

export interface AgentOutput {
  /** Path relatif dari root repo, mis. `outputs/ray/2026-11-30_brief-proposal-06-premium.md`. */
  path: string;
  /** Nama file saja, mis. `2026-11-30_brief-proposal-06-premium.md`. */
  filename: string;
  title: string;
  agent: string;
  date: string;
  status: OutputStatus;
  summary: string;
  /** Jalur konten untuk agen konten/video (`kamera-hp` vs `remotion`). */
  contentTrack?: ContentTrack;
  /** Konten Markdown setelah frontmatter. */
  body: string;
  /** Teks mentah lengkap (termasuk frontmatter). */
  raw: string;
}

const VALID_STATUS = new Set<OutputStatus>(['waiting_approval', 'approved', 'done']);

function stripQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
    }
  }
  // Hapus komentar YAML inline di luar tanda kutip (mis. `waiting_approval # komentar`)
  return trimmed.replace(/\s+#.*$/, '').trim();
}

function parseFrontmatter(content: string): { meta: Record<string, string>; body: string } {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) {
    return { meta: {}, body: normalized.trim() };
  }

  const meta: Record<string, string> = {};
  for (const line of match[1]!.split('\n')) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) continue;
    const idx = clean.indexOf(':');
    if (idx === -1) continue;
    const key = clean.slice(0, idx).trim().toLowerCase();
    const value = stripQuotes(clean.slice(idx + 1));
    if (key) meta[key] = value;
  }

  const body = normalized.slice(match[0].length).trim();
  return { meta, body };
}

function normalizePath(globPath: string): string {
  const idx = globPath.indexOf('outputs/');
  return idx >= 0 ? globPath.slice(idx) : globPath.replace(/^\.\.\/\.\.\//, '');
}

function fallbackTitle(filename: string): string {
  return filename
    .replace(/\.md$/i, '')
    .replace(/^\d{4}-\d{2}-\d{2}[_-]?/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function fallbackSummary(body: string): string {
  for (const line of body.split('\n')) {
    const clean = line.replace(/^[#>*\-\d.\s`]+/, '').trim();
    if (clean) return clean.length <= 120 ? clean : `${clean.slice(0, 119).trimEnd()}…`;
  }
  return 'Dokumen hasil kerja agen TRUELOVE.';
}

export function parseOutputMarkdown(globPath: string, raw: string): AgentOutput {
  const path = normalizePath(globPath);
  const parts = path.split('/');
  const filename = parts[parts.length - 1] ?? path;
  const folderAgent = parts.length >= 3 ? parts[1]! : 'trian';
  const fileDateMatch = filename.match(/^(\d{4}-\d{2}-\d{2})/);

  const { meta, body } = parseFrontmatter(raw);
  const statusCandidate = (meta.status ?? 'done') as OutputStatus;
  const status: OutputStatus = VALID_STATUS.has(statusCandidate) ? statusCandidate : 'done';
  const rawTrack = (meta.content_track ?? meta.contenttrack ?? '').trim().toLowerCase();
  const contentTrack: ContentTrack | undefined =
    rawTrack === 'kamera-hp' || rawTrack === 'remotion' ? rawTrack : undefined;

  return {
    path,
    filename,
    title: meta.title || fallbackTitle(filename) || filename,
    agent: (meta.agent || folderAgent).toLowerCase(),
    date: meta.date || fileDateMatch?.[1] || '',
    status,
    summary: meta.summary || fallbackSummary(body),
    ...(contentTrack ? { contentTrack } : {}),
    body,
    raw,
  };
}

const rawModules = import.meta.glob('../../outputs/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const STATUS_PRIORITY: Record<OutputStatus, number> = {
  waiting_approval: 0,
  approved: 1,
  done: 2,
};

export const AGENT_OUTPUTS: AgentOutput[] = Object.entries(rawModules)
  .map(([globPath, raw]) => parseOutputMarkdown(globPath, raw))
  .sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    const statusCmp = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (statusCmp !== 0) return statusCmp;
    return b.path.localeCompare(a.path);
  });
