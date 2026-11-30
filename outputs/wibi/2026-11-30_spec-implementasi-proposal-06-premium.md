---
title: "Spesifikasi Implementasi proposal-06 Premium (Velvet Starlight Vow)"
agent: "wibi"
date: "2026-11-30"
status: "waiting_approval"
summary: "Rancangan schema.json camelCase, config.ts, Custom CSS scoped, <FloatingMusicPlayer /> & 2-state proposal-06."
---

# Spesifikasi Teknis & Handoff Coding — `proposal-06` Premium

Menindaklanjuti approval CEO terhadap brief Ray (`outputs/ray/2026-11-30_brief-proposal-06-premium.md`), dokumen ini memuat spesifikasi teknis lengkap siap implementasi oleh **Wibi (Frontend & Schema Engineer)** di repo produksi `../truelove-platform/`.

> **Status Akses Repo Produksi:** Folder `../truelove-platform/` berada di luar workspace aktif `kantor-truelove`. Buka workspace `truelove-platform` (atau berikan akses workspace tersebut) untuk menulis file langsung dan menjalankan `npx tsc --noEmit` + `npm run db:seed`.

---

## 1. Struktur File Target (`../truelove-platform/`)

- `components/templates/proposal/proposal-06/schema.json`
- `components/templates/proposal/proposal-06/config.ts`
- `components/templates/proposal/proposal-06/index.tsx`
- Registrasi:
  - `config/templates.ts` (daftarkan `proposal06Config` pada array katalog)
  - `lib/website-renderer.tsx` (tambahkan dynamic import/mapping `'proposal-06'`)
  - Verifikasi seed database via `npm run db:seed`

---

## 2. `schema.json` (Strict `camelCase`, 5 Tipe Field Valid)

Hanya menggunakan tipe `text`, `textarea`, `date`, `media`, dan `music`:

```json
{
  "senderName": { "type": "text", "label": "Nama Pengirim", "required": true },
  "recipientName": { "type": "text", "label": "Nama Pasangan", "required": true },
  "proposalDate": { "type": "date", "label": "Tanggal Momen", "required": true },
  "openingTitle": { "type": "text", "label": "Judul Amplop Pembuka", "required": true },
  "openingMessage": { "type": "textarea", "label": "Pesan Pembuka", "required": true },
  "memoryCaptionOne": { "type": "text", "label": "Judul Kenangan 1", "required": false },
  "memoryCaptionTwo": { "type": "text", "label": "Judul Kenangan 2", "required": false },
  "memoryCaptionThree": { "type": "text", "label": "Judul Kenangan 3", "required": false },
  "vowMessage": { "type": "textarea", "label": "Isi Pesan Lamaran", "required": true },
  "confirmQuestion": { "type": "text", "label": "Pertanyaan Lamaran", "required": true },
  "heroPhoto": { "type": "media", "label": "Foto Utama Berdua", "required": true },
  "memoryPhotoOne": { "type": "media", "label": "Foto Kenangan 1", "required": false },
  "memoryPhotoTwo": { "type": "media", "label": "Foto Kenangan 2", "required": false },
  "backgroundMusic": { "type": "music", "label": "Lagu Latar", "required": false }
}
```

---

## 3. `config.ts` (`TemplateDefinition` & `mockData` Natural Indonesia)

- `id`: `"proposal-06"`
- `slug` / `category`: `"proposal"`
- `name`: `"Velvet Starlight Vow"`
- `tier`: `"premium"` (add-on `+Rp20.000` dihitung ulang di server `POST /api/orders`)
- `hasResponse`: `true` (terintegrasi `saveWebsiteResponse` + mendukung **Reset Jawaban Penerima** di Admin Dashboard)
- `mockData` contoh pasangan Indonesia:
  - `senderName`: `"Dimas"`
  - `recipientName`: `"Nadia"`
  - `proposalDate`: `"2026-12-20"`
  - `openingTitle`: `"Satu Janji di Bawah Bintang"`
  - `openingMessage`: `"Dari semua hal tak terduga yang pernah datang ke hidupku, bertemu kamu adalah yang paling ingin kujaga selamanya."`
  - `vowMessage`: `"Nadia, terima kasih sudah jadi rumah paling hangat di setiap hari baik maupun lelahku. Aku nggak janji semuanya bakal selalu mudah, tapi aku janji bakal selalu ada di sisimu. Maukah kamu melangkah lebih jauh bersamaku?"`
  - `confirmQuestion`: `"Maukah kamu jadi teman hidupku?"`

---

## 4. Arsitektur `index.tsx` (Custom CSS Scoped + Framer Motion 12)

1. **Styling Tanpa Tailwind CSS:**
   - Seluruh gaya dibungkus scoped `<style>` dengan prefix unik `.p06-root` (palet Midnight Velvet `#140E24` → `#24163D`, Champagne Gold `#E9C46A`, Blush Rose `#F28482`, Warm Ivory `#FDF8F2`).
   - Mobile-first (`max-width: 440px` center container, target sentuh tombol minimal `48px`, kontras teks WCAG AA).
2. **Opening Screen & `<FloatingMusicPlayer />`:**
   - State `isOpened` awal `false`: tampil amplop beludru tersegel lilin emas + tombol `"Buka Janji Ini"` (`aria-label="Buka undangan janji lamaran dan mulai musik latar"`).
   - Saat diklik, set `isOpened(true)` dan panggil trigger playback `<FloatingMusicPlayer />` bila `backgroundMusic` tersedia.
3. **Pola 2-State Anti-Lockout (`saveWebsiteResponse`):**
   - Terima initial response dari props server (`existingResponse`).
   - **State 1 (Belum Dijawab):** Tampilkan `confirmQuestion`, tombol primer `"Iya, Aku Mau"` (memanggil `saveWebsiteResponse` dengan loading/disabled guard agar tidak double submit), serta tombol sekunder `"Boleh Baca Lagi?"` yang smooth-scroll ke bagian pembuka.
   - **State 2 (Sudah Dijawab / Permanen):** Tampilkan lencana stempel **"SAH · DITERIMA"** dengan tanggal konfirmasi tersimpan. Seluruh cerita, galeri foto, dan pemutar musik tetap dapat diakses ulang tanpa *lockout*.

---

## 5. Ceklis Kualitas Sebelum Rilis

- Lolos `npx tsc --noEmit` dengan TypeScript strict.
- Tidak ada kelas utility Tailwind CSS di seluruh file komponen.
- Seluruh tombol interaktif, gambar, dan pemutar musik memiliki `aria-label` / `alt` deskriptif.
- Optimasi foto Cloudinary (`loading="lazy"` pada foto kenangan, `priority`/eager hanya untuk hero) untuk target **PageSpeed mobile >90**.
- Uji end-to-end di `/demo/proposal-06`, halaman publik `/[slug]`, penyimpanan `saveWebsiteResponse`, dan tombol **Reset Jawaban Penerima** di Admin Dashboard.
