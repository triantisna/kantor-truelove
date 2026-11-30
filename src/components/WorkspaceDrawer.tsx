import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AGEN, RUANGAN, SLOT_MEJA, type Agen, type PeranAgen, type RoomKey } from '../config';
import { AGENT_OUTPUTS, type AgentOutput, type OutputStatus } from '../lib/outputs';
import type { DeskState } from '../office';

type TabKey = 'tugas' | 'keputusan' | 'hasil' | 'tim' | 'report';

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

interface WorkspaceDrawerProps {
  open: boolean;
  onClose: () => void;
  desks: readonly DeskState[];
  boardItems: readonly BoardItem[];
  boardMetrics: readonly BoardMetric[];
}

interface ExecuteApiResponse {
  ok: boolean;
  filePath: string;
  model: string;
  output: {
    path: string;
    filename: string;
    title: string;
    agent: string;
    date: string;
    status: OutputStatus;
    summary: string;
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
    | { mode: 'auto_document'; ok: true; targetAgent: string; filePath: string; title: string }
    | { mode: 'auto_document'; ok: false; targetAgent: string; error: string };
}

const STATUS_LABEL: Record<OutputStatus, string> = {
  waiting_approval: 'Menunggu Approval',
  approved: 'Disetujui',
  done: 'Selesai',
};

const AUTO_HANDOFF_NEXT: Record<string, { targetKey: string; suffix: string }> = {
  trian: { targetKey: 'ray', suffix: 'Desain' },
  rivan: { targetKey: 'salsa', suffix: 'Storyboard' },
  salsa: { targetKey: 'ricko', suffix: 'Jadwal' },
};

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

function buildWibiAntigravityPrompt(doc: Pick<AgentOutput, 'title' | 'path'>, rayName: string, wibiName: string): string {
  return `Handoff Coding ${wibiName} (key: wibi) dari brief ${rayName} (key: ray) yang sudah disetujui: "${doc.title}" (${doc.path}). Baca brief tersebut secara lengkap, lalu implementasikan komponen template produksi di repo ../truelove-platform/ menggunakan Next.js 15, React 19, TypeScript strict, Custom CSS (scoped <style>, TANPA Tailwind CSS), Framer Motion 12, schema.json camelCase (hanya 5 tipe valid: text, textarea, date, media, music), <FloatingMusicPlayer />, dan saveWebsiteResponse (2-state anti-lockout). Daftarkan di config/templates.ts & lib/website-renderer.tsx, pastikan npm run db:seed & npx tsc --noEmit lulus, lalu catat ringkasannya di outputs/wibi/ dan sinkronkan src/laporan.json.`;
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

export default function WorkspaceDrawer({ open, onClose, desks, boardItems, boardMetrics }: WorkspaceDrawerProps) {
  const [tab, setTab] = useState<TabKey>('keputusan');
  const [agentFilter, setAgentFilter] = useState<string>('all');
  const [selectedDocPath, setSelectedDocPath] = useState<string | null>(null);
  const [liveOutputs, setLiveOutputs] = useState<AgentOutput[]>([]);
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [reviseTarget, setReviseTarget] = useState<string | null>(null);
  const [reviseNote, setReviseNote] = useState('');
  const [wibiHandoffBanner, setWibiHandoffBanner] = useState<{ title: string; path: string; prompt: string } | null>(null);

  // State tab Beri Tugas (AI Eksekutor Gemini)
  const [taskAgent, setTaskAgent] = useState<string>('rivan');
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

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  // Lookup langsung ke AGEN (src/data/agents.json) agar perubahan nama/warna/tugas di Kelola Tim selalu sinkron
  const agentMap = new Map<string, Agen>(AGEN.map((a) => [a.key, a]));
  const getAgentName = (key: string, fallback?: string) => agentMap.get(key)?.nama ?? fallback ?? key;
  const getAgentColor = (key: string, fallback = '#e63963') => agentMap.get(key)?.warna ?? fallback;
  const executableAgents = AGEN.filter((a) => a.key !== 'wibi');
  const roomMap = new Map<RoomKey, string>(RUANGAN.map((r) => [r.key, r.label]));
  const roomCounts: Record<RoomKey, number> = { bizdev: 0, keuangan: 0, studio: 0 };
  for (const a of AGEN) roomCounts[a.ruang] = (roomCounts[a.ruang] ?? 0) + 1;

  const trianName = getAgentName('trian', 'Trian');
  const rayName = getAgentName('ray', 'Ray');
  const wibiName = getAgentName('wibi', 'Wibi');
  const rivanName = getAgentName('rivan', 'Rivan');
  const salsaName = getAgentName('salsa', 'Salsa');
  const rickoName = getAgentName('ricko', 'Ricko');

  // Gabungkan hasil HMR AGENT_OUTPUTS dengan cache liveOutputs agar dokumen baru langsung terbuka instan
  const allOutputs = useMemo(() => {
    const byPath = new Map<string, AgentOutput>();
    for (const o of liveOutputs) byPath.set(o.path, o);
    for (const o of AGENT_OUTPUTS) byPath.set(o.path, o);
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
      });
      const createdDoc: AgentOutput = {
        ...res.output,
        raw: res.output.body,
      };
      setLiveOutputs((prev) => [createdDoc, ...prev.filter((x) => x.path !== createdDoc.path)]);
      setTaskInput('');
      setSelectedDocPath(createdDoc.path);
      setTab('hasil');
      showToast(`✓ ${agentMap.get(taskAgent)?.nama ?? taskAgent} selesai! Dokumen baru dibuka.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menjalankan agen.';
      setTaskError(message);
      showToast(message, 'err');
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
    try {
      const res = await postLocalApi<DecisionApiResponse>('/api/local/decision', {
        filePath: doc.path,
        action,
        note: opts?.note?.trim(),
        autoHandoff,
      });
      setReviseTarget(null);
      setReviseNote('');

      // Sinkronkan status di cache liveOutputs jika ada
      if (action === 'approve') {
        setLiveOutputs((prev) => prev.map((x) => (x.path === doc.path ? { ...x, status: 'approved' } : x)));
      }

      if (res.handoff?.mode === 'antigravity_coding') {
        setWibiHandoffBanner({ title: doc.title, path: doc.path, prompt: res.handoff.prompt });
        showToast(`✓ Brief ${rayName} disetujui! Salin prompt Handoff ${wibiName} ke Antigravity.`);
      } else if (res.handoff?.mode === 'auto_document') {
        const nextName = getAgentName(res.handoff.targetAgent);
        if (res.handoff.ok) {
          showToast(`✓ Disetujui & ${nextName} membuat: "${res.handoff.title}"`);
          setSelectedDocPath(res.handoff.filePath);
          setTab('hasil');
        } else {
          showToast(`Dokumen disetujui, tapi handoff ke ${nextName} gagal: ${res.handoff.error}`, 'err');
        }
      } else {
        showToast(action === 'approve' ? `✓ "${doc.title}" disetujui!` : '✓ Catatan revisi disimpan ke dokumen & laporan.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan keputusan.', 'err');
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
          <div>
            <h2>HQ Workspace</h2>
            <p>TRUELOVE · {AGEN.length} Agen · Hybrid AI Executor</p>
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
            aria-selected={tab === 'tim'}
            className={tab === 'tim' ? 'is-active' : undefined}
            onClick={() => setTab('tim')}
          >
            Tim
            <span className="ko-ws-pill">{AGEN.length}</span>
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
                    <strong>Rantai Dokumen Otomatis:</strong> Approve dokumen <b>{trianName} → {rayName}</b>, <b>{rivanName} → {salsaName}</b>, dan <b>{salsaName} → {rickoName}</b> dapat langsung menugaskan agen berikutnya di tab <b>Keputusan</b>.
                  </p>
                  <p>
                    <strong>Batas Aman Coding ({wibiName}):</strong> Penulisan kode produksi di <code>../truelove-platform</code> tidak dijalankan via API Key — gunakan tombol <b>Copy Handoff {wibiName} (Antigravity)</b> pada brief {rayName} yang disetujui.
                  </p>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: KEPUTUSAN SAYA (APPROVE, APPROVE & LANJUT, HANDOFF WIBI, REVISI) */}
          {tab === 'keputusan' && (
            <div className="ko-ws-stack">
              {wibiHandoffBanner && (
                <section className="ko-ws-handoff-card">
                  <div className="ko-ws-card-top">
                    <span className="ko-ws-status" data-status="approved">
                      ✓ Brief {rayName} Disetujui · Siap Coding Antigravity
                    </span>
                    <button type="button" className="ko-ws-x-mini" onClick={() => setWibiHandoffBanner(null)} aria-label="Tutup banner handoff">
                      ✕
                    </button>
                  </div>
                  <h4>{wibiHandoffBanner.title}</h4>
                  <p className="ko-ws-summary">
                    Coding produksi di <code>../truelove-platform</code> tetap dijalankan oleh Antigravity. Salin prompt handoff {wibiName} di bawah lalu paste ke Antigravity:
                  </p>
                  <div className="ko-ws-actions">
                    <button
                      type="button"
                      className="is-antigravity"
                      onClick={() => triggerCopy('banner-wibi', wibiHandoffBanner.prompt, `Prompt Handoff ${wibiName} (Antigravity)`)}
                    >
                      {copiedId === 'banner-wibi' ? '✓ Tersalin!' : `Copy Prompt Handoff ke Antigravity (${wibiName})`}
                    </button>
                  </div>
                </section>
              )}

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
                      const autoNext = AUTO_HANDOFF_NEXT[doc.agent];
                      const isRay = doc.agent === 'ray';
                      const isBusy =
                        busyKey === `approve-${doc.path}` ||
                        busyKey === `approve-auto-${doc.path}` ||
                        busyKey === `revise-${doc.path}`;
                      const wibiCopyId = `wibi-copy-${doc.path}`;
                      return (
                        <li key={doc.path} className="ko-ws-card">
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
                                    buildWibiAntigravityPrompt(doc, rayName, wibiName),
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
                                placeholder="Tulis catatan revisi singkat untuk agen…"
                                value={reviseNote}
                                onChange={(e) => setReviseNote(e.target.value)}
                              />
                              <div className="ko-ws-actions">
                                <button
                                  type="button"
                                  className="is-primary"
                                  disabled={isBusy}
                                  onClick={() => handleDocDecision(doc, 'revise', { note: reviseNote })}
                                >
                                  {busyKey === `revise-${doc.path}` ? 'Mengirim…' : 'Kirim Revisi'}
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
                    <span className="ko-ws-status" data-status={selectedDoc.status}>
                      {STATUS_LABEL[selectedDoc.status]}
                    </span>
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
                            busyKey === `revise-${selectedDoc.path}`
                          }
                          onClick={() => handleDocDecision(selectedDoc, 'approve')}
                        >
                          {busyKey === `approve-${selectedDoc.path}` ? 'Menyimpan…' : '✓ Approve'}
                        </button>
                        {AUTO_HANDOFF_NEXT[selectedDoc.agent] && (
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
                              ? `Menjalankan ${getAgentName(AUTO_HANDOFF_NEXT[selectedDoc.agent]!.targetKey)}…`
                              : `⚡ Approve & Lanjut → ${getAgentName(AUTO_HANDOFF_NEXT[selectedDoc.agent]!.targetKey)} (${AUTO_HANDOFF_NEXT[selectedDoc.agent]!.suffix})`}
                          </button>
                        )}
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
                    {selectedDoc.agent === 'ray' && (
                      <button
                        type="button"
                        className="is-antigravity"
                        onClick={() =>
                          triggerCopy(
                            `rd-wibi-${selectedDoc.path}`,
                            buildWibiAntigravityPrompt(selectedDoc, rayName, wibiName),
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
                        placeholder="Tulis catatan revisi singkat untuk dokumen ini…"
                        value={reviseNote}
                        onChange={(e) => setReviseNote(e.target.value)}
                      />
                      <div className="ko-ws-actions">
                        <button
                          type="button"
                          className="is-primary"
                          disabled={busyKey === `revise-${selectedDoc.path}`}
                          onClick={() => handleDocDecision(selectedDoc, 'revise', { note: reviseNote })}
                        >
                          {busyKey === `revise-${selectedDoc.path}` ? 'Mengirim…' : 'Kirim Revisi'}
                        </button>
                        <button type="button" className="is-ghost" onClick={() => setReviseTarget(null)}>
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
                  {AGEN.map((ag) => {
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

          {/* TAB 4: KELOLA TIM */}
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
}
