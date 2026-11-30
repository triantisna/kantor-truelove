# Dokumentasi Arsitektur & Kustomisasi — TRUELOVE AI HQ

Dokumen ini berisi analisis lengkap struktur kode, arsitektur sistem, alur data hingga perekaman video MP4, serta ringkasan kustomisasi kantor 3D **TRUELOVE AI HQ** (7 agen).

---

## 1. Arsitektur Proyek Secara Keseluruhan

Proyek ini adalah aplikasi web **Kantor AI Isometrik 3D** berbasis **Single Page Application (SPA)** yang dibangun dengan:

- **React 19 (`react` + `react-dom`)** — merender antarmuka HUD (nama kantor, jam, Mission Board, pemilih gaya, modal detail agen, serta overlay label/gelembung di atas kanvas 3D).
- **Three.js (`0.170.0`)** — merender dunia 3D isometrik menggunakan `OrthographicCamera` dan bentuk geometri primitif prosedural (kotak, bola, tabung, kerucut, kapsul) + tekstur `CanvasTexture` buatan kanvas (tanpa unduhan model `.glb`/`.gltf` atau aset gambar eksternal sehingga sangat ringan di HP).
- **TypeScript 7 + Vite 8** — kompilasi statis ketat (`strict: true`), hot reload (`npm run dev`), bundling produksi (`npm run build`), serta `runnerImport` milik Vite untuk menjalankan unit test modul TypeScript secara langsung lewat Node.js (`npm test`).
- **Node.js + Chrome DevTools Protocol (CDP) + FFmpeg** — perekaman video MP4 deterministik _frame-by-frame_ tanpa _screen recording_ (`scripts/rekam.mjs`).

### Pemisahan Lapisan (Separation of Concerns)

| Lapisan                         | Lokasi                                          | Tanggung Jawab                                                                                                                                                                                                                                                                                                        |
| ------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Konfigurasi & Data**          | `src/config.ts`, `src/laporan.json`             | Sumber kebenaran tunggal (_single source of truth_) untuk nama kantor, ruangan, daftar agen, posisi meja, jadwal WIB, babak timelapse, dan laporan harian agen.                                                                                                                                                       |
| **Logika Murni (Domain Logic)** | `src/office.ts`                                 | Menghitung status aktivitas agen berdasarkan hari/jam (`agentDoing`), status malam (`isNight`), state meja (`officeDesks`), ringkasan Mission Board (`missionBoard`), waktu timelapse (`lapseAt`), animasi santai (`idleAt`), dan parsing query URL (`params`). Bebas DOM & bebas Three.js sehingga mudah diuji unit. |
| **Mesin Gaya 3D (Theme Kit)**   | `src/gaya/`                                     | Pola _Factory/Kit_ yang menyediakan 17 gaya visual (1 gaya `asli`, 7 gaya `menyeluruh`, 9 gaya `paduan`/world-building) melalui antarmuka `Kit`.                                                                                                                                                                      |
| **Renderer 3D**                 | `src/OfficeScene.tsx`                           | Membangun gedung, perabot, avatar agen, pencahayaan siang/malam, sutradara kamera sinematik, animasi berjalan di koridor, serta memproyeksikan posisi 3D ke koordinat 2D untuk label HTML.                                                                                                                            |
| **UI & Orkestrasi**             | `src/App.tsx`, `src/styles.css`, `src/main.tsx` | Mengelola clock/timelapse, mode rekam (`window.__koFrame`), rendering HUD & gelembung HTML, pemilih gaya (tersimpan di `localStorage` & URL), dan bottom-sheet detail agen.                                                                                                                                           |
| **Otomasi & Verifikasi**        | `scripts/test.mjs`, `scripts/rekam.mjs`         | Unit test logika kantor & gaya (`npm test`) serta skrip perekam video MP4 vertikal/landscape (`npm run rekam`).                                                                                                                                                                                                       |

---

## 2. Fungsi Spesifik Setiap Folder & File Penting

### A. Root Proyek & Panduan Agen

