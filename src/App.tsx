import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import WorkspaceDrawer, { type CatalogStatus, type WorkspaceOpenIntent } from './components/WorkspaceDrawer';
import { GAYA, KANTOR, TAMPIL_PEMILIH_GAYA } from './config';
import { DAFTAR_GAYA, KUNCI_SIMPAN, cariGaya, gayaAwal, type GayaId } from './gaya/daftar';
import { AGENT_OUTPUTS } from './lib/outputs';
import { IDLE_LABEL, idleAt, isNight, isoDay, lapseAt, missionBoard, officeDesks, params as readParams, type DeskState, type IdleSpot } from './office';

const OfficeScene = lazy(() => import('./OfficeScene'));

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const KUNCI_LEMBUR = 'truelove_mode_lembur';
const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function App() {
  const p = useMemo(() => readParams(new URLSearchParams(location.search)), []);
  const [now, setNow] = useState(() => new Date());
  const [t, setT] = useState(0);
  const [open, setOpen] = useState<DeskState | null>(null);
  const drive = useRef<((t: number) => void) | null>(null);
  const anchors = useRef(new Map<string, HTMLElement>());
  const boardAnchor = useRef<HTMLElement | null>(null);
  const videoStudioAnchor = useRef<HTMLElement | null>(null);
  const [wsIntent, setWsIntent] = useState<WorkspaceOpenIntent | null>(null);
  const [gaya, setGaya] = useState<GayaId>(() => {
    let simpanan: string | null = null;
    try {
      simpanan = localStorage.getItem(KUNCI_SIMPAN);
    } catch {
      /* penyimpanan diblokir: pakai config */
    }
    return gayaAwal(new URLSearchParams(location.search).get('gaya'), simpanan, GAYA);
  });
  const [pilihBuka, setPilihBuka] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [catalogStatus, setCatalogStatus] = useState<CatalogStatus | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [modeLembur, setModeLembur] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(KUNCI_LEMBUR);
      return saved === '1' || saved === 'true';
    } catch {
      return false;
    }
  });
  const toggleModeLembur = useCallback(() => {
    setModeLembur((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(KUNCI_LEMBUR, next ? '1' : '0');
      } catch {
        /* abaikan jika penyimpanan diblokir */
      }
      return next;
    });
  }, []);
  const gantiGaya = (id: GayaId) => {
    setGaya(id);
    setPilihBuka(false);
    try {
      localStorage.setItem(KUNCI_SIMPAN, id);
    } catch {
      /* abaikan */
    }
    const q = new URLSearchParams(location.search);
    q.set('gaya', id);
    history.replaceState(null, '', `${location.pathname}?${q}`);
  };
  const g = cariGaya(gaya);

  // Scene time (agents walking, bubbles) and, with ?timelapse=1, the office clock. ?rekam=1: window.__koFrame(t).
  useEffect(() => {
    if (p.rec) {
      const w = window as unknown as { __koFrame?: (t: number) => boolean };
      w.__koFrame = (x: number) => {
        flushSync(() => setT(x));
        drive.current?.(x);
        return !!drive.current;
      };
      return () => void delete w.__koFrame;
    }
    const start = performance.now();
    const id = window.setInterval(() => {
      setT((performance.now() - start) / 1000);
      setNow(new Date());
    }, 100);
    return () => window.clearInterval(id);
  }, [p.rec]);

  const lapse = p.lapse ? lapseAt(t) : null;
  const time = lapse?.time ?? p.time ?? hm(now);
  const day = isoDay(now);
  const showWorkspace = !p.rec && !p.lapse;
  const fetchCatalogStatus = useCallback(async (manual = false) => {
    if (manual) setCatalogLoading(true);
    try {
      const res = await fetch('/api/local/catalog-status');
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) return;
      const data = (await res.json()) as CatalogStatus;
      setCatalogStatus(data);
    } catch {
      /* pertahankan status terakhir agar UI tidak berkedip */
    } finally {
      if (manual) setCatalogLoading(false);
    }
  }, []);

  // Ambil status & sinkronisasi katalog sekali saat mount (dinonaktifkan saat ?rekam=1 atau ?timelapse=1)
  useEffect(() => {
    if (!showWorkspace) return;
    void fetchCatalogStatus(false);
  }, [showWorkspace, fetchCatalogStatus]);

  const effectiveAlwaysWork = p.rec || p.lapse ? p.alwaysWork : p.alwaysWork || modeLembur;
  const lemburAktif = showWorkspace && modeLembur;
  const desks = useMemo(() => {
    const base = officeDesks(day, time, effectiveAlwaysWork);
    if (!lemburAktif) return base;
    return base.map((d) =>
      d.doing.activity === 'pulang'
        ? { ...d, doing: { activity: 'kerja' as const, label: 'lembur 24/7 · siaga tugas…' } }
        : d,
    );
  }, [day, time, effectiveAlwaysWork, lemburAktif]);
  const board = useMemo(() => missionBoard(desks), [desks]);
  const liveMetrics = useMemo(() => {
    if (!showWorkspace || !catalogStatus?.connected || !catalogStatus.templateCount) {
      return board.metrics;
    }
    return board.metrics.map((m) => {
      if (/occasion/i.test(m.label)) {
        return {
          ...m,
          label: catalogStatus.occasionCount ? `${catalogStatus.occasionCount} Occasion` : m.label,
          nilai: `${catalogStatus.templateCount} tema`,
        };
      }
      if (/premium/i.test(m.label) && catalogStatus.premiumCount) {
        return { ...m, nilai: `${catalogStatus.premiumCount} desain` };
      }
      if (/interaktif/i.test(m.label) && typeof catalogStatus.interactiveCount === 'number' && catalogStatus.interactiveCount > 0) {
        return { ...m, nilai: `${catalogStatus.interactiveCount} tema` };
      }
      return m;
    });
  }, [showWorkspace, catalogStatus, board.metrics]);
  const closeWorkspace = useCallback(() => setWsOpen(false), []);
  const desksRef = useRef<DeskState[]>(desks);
  desksRef.current = desks;
  const handleSelectDeskKey = useCallback((key: string) => {
    const found = desksRef.current.find((d) => d.desk.key === key);
    if (found) setOpen(found);
  }, []);
  const openWorkspaceForAgent = useCallback((agentKey: string, targetTab: 'hasil' | 'video' = 'hasil') => {
    setOpen(null);
    setWsIntent({ token: Date.now(), tab: targetTab, agentKey });
    setWsOpen(true);
  }, []);
  const night = isNight(time);
  const withBubble = desks.filter((d) => d.bubble);
  const spotKey = withBubble.length ? withBubble[Math.floor(t / 2.5) % withBubble.length]!.desk.key : null;
  const working = desks.filter((d) => ['kerja', 'laporan', 'belajar'].includes(d.doing.activity)).length;
  const idle = desks.filter((d) => d.doing.activity === 'siaga').length;
  const latar = g.latar && (night ? g.latar.malam : g.latar.siang);
  const waitingOutputsCount = useMemo(() => AGENT_OUTPUTS.filter((o) => o.status === 'waiting_approval').length, []);
  const pendingDecisions = waitingOutputsCount + board.items.length;
  const sceneKey = desks.map((d) => `${d.desk.key}:${d.desk.room}:${d.desk.color}:${d.desk.x}:${d.desk.z}`).join('|');

  return (
    <div className="ko" data-night={night || !!g.malam || undefined} data-gaya={gaya} style={latar ? { background: latar } : undefined}>
      <div className="ko-stage">
        <Suspense fallback={<div className="ko-loading">Menyiapkan kantor…</div>}>
          <OfficeScene
            key={sceneKey}
            desks={desks}
            night={night}
            boardCount={Math.min(board.items.length, 8)}
            anchors={anchors}
            boardAnchor={boardAnchor}
            videoStudioAnchor={videoStudioAnchor}
            onSelectDesk={handleSelectDeskKey}
            cinematic
            manual={p.rec}
            drive={drive}
            gaya={gaya}
          />
        </Suspense>
        {g.tiltShift && <div className="ko-tilt" aria-hidden="true" />}
        <div className="ko-layer">
          {desks.map((d) => (
            <Tag
              key={d.desk.key}
              d={d}
              spot={spotKey === d.desk.key}
              idle={d.doing.activity === 'siaga' ? idleAt(d.desk.key, t).spot : null}
              refFn={(el) => (el ? anchors.current.set(d.desk.key, el) : anchors.current.delete(d.desk.key))}
              onOpen={() => setOpen(d)}
            />
          ))}
          <span className="ko-board-pin" ref={(el) => void (boardAnchor.current = el)}>
            Mission Board
          </span>
          <span className="ko-board-pin ko-studio-pin" ref={(el) => void (videoStudioAnchor.current = el)}>
            Video Studio
          </span>
        </div>
      </div>

      <header className="ko-hud">
        <div className="ko-brand">
          <span className="ko-live" />
          <div>
            <b>{KANTOR.nama}</b>
            <small>
              {KANTOR.subjudul} · {working} bekerja · {idle} santai · {board.items.length} misi
            </small>
          </div>
        </div>
        <div className="ko-hud-right">
          <div className="ko-clock">
            <b>{time.replace(':', '.')}</b>
            <small>
              {HARI[now.getDay()]}, {now.getDate()} {BULAN[now.getMonth()]} {now.getFullYear()}
            </small>
          </div>
          {showWorkspace && (
            <div className="ko-hud-tools">
              <button
                type="button"
                className={`ko-lembur-btn${modeLembur ? ' is-on' : ''}`}
                aria-pressed={modeLembur}
                onClick={toggleModeLembur}
                title={
                  modeLembur
                    ? 'Mode Lembur 24/7 aktif — klik untuk kembali ke jam kantor normal'
                    : 'Aktifkan agar agen tetap muncul & bekerja di luar jam kantor'
                }
              >
                <span className="ko-lembur-dot" aria-hidden="true" />
                <span>Lembur 24/7</span>
              </button>
              <button
                type="button"
                className="ko-ws-btn"
                onClick={() => setWsOpen(true)}
                aria-label={`Buka HQ Workspace (${pendingDecisions} keputusan menunggu)`}
              >
                <span>HQ Workspace</span>
                {pendingDecisions > 0 && <b className="ko-ws-badge">{pendingDecisions}</b>}
              </button>
            </div>
          )}
        </div>
      </header>

      {lapse && (!p.rec || lapse.inAct < 3) && (
        <p key={lapse.act} className="ko-act" style={p.rec ? { animation: 'none', opacity: Math.max(0, Math.min(1, lapse.inAct * 3, (3 - lapse.inAct) * 2)) } : undefined}>
          {lapse.title}
        </p>
      )}

      <aside className="ko-mini">
        <h2>Mission Board</h2>
        <ul>
          {board.items.slice(0, 3).map((it, i) => (
            <li key={i}>
              <b style={{ color: it.color }}>{it.name}</b> {it.text}
            </li>
          ))}
        </ul>
        {liveMetrics.length > 0 && (
          <dl>
            {liveMetrics.slice(0, 4).map((m, i) => (
              <div key={i}>
                <dd>{m.nilai}</dd>
                <dt>{m.label}</dt>
              </div>
            ))}
          </dl>
        )}
      </aside>

      {TAMPIL_PEMILIH_GAYA && !p.rec && (
        <nav className="ko-gaya" aria-label="Gaya 3D">
          {pilihBuka && (
            <ul>
              {DAFTAR_GAYA.map((x) => (
                <li key={x.id}>
                  <button type="button" aria-pressed={x.id === gaya} title={x.ket} onClick={() => gantiGaya(x.id as GayaId)}>
                    {x.nama}
                    {x.jenis === 'paduan' && <small>dunia</small>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="ko-gaya-btn" aria-expanded={pilihBuka} onClick={() => setPilihBuka((b) => !b)}>
            Gaya: {g.nama}
          </button>
        </nav>
      )}

      {open && (
        <div className="ko-sheet" role="dialog" aria-label={open.agen.nama} onClick={() => setOpen(null)}>
          <div className="ko-sheet-in" onClick={(e) => e.stopPropagation()}>
            <h3>
              {open.agen.nama} <small>{open.agen.tugas}</small>
            </h3>
            <p>
              Sekarang: <b>{open.doing.label}</b>
            </p>
            {open.bubble && <p className="ko-sheet-sum">{open.bubble}</p>}
            {open.urgent.length > 0 && <p className="ko-sheet-urgent">⚠ {open.urgent.join(' · ')}</p>}
            {open.waiting.length > 0 && (
              <ul>
                {open.waiting.map((w, i) => (
                  <li key={i}>⏳ {w}</li>
                ))}
              </ul>
            )}
            <div className="ko-sheet-actions">
              {showWorkspace && (
                <>
                  <button
                    type="button"
                    className="is-primary"
                    onClick={() => openWorkspaceForAgent(open.agen.key, 'hasil')}
                  >
                    Lihat Profil &amp; Hasil di HQ Workspace
                  </button>
                  {(open.agen.key === 'adam' || open.agen.key === 'fathan') && (
                    <button
                      type="button"
                      className="is-studio"
                      onClick={() => openWorkspaceForAgent(open.agen.key, 'video')}
                    >
                      🎬 Buka Studio Video
                    </button>
                  )}
                </>
              )}
              <button type="button" onClick={() => setOpen(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {showWorkspace && (
        <WorkspaceDrawer
          open={wsOpen}
          onClose={closeWorkspace}
          desks={desks}
          boardItems={board.items}
          boardMetrics={liveMetrics}
          catalogStatus={catalogStatus}
          catalogLoading={catalogLoading}
          onRefreshCatalog={fetchCatalogStatus}
          openIntent={wsIntent}
        />
      )}
    </div>
  );
}

function Tag({ d, spot, idle, refFn, onOpen }: { d: DeskState; spot: boolean; idle: IdleSpot | null; refFn: (el: HTMLElement | null) => void; onOpen: () => void }) {
  const label = idle ? IDLE_LABEL[idle] : d.doing.label;
  const a = d.doing.activity;
  const think = a === 'kerja' ? '</>' : a === 'laporan' ? '•••' : a === 'belajar' ? '📖' : idle === 'kopi' ? '☕' : idle === 'papan' ? '📌' : idle === 'sofa' ? '💬' : null;
  return (
    <div className="ko-tag" ref={refFn} data-act={a} style={{ ['--agent' as string]: d.desk.color }}>
      <div className="ko-tag-in">
        {d.bubble && spot && a !== 'pulang' && <p className="ko-bubble">{d.bubble}</p>}
        {think && !(d.bubble && spot) && <span className="ko-think">{think}</span>}
        <div className="ko-tag-row">
          <button type="button" className="ko-name" onClick={onOpen}>
            <span className="ko-dot" />
            {d.agen.nama}
            <span className="ko-name-act">{label}</span>
          </button>
          {d.waiting.length > 0 && (
            <button type="button" className="ko-bang" onClick={onOpen} aria-label={`${d.waiting.length} butir menunggu keputusan`}>
              !
            </button>
          )}
          {d.urgent.length > 0 && <span className="ko-urgent">⚠</span>}
        </div>
      </div>
    </div>
  );
}
