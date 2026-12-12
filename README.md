# Kantor TRUELOVE — AI Multi-Agent HQ 3D & Video Studio

Workspace operasional internal **TRUELOVE** yang memadukan kantor isometrik 3D (React + Vite + Three.js), sistem orkestrasi multi-agen di **HQ Workspace**, dan pipeline produksi video vertikal 9:16 (**Studio Video Remotion Audio-First**).

---

## Arsitektur Sistem

### 1. Kantor AI 3D & Mission Board (`src/`)
- **Visual 3D Ringan:** Dibangun di atas React 19 + Vite + Three.js dengan bentuk geometris sederhana & tekstur kanvas (tanpa model 3D eksternal) serta 16+ gaya 3D (`src/gaya/`).
- **Tata Letak & Avatar:** Menampilkan ruangan Strategi & Produk, Kreatif & Konten, Engineering & Ops, serta area sudut **Video Studio** untuk Adam & Fathan (`src/config.ts`, `src/office.ts`, `src/OfficeScene.tsx`, `src/data/agents.json`).
- **Live Sync Mission Board:** `GET /api/local/catalog-status` membaca katalog repo web `truelove` (`TRUELOVE_WEB_PATH`) dalam mode read-only dan menyinkronkan jumlah template ke `src/laporan.json` tanpa memicu loop HMR dan tanpa menampilkan nominal sensitif.

### 2. Multi-Agen & HQ Workspace (`src/components/WorkspaceDrawer.tsx`, `scripts/local-api.mjs`)
- **Tim Agen:**
  - **Strategi & Produk:** `Trian` (CEO & Product Strategist)
  - **Kreatif & Konten:** `Rivan` (Content Strategist), `Salsa` / Emed (Creative Director), `Ricko` (Scheduler & Growth Analyst)
  - **Engineering & Ops:** `Ray` (Template Architect & UI/UX), `Wibi` (Frontend & Schema Engineer — handoff coding via Antigravity), `Arga` (Customer Success & Order Ops)
  - **Video Studio:** `Adam` (Video & Audio-Visual Producer), `Fathan` (Motion Graphics & Remotion Engineer)
- **Pemisahan 2 Jalur Konten (`contentTrack`):**
  - `kamera-hp` (Syuting Kamera HP / POV Organik): `Rivan → Emed → Ricko`
  - `remotion` (Produksi Studio Video): `Rivan → Emed → Adam → Studio Video`
- **Local API Hybrid (`vite.config.ts` & `scripts/local-api.mjs`):** Menjalankan agen dokumen dan revisi AI via Gemini API (server-side `.env`, fast-fail timeout 25s + 1× retry + fallback antrean teks aman), persetujuan berurutan CEO (`outputs/<agen>/*.md` dengan YAML frontmatter), serta batas aman coding untuk Wibi lewat handoff Antigravity.

### 3. Studio Video Remotion Audio-First (`video-studio/`, `scripts/video-api.mjs`, `src/components/VideoStudioTab.tsx`)
Seluruh dependensi Remotion & Whisper lokal **terisolasi penuh** di dalam subfolder `video-studio/` (`video-studio/package.json`) agar aplikasi Kantor 3D root tetap ringan.
- **Alur 4 Langkah Audio-First:**
  1. **Auto-Capture Demo HP (Playwright + FFmpeg CFR 30fps):** Merekam halaman `/demo/[templateId]` selama ~17 detik dengan smooth scroll `16ms`, auto-trim blank putih awal (`-ss`), dan encoding H.264 30fps konstan (`-preset fast -crf 20 -r 30 -vsync cfr`).
  2. **Upload 1× VN CEO & Sinkronisasi Whisper Lokal:** Transkripsi offline (`@remotion/install-whisper-cpp`) menghasilkan `words`, `subtitles`, dan batas 4 segmen (`hook`, `demo`, `highlights`, `cta`) yang sinkron otomatis ke `video-studio/src/timeline-data.json`.
  3. **Preview & Edit Dua Arah (`localhost:3002` ↔ `localhost:5173`):** Perubahan di Remotion Studio otomatis tersimpan balik ke HQ Workspace (`POST /api/local/video/update-timeline`).
  4. **Render MP4 Final:** `npx remotion render` selalu memakai `--props=./src/timeline-data.json` dan menyimpan output ke `outputs/videos/`.
