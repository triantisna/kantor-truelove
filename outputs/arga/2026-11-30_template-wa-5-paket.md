---
title: "Template Balasan WhatsApp 5 Paket Resmi & SOP Cek Link"
agent: "arga"
date: "2026-11-30"
status: "done"
summary: "Draf balasan WA ramah 5 paket resmi TRUELOVE, panduan aset schema.json & SOP Reset Jawaban Penerima."
---

# SOP & Template Balasan WhatsApp — 5 Paket Resmi TRUELOVE

Panduan operasional standar Customer Success (Arga) agar seluruh konfirmasi pesanan selaras dengan `config/packages.ts`, validasi `lib/package-permissions.ts`, dan katalog **47 template di 7 occasion aktif**.

---

## 1. Draf Konfirmasi Pesanan Masuk

Gunakan format ramah (sapaan **"Kak"**) dan selalu cocokkan detail berikut sebelum mengirim tagihan:

> Halo Kak [Nama]! Terima kasih sudah pesan di **TRUELOVE** 🤍
> Berikut rincian pesanan Kakak ya:
> - **Occasion:** [Anniversary / Love Letter / Birthday / Our Story / Apology / Date Invitation / Proposal]
> - **Template:** [Nama Template] (`[templateId]`) — Tier **[Standard / Premium]**
> - **Paket Dasar:** [Nama Paket Resmi]
> - **Total Tagihan:** [Sesuai kalkulasi server `POST /api/orders`]
>
> Kalau rincian di atas sudah pas, Kakak bisa konfirmasi agar aku kirimkan panduan pengiriman asetnya ya!

---

## 2. Panduan Kirim Aset Berdasarkan 5 Paket Resmi

Wajib sesuaikan permintaan aset dengan `schema.json` template **dan** hak fitur paket yang dipilih:

1. **`template-basic` — Template (Rp15.000 · aktif 2 bulan)**
   - Minta: **Nama pengirim, nama penerima, tanggal (jika ada), dan foto** sesuai slot `media`.
   - *Jangan* minta custom teks panjang atau request lagu (`allowText: false`, `allowMusic: false`).
2. **`template-text` — Template + Teks (Rp25.000 · aktif 2 bulan)**
   - Minta: Nama, foto, dan **custom teks** sesuai field `text`/`textarea` di `schema.json`.
   - *Jangan* minta lagu latar (`allowMusic: false`).
3. **`template-music` — Template + Music (Rp25.000 · aktif 2 bulan)**
   - Minta: Nama, foto, dan **1 request lagu latar** (`allowMusic: true`).
   - *Jangan* minta custom teks panjang (`allowText: false`).
4. **`paket-murah` — Paket Murah (Rp30.000 · aktif 6 bulan)**
   - Minta lengkap: Nama, foto, custom teks sesuai `schema.json`, dan **1 request lagu latar**.
5. **`paket-effort` — Paket Effort (Rp99.000 · aktif 1 tahun)**
   - Minta lengkap + catat request **custom theme, custom copy, custom music, dan penyesuaian layout/interaksi**.
- **Add-on Desain Premium:** `+Rp20.000` otomatis berlaku untuk 12 template bertier `premium`.

---

## 3. Draf Serah Terima Link Publik & SOP Cek Link

Khusus template interaktif (`date-invitation`, `proposal`, dan template lain dengan `saveWebsiteResponse`), **wajib sertakan peringatan anti-terklik**:

> Yeay, website ucapan Kakak sudah siap! 🎉
> - **Tautan Publik:** `https://truelove.id/[slug]`
> - **QR Code:** *(terlampir — siap kirim chat atau cetak di kartu hadiah)*
>
> **Penting saat cek link ya Kak:**
> 1. Silakan cek tampilan, foto, teks, dan musik latar dulu dari HP.
> 2. **Mohon JANGAN klik tombol jawaban akhir (mis. "Iya" / konfirmasi RSVP)** saat Kakak mengetes, karena jawaban penerima langsung tersimpan permanen di sistem.
> 3. Kalau tidak sengaja terklik saat cek link, langsung kabari aku ya Kak — tim bisa langsung bantu **Reset Jawaban Penerima** lewat Admin Dashboard sebelum link dikirim ke pasangan!

### Prosedur Cepat Reset Jawaban Penerima (Internal)

- Buka **Admin Dashboard** → cari order berdasarkan `[slug]`.
- Klik tombol **Reset Jawaban Penerima** untuk mengembalikan state `saveWebsiteResponse` ke kondisi awal.
- Verifikasi ulang link privat di mode incognito (tanpa menekan tombol konfirmasi), lalu kabari pemesan bahwa link sudah bersih dan siap dikirim.