- **`package.json`**: Mendefinisikan dependensi inti (`react`, `react-dom`, `three`) dan 4 skrip utama:
  - `npm run dev` → menjalankan Vite dev server di `http://localhost:5173`.
  - `npm run build` → validasi tipe TypeScript (`tsc -b`) lalu bundle produksi (`vite build`) ke `dist/`.
  - `npm test` → menjalankan `node scripts/test.mjs`.
  - `npm run rekam` → menjalankan `node scripts/rekam.mjs`.
- **`index.html`**: Kerangka HTML utama, memuat font _Plus Jakarta Sans_, elemen `#root`, serta badge kredit wajib `Template oleh @malikisaputra` di pojok kiri bawah.
- **`vite.config.ts` & `tsconfig.json`**: Konfigurasi plugin React Vite dan opsi kompiler TypeScript (`strict: true`, `resolveJsonModule: true`).
- **`AGENTS.md`, `GEMINI.md`, `CLAUDE.md`**: Panduan kolaborasi agen AI. `AGENTS.md` memuat aturan teknis pengembangan scene 3D (`kantor-truelove`), unit test, dan perekaman video (dirujuk oleh `CLAUDE.md`). `GEMINI.md` memuat sistem orkestrasi bisnis 7 AI Agent TRUELOVE (konteks 7 occasion, 47 template, 5 paket resmi, dan standar teknis `truelove-platform`) sekaligus merujuk ke `AGENTS.md` untuk aturan teknis 3D.
- **`README.md` & `LICENSE`**: Dokumentasi pemakaian, daftar 17 gaya 3D, parameter URL, serta syarat **Lisensi Nonkomersial Maliki Studio 1.0** (wajib mempertahankan kredit kreator asli).

### B. Folder `src/` (Aplikasi Utama)

- **`src/main.tsx`**: Entry point React yang me-mount `<App />` ke `#root` dan memuat `src/styles.css`.
- **`src/config.ts`**: Pusat konfigurasi kantor yang mudah diubah:
  - `KANTOR`: nama & subjudul di HUD kiri atas (juga dipakai pada papan nama 3D di gaya `toko`).
  - `GAYA` & `TAMPIL_PEMILIH_GAYA`: gaya 3D bawaan dan visibilitas tombol pemilih gaya di pojok kanan bawah.
  - `RUANGAN`: definisi 3 ruangan (`x0`–`x1`, `label`, `warna` lantai, `karpet`). _Catatan teknis:_ `key` (`'bizdev'`, `'keuangan'`, `'studio'`) dipertahankan karena `OfficeScene.tsx` memakai batas sekat di `x = -1.8` dan `x = 2` serta memberi monitor kedua pada ruang `'bizdev'`.
  - `AGEN`: daftar agen (`key`, `nama`, `tugas`, `ruang`, `warna` baju, koordinat meja `x`, `z`).
  - `JADWAL` & `JAM_KANTOR`: jadwal aktivitas harian WIB (`kerja`, `laporan`, `belajar`) per hari ISO (1–7) beserta durasi (`menit`) dan label aktivitas; di luar jadwal pada jam kantor status otomatis `siaga`, di luar jam kantor `pulang`.
  - `LAPORAN`: mengimpor `src/laporan.json` dengan tipe `Record<string, Laporan>`.
  - `BABAK`: definisi 3 babak timelapse (`dari`, `sampai`, `detik`, `judul`) yang total durasinya menentukan `LAPSE_SECONDS` (30 detik).
- **`src/laporan.json`**: File JSON laporan harian tiap agen yang dipetakan lewat `key` agen:
  - `ringkasan`: teks gelembung (_speech bubble_) bergilir di atas kepala agen (dipotong otomatis maksimal 110 karakter).
  - `menunggu`: daftar item yang menunggu keputusan (memunculkan tombol `!` melompat di tag agen, menempelkan _sticky notes_ di Mission Board 3D, dan tampil di panel Mission Board kiri bawah).
  - `mendesak`: daftar item mendesak (memunculkan ikon `⚠` dan membuat permukaan meja agen berkedip merah di scene 3D).
  - `angka`: metrik ringkas (`label`, `nilai`) yang ditampilkan dalam grid 4 kolom di panel Mission Board.