- **6 Arsitektur Layout Modular (`video-studio/src/architectures/`):**
  1. `fullbleed-instant` *(default)* — Demo HP full-screen sejak frame 0 + hook atas + floating glassmorphism pills + CTA overlay bawah.
  2. `bento-camera-pan` — Kanvas kolase majalah `1600×2600` (4 zona) dengan kamera virtual pan & zoom.
  3. `story-chat-reaction` — Chat interaktif + ketukan kartu tautan → demo layar penuh → balasan chat reaksi emosional kiri-kanan → banner CTA bawah.
  4. `classic-4step` — 4 babak klasik (pembuka → HP tengah → 3 kartu keunggulan → CTA).
  5. `product-tilt` — Editorial wipe → HP 3D tilt → split kiri-kanan → CTA.
  6. `kinetic-split` — Tipografi kinetik → split atas-bawah → kartu angka `01`/`02`/`03` → CTA.
- **Kontrol Visual & Kecepatan Klip:** 4 preset Google Fonts (`montserrat`, `jakarta`, `playfair`, `caveat`), 4 gaya subtitle (`capcut-pop`, `karaoke-pill`, `smooth-rise`, `editorial-serif`), 2 posisi subtitle anti-tabrakan, partikel latar deterministik (`<= 16` elemen), serta kunci kecepatan demo `<DemoScreenVideo />` minimal `1.0x` + `<Loop>` (`natural-1x` atau `smart-fit` `1.0x–1.3x`).

---

## Cara Menjalankan

Membutuhkan [Node.js](https://nodejs.org) 20+.

```bash
# 1. Pasang dependensi root Kantor 3D
npm install

# 2. (Opsional) Pasang dependensi Studio Video Remotion yang terisolasi
npm --prefix video-studio install

# 3. Salin konfigurasi lingkungan lokal (.env tidak di-commit ke Git)
#    Isi GEMINI_API_KEY, GEMINI_MODEL (opsional), dan TRUELOVE_WEB_PATH (default ../truelove)

# 4. Jalankan dev server HQ Workspace + Kantor 3D
npm run dev
```

Buka `http://localhost:5173`.

| URL / Perintah | Kegunaan |
|---|---|
| `http://localhost:5173/` | Kantor 3D interaktif + HQ Workspace Drawer |
| `http://localhost:5173/?jam=08.10` | Simulasi jam kerja tertentu |
| `http://localhost:5173/?timelapse=1` | Mode timelapse 30 detik (UI drawer otomatis disembunyikan) |
| `http://localhost:5173/?gaya=clay` | Ganti gaya 3D secara langsung |
| `npm test` | Jalankan unit test logika kantor (`scripts/test.mjs`) |
| `npm run build` | Typecheck & build produksi root (`dist/`) |
| `npx --prefix video-studio tsc --noEmit -p video-studio/tsconfig.json` | Typecheck komposisi Remotion `video-studio/` |
| `npm run rekam -- out.mp4` | Rekam timelapse kantor 3D frame-by-frame menjadi MP4 |

---

## Kredit & Lisensi

- **Pengembangan Sistem & Fitur Tambahan (`kantor-truelove`):**
  Hak cipta © 2026 **Trian Tisna Athalla** — mencakup seluruh pengembangan modul `video-studio/` (Remotion 6 arsitektur modular), pipeline Audio-First Whisper lokal, Playwright demo capture 30fps CFR, sistem multi-agen & HQ Workspace TRUELOVE, serta Local API dev server.
- **Template Dasar Kantor 3D:**
  <!-- kredit-maliki -->
  **Kredit:** Template oleh **Maliki Saputra** (`@malikisaputra`) — https://malikisaputra.biz.id.
  **Lisensi Nonkomersial Maliki Studio 1.0:** gratis untuk belajar, keperluan pribadi, dan operasional usaha/organisasi sendiri. Dilarang dijual, dijual ulang, atau dipakai untuk jasa berbayar tanpa izin tertulis Kreator. Kredit wajib dipertahankan pada dokumentasi dan repositori turunan. Lihat berkas [`LICENSE`](./LICENSE) untuk ketentuan lengkap.
