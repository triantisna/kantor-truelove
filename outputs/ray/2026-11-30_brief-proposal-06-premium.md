---
title: "Brief Desain proposal-06 Premium (Velvet Starlight Vow)"
agent: "ray"
date: "2026-11-30"
status: "approved"
summary: "Konsep visual proposal-06 Premium: Opening Screen audio, alur 2-state saveWebsiteResponse & Custom CSS."
---

# Brief Desain — `proposal-06` (Tier Premium)

Dokumen spesifikasi visual & interaksi untuk melengkapi occasion **Proposal** (`proposal-01` s.d. `proposal-05`) sebagai bagian dari ekspansi katalog **47 template aktif di 7 occasion TRUELOVE**.

> **Catatan Repo Produksi:** Implementasi kode komponen dilakukan oleh Wibi di `../truelove-platform/components/templates/proposal/proposal-06/` menggunakan **Next.js 15 / React 19, Custom CSS (scoped `<style>`, tanpa Tailwind CSS), dan Framer Motion 12**.

---

## 1. Konsep Visual Anti-Duplikat

- **Nama Konsep:** *Velvet Starlight Vow* (Kartu janji malam berbintang dengan segel lilin emas & efek *shimmer* halus).
- **Tier:** `premium` (add-on +Rp20.000, dihitung ulang di server `POST /api/orders`).
- **Palet Warna:**
  - Latar utama: Midnight Velvet `#140E24` → `#24163D`
  - Aksen primer: Champagne Gold `#E9C46A`
  - Aksen sekunder: Blush Rose `#F28482`
  - Teks konten: Warm Ivory `#FDF8F2` (kontras WCAG AA terjaga di layar HP)
- **Tipografi Mobile-First:** Heading serif elegan + body sans-serif lega (`15px–16px`, `line-height: 1.65`) agar nyaman dibaca satu tangan di viewport `360px–430px`.

---

## 2. Alur Interaksi & Opening Screen Audio

1. **Opening Screen (Pemicu Musik):**
   - Amplop beludru tersegel dengan tombol utama **"Buka Janji Ini"**.
   - Klik pertama otomatis memicu playback audio lewat `<FloatingMusicPlayer />` (aman dari kebijakan autoplay browser mobile).
2. **Bagian Cerita & Momen (Scroll / Tap Card):**
   - 3 kartu kenangan beranimasi Framer Motion (`opacity` + `y` halus, `viewport={{ once: true }}`) dengan dukungan 1–3 foto Cloudinary.
3. **Pola 2-State Anti-Lockout (`saveWebsiteResponse`):**
   - **State 1 (Belum Dijawab):** Menampilkan pertanyaan inti lamaran + tombol **"Iya, Aku Mau"** (utama) dan tombol sekunder lembut **"Boleh Baca Lagi?"** yang menggulir halus ke atas (tanpa *dead-end* atau menjebak penerima).
   - **State 2 (Sudah Dijawab / Permanen):** Memanggil `saveWebsiteResponse`, menampilkan animasi stempel **"SAH · DITERIMA"** beserta tanggal konfirmasi, serta tetap mengizinkan penerima membaca ulang isi surat & memutar musik saat tautan `/[slug]` dibuka kembali.

---

## 3. Spesifikasi Handoff untuk Wibi

Pastikan seluruh field di `schema.json` menggunakan penamaan `camelCase` dan hanya memakai 5 tipe valid (`text`, `textarea`, `date`, `media`, `music`):

```json
{
  "senderName": { "type": "text", "label": "Nama Pengirim" },
  "recipientName": { "type": "text", "label": "Nama Pasangan" },
  "proposalDate": { "type": "date", "label": "Tanggal Momen" },
  "openingMessage": { "type": "textarea", "label": "Pesan Pembuka" },
  "vowMessage": { "type": "textarea", "label": "Isi Pesan Lamaran" },
  "heroPhoto": { "type": "media", "label": "Foto Utama Berdua" },
  "backgroundMusic": { "type": "music", "label": "Lagu Latar" }
}
```

### Ceklis Keputusan CEO (Trian)

- Konfirmasi arah tema *Velvet Starlight Vow* untuk slot `proposal-06` Premium.
- Persetujuan lanjut handoff ke Wibi untuk coding `schema.json`, `config.ts`, `index.tsx`, registrasi di `config/templates.ts` & `lib/website-renderer.tsx`, serta `npm run db:seed`.