- **`src/office.ts`**: Fungsi-fungsi murni (_pure functions_):
  - `agentDoing(key, hari, time, selaluKerja)` → menentukan aktivitas aktif (`kerja` | `laporan` | `belajar` | `siaga` | `pulang`) dan labelnya.
  - `officeDesks(hari, time, selaluKerja)` → menggabungkan `AGEN`, `agentDoing`, dan `LAPORAN` menjadi array `DeskState[]`.
  - `missionBoard(desks)` → mengumpulkan seluruh item `waiting` dan `metrics` (`angka`) dari semua agen.
  - `lapseAt(t)` → memetakan detik animasi `t` ke jam kantor (`HH:MM`), indeks babak, dan judul babak secara berulang (modulo `LAPSE_SECONDS`).
  - `idleAt(key, t)` → mengatur siklus agen santai (berjalan dari meja ke `papan`, `kopi`, atau `sofa`, diam sejenak, lalu kembali ke `meja` dengan interpolasi _smoothstep_).
  - `params(URLSearchParams)` → membaca `?timelapse=1`, `?rekam=1`, `?jam=HH.MM`, dan `?libur=1`.
- **`src/OfficeScene.tsx`**: Komponen React pembungkus Three.js:
  - Membangun bangunan 3 ruangan, sekat berlubang pintu, jendela, Mission Board 3D (maksimal 8 _sticky note_), rak buku, tanaman, sofa, meja kopi, coffee bar, lampu gantung, dan halaman luar.
  - Membangun meja, monitor, keyboard, cangkir, buku belajar, lampu meja + `PointLight` malam, kursi, bayangan, serta karakter agen (badan, kepala, rambut, 2 lengan, 2 kaki).
  - **Sutradara Kamera (`placeCamera`)**: `OrthographicCamera` yang otomatis beradaptasi ke rasio _portrait_ (Reels 9:16) maupun _landscape_, berganti antara _wide shot_ dan _close-up_ agen setiap 3,2 detik dengan transisi _lerp + smoothstep_.
  - **Navigasi Koridor (`pathAt`)**: agen berjalan mengikuti jalur ortogonal melalui koridor tengah `z = 0.05` melewati celah pintu sekat sehingga tidak menembus dinding.
  - **Proyeksi Label (`place`)**: setiap frame, titik 3D di atas kepala tiap agen dan Mission Board diproyeksikan (`Vector3.project(camera)`) ke piksel 2D layar lalu diterapkan via `transform: translate3d(...)` pada elemen DOM di `anchors`.
  - **Mode `manual` (rekam)**: mematikan loop `requestAnimationFrame` dan mengekspos fungsi `draw(t)` lewat ref `drive.current` agar setiap frame dirender tepat sesuai perintah eksternal.
- **`src/App.tsx` & `src/styles.css`**:
  - Lazy-load `<OfficeScene />`, mengelola waktu real-time (interval 100 ms) atau waktu manual (`window.__koFrame(t)` saat `?rekam=1`).
  - Merender overlay `<Tag />` (nama, warna agen, label aktivitas, ikon status `</>` / `•••` / `📖` / `☕` / `📌` / `💬`, gelembung ringkasan bergantian tiap 2,5 detik, tombol `!`, dan `⚠`).
  - Merender HUD atas (status live, jumlah agen bekerja/santai/misi, jam & tanggal), banner babak timelapse, panel Mission Board, pemilih gaya 3D, serta dialog detail agen saat nama/tanda `!` diklik.

### C. Folder `src/gaya/` (Sistem 17 Gaya 3D)

Folder ini memisahkan metadata UI (ringan, tanpa Three.js) dari pembangun geometri/material 3D:

- **`tipe.ts`**: Tipe TypeScript `InfoGaya` dan `PembangunGaya`.
- **`daftar.ts`**: Katalog 17 gaya (`DAFTAR_GAYA`), helper `cariGaya`, `adaGaya`, dan resolusi prioritas gaya `gayaAwal` (`?gaya=` URL → `localStorage` → `GAYA` di `config.ts` → `'asli'`). Diimpor oleh `App.tsx` tanpa menarik Three.js ke bundle awal.
- **`alat.ts`**: Fondasi sistem tema:
  - `buatKit(pelacak, override)` dan antarmuka `Kit` (`warna`, `bahan`, `kotak`, `bola`, `tabung`, `kerucut`, `kapsul`, `hias`, `agen`, `luar`, `cahaya`, `kabut`, `selaluMalam`, `dunia`).
  - `pelacak()` untuk melacak dan membuang (`dispose()`) seluruh geometri/material/tekstur saat gaya diganti agar tidak terjadi kebocoran memori WebGL.
  - Helper prosedural: `kanvas()` (`CanvasTexture`), `skalaUV()`, `kotakBulat()`, `tabungBulat()`, `papanNama()`, `campur()`, `acak()` (PRNG deterministik).
- **`index.ts`**: Registry `PEMBANGUN` dan factory `buatKitGaya(id)`.
- **`kakilima.ts`**: Modul tekstur & perabot bersama (tikar, terpal, kayu, aspal, paving, papan kapur, spanduk lukis, motor, sepeda, tiang listrik + kabel, bohlam, bangku plastik) yang dipakai gaya kaki lima.
- **17 File Pembangun Gaya**:
  - _Bawaan (1)_: `asli.ts` (bentuk sederhana, material Lambert hangat).
  - _Menyeluruh (7 — mengubah bentuk/material semua objek)_: `clay.ts` (plastisin & sidik jari bump), `felt.ts` (kain flanel & garis jahitan `LineLoop`), `voxel.ts` (balok piksel 16×16), `vinyl.ts` (plastik `MeshPhysicalMaterial` clearcoat & proporsi chibi), `diorama.ts` (tekstur kayu/kain/plester/rumput + efek CSS `tiltShift`), `kayu.ts` (balok kayu & boneka pasak), `stickman.ts` (dunia putih + `EdgesGeometry` garis tinta).
  - _Paduan / World Building (9 — menambahkan dunia di sekitar kantor lewat hook `dunia()`)_: `pulau.ts`, `toko.ts`, `menara.ts`, `taman.ts`, `gedung30.ts`, `hologram.ts` (lengkap dengan partikel data `Points` mengalir dari layar meja ke Mission Board), `angkringan.ts`, `pecellele.ts`, `bakso.ts`.

### D. Folder `scripts/` & `skill/`

- **`scripts/rekam.mjs`**: Skrip CLI perekam video MP4 berbasis Chrome Headless + WebSocket CDP + FFmpeg (detail alurnya di Bagian 3).
- **`scripts/test.mjs`**: Suite pengujian otomatis menggunakan `node:assert/strict` dan `runnerImport` dari Vite untuk menguji jadwal, timelapse, pergerakan agen santai, jumlah meja/Mission Board, parameter URL, serta 17 gaya.
- **`skill/kantor-ai-3-agen/SKILL.md` (dan `.zip` / `LICENSE`)**: Paket skill siap pakai bagi agen AI (Claude Code / Antigravity / Codex) untuk mengkustomisasi template ini menjadi kantor 3 agen secara cepat.

---

## 3. Alur Data: Dari `src/laporan.json` → Animasi 3D → Video MP4

```mermaid
flowchart LR
    A["src/laporan.json<br/>(ringkasan, menunggu, mendesak, angka)"] --> B["src/config.ts<br/>(LAPORAN, AGEN, RUANGAN, JADWAL, BABAK)"]
    B --> C["src/office.ts<br/>(officeDesks, agentDoing, missionBoard, lapseAt, idleAt)"]
    C --> D["src/App.tsx<br/>(State t/clock, HUD, Mission Board, Tag HTML)"]
    D --> E["src/OfficeScene.tsx + src/gaya/<id>.ts<br/>(Three.js WebGL + Proyeksi 3D→2D anchors)"]
    E --> F["window.__koFrame(t)<br/>(?timelapse=1&rekam=1)"]
    F --> G["scripts/rekam.mjs<br/>(Chrome Headless via CDP WebSocket)"]
    G --> H["Frame JPEG 00000..00899<br/>(Page.captureScreenshot)"]
    H --> I["FFmpeg libx264<br/>(Video MP4 1080×1920 30fps)"]
```

### Penjelasan Langkah Demi Langkah

1. **Sumber Data (`src/laporan.json` → `src/config.ts`)**
   - Agen AI atau pengguna mengisi data harian per `key` agen di `src/laporan.json`.
   - `src/config.ts` mengimpor JSON tersebut menjadi `LAPORAN` dan menyandingkannya dengan definisi `AGEN`, `RUANGAN`, `JADWAL`, dan `BABAK`.

2. **Komputasi State (`src/office.ts`)**
   - Pada mode normal, `App.tsx` menjalankan timer setiap 100 ms untuk memperbarui `t` (detik berjalan) dan `now`. Jika `?timelapse=1` aktif, `lapseAt(t)` mengubah detik `t` menjadi jam kantor simulasi (`HH:MM`) melintasi 3 babak.
   - `officeDesks(isoDay(now), time, alwaysWork)` menggabungkan `AGEN` + `agentDoing(...)` + `LAPORAN[key]` menjadi array `DeskState[]`.
   - `missionBoard(desks)` mengekstrak seluruh butir `waiting` dan `metrics` (`angka`) untuk panel HUD & _sticky notes_ 3D.

3. **Sinkronisasi Animasi 3D & Overlay HTML (`src/App.tsx` ↔ `src/OfficeScene.tsx`)**
   - `App.tsx` meneruskan `desks`, `night`, `boardCount`, `gaya`, serta ref `anchors` & `boardAnchor` ke `OfficeScene.tsx`.
   - `OfficeScene.tsx` membangun scene sekali menggunakan `buatKitGaya(gaya)`, lalu setiap frame menjalankan `draw(t)`:
     - `placeCamera(t)`: menggerakkan kamera isometrik antara _wide shot_ dan _close-up_ agen.
     - `applyState(t)`:
       - Mengubah pencahayaan, kaca jendela, lantai, lampu gantung, dan kabut bila masuk malam (`isNight`).
       - Menampilkan _sticky notes_ pada Mission Board sesuai `boardCount`.
       - Mengatur setiap agen: menyembunyikan saat `pulang`, menyalakan layar monitor (hijau saat `kerja`, cyan saat `laporan`, kuning saat `belajar`, ungu saat `siaga`), membuka buku & lampu meja saat `belajar`/malam, membuat permukaan meja berkedip merah bila ada item `mendesak`, menggerakkan animasi mengetik/membaca, atau berjalan lewat koridor (`idleAt` + `pathAt`) menuju Mission Board/kopi/sofa saat `siaga`.
     - `renderer.render(scene, camera)`: menggambar frame WebGL.
     - `place(anchor, pos3D)`: memproyeksikan posisi 3D di atas tiap agen ke piksel layar 2D sehingga tag nama, status aktivitas, tanda `!`, dan gelembung `ringkasan` (bergilir setiap 2,5 detik) selalu menempel presisi di atas karakter 3D.

4. **Rendering Deterministik Menjadi Video MP4 (`scripts/rekam.mjs`)**
   - Server `npm run dev` dibiarkan berjalan di `http://localhost:5173`.
   - `scripts/rekam.mjs` meluncurkan **Google Chrome Headless** (`--headless=new`, `--remote-debugging-port=9333`, `--enable-unsafe-swiftshader`) dan terhubung langsung lewat **WebSocket Chrome DevTools Protocol (CDP)**.
   - Skrip mengatur viewport (default `1080×1920`, vertikal untuk Reels/TikTok) lewat `Emulation.setDeviceMetricsOverride`, lalu membuka:
     `http://localhost:5173/?timelapse=1&rekam=1[&gaya=<id>]`.
   - Karena `rekam=1`, `App.tsx` menonaktifkan timer internal dan mendaftarkan hook `window.__koFrame(t)`, sedangkan `OfficeScene.tsx` masuk mode `manual` (menonaktifkan `requestAnimationFrame` dan mengaktifkan `preserveDrawingBuffer: true`).
   - Untuk setiap frame `f = 0` sampai `SECONDS × FPS - 1` (default 900 frame untuk 30 detik @ 30 fps):
     1. Skrip memanggil `Runtime.evaluate("window.__koFrame(f / FPS)")` → React menjalankan `flushSync(() => setT(x))` untuk memperbarui jam/HUD/gelembung secara sinkron, lalu `drive.current(x)` merender tepat 1 frame Three.js + memposisikan label HTML.
     2. Skrip mengambil tangkapan layar via `Page.captureScreenshot` (JPEG kualitas 92) dan menyimpannya sebagai `00000.jpg` … `00899.jpg` di folder temporer.
   - Setelah seluruh frame selesai, `ffmpeg` menggabungkan urutan JPEG menjadi file MP4 (`libx264`, `yuv420p`, `-crf 18`, `-movflags +faststart`), lalu Chrome dimatikan dan folder frame temporer dibersihkan otomatis.

---

## 4. Ringkasan Kustomisasi — TRUELOVE AI HQ (7 Agen)

Konfigurasi pada `src/config.ts` dan `src/laporan.json` telah disesuaikan untuk **TRUELOVE AI HQ — Studio Template Ucapan Digital**:

### Tata Letak 3 Ruangan

| Ruangan (Kiri → Kanan) | Key Internal | Agen                         | Catatan Visual 3D                                             |
| ---------------------- | ------------ | ---------------------------- | ------------------------------------------------------------- |
| **Engineering & Ops**  | `bizdev`     | Ray, Wibi, Arga (3 meja)     | Mendapat monitor sekunder (dual monitor) otomatis.            |
| **Strategi & Produk**  | `keuangan`   | Trian (1 meja)               | Posisi komando pusat tepat di depan Mission Board & lounge.   |
| **Kreatif & Konten**   | `studio`     | Rivan, Salsa, Ricko (3 meja) | Area studio kreatif untuk riset tren, storyboard, dan growth. |

### Daftar 7 Agen & Jadwal Inti (WIB)

1. **Trian** (`trian`) — CEO & Product Strategist · PRD produk, roadmap 7 occasion aktif (47 template: Anniversary, Love Letter, Birthday, Our Story, Apology, Date Invitation, Proposal) & ekspansi occasion baru, evaluasi konversi paket & add-on Premium.
2. **Rivan** (`rivan`) — Content Strategist, Hook & Caption · Riset tren pasangan/bucin TikTok & Reels ID lintas 7 occasion, hook 3 detik, naskah POV fitur interaktif, caption & pinned comment.
3. **Salsa** (`salsa`) — Creative Director & Script Produksi · Storyboard POV tangan di HP (pembukaan amplop, RSVP, stempel SAH), pemilihan live demo template, lighting & rekomendasi sound viral.
4. **Ricko** (`ricko`) — Social Media Scheduler & Growth Analyst · Kalender posting 12.30 & 20.00 WIB, analisis retention rate & CTR menuju Landing Page / Explore TRUELOVE.
5. **Ray** (`ray`) — Template Architect & UI/UX Designer · Konsep visual anti-duplikat, palet warna, animasi Framer Motion, Opening Screen audio & alur 2-state interaktif mobile-first.
6. **Wibi** (`wibi`) — Frontend & Schema Engineer · `schema.json` (`camelCase`), `config.ts`, komponen Next.js 15 / React 19 + Custom CSS (scoped `<style>`, tanpa Tailwind) + Framer Motion, integrasi `saveWebsiteResponse` & `<FloatingMusicPlayer />` (PageSpeed >90 & aksesibilitas).
7. **Arga** (`arga`) — Customer Success & Order Ops · Draf balasan WhatsApp ramah, panduan kirim aset sesuai `schema.json` & 5 paket resmi, ceklis add-on Premium, panduan cek link publik & Reset Jawaban Penerima.

> **Keamanan Video Publik:** Seluruh entri di `src/laporan.json` sengaja tidak mencantumkan nominal uang sensitif, angka omzet, nomor rekening, atau data pribadi pelanggan agar aman direkam dan dipublikasikan ke media sosial.

---

<!-- kredit-maliki -->

**Kredit:** Template oleh Maliki Saputra (@malikisaputra) — https://malikisaputra.biz.id.  
**Lisensi Nonkomersial Maliki Studio:** gratis untuk belajar & usaha/organisasi sendiri. Dilarang dijual, dijual ulang, atau dipakai untuk jasa berbayar. Kredit wajib dipertahankan. Lihat `LICENSE`.
