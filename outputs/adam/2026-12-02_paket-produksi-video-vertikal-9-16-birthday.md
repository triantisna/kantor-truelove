---
title: "Paket Produksi Video Vertikal 9:16: Birthday Box Interactive"
agent: "adam"
date: "2026-12-02"
status: "approved"
summary: "Paket produksi video 9:16 empat segmen audio-first untuk Birthday Box Interactive."
---

## Paket Produksi Video Vertikal 9:16: Birthday Box Interactive

**Disusun oleh:** Adam (Video & Audio-Visual Producer)
**Referensi Upstream:** Storyboard Emed (`outputs/salsa/2026-12-02_storyboard-script-produksi-pov-hp-birthday-b.md`)
**Occasion / Template:** Birthday / `birthday-surprise-02` ("Birthday Box - Interactive Gift")

---

### 1. Metadata Template & Video
- **templateCode:** `birthday-surprise-02`
- **templateTitle:** Birthday Box - Interactive Gift
- **hookText:** KADO ULTAH PALING UNIK DI 2026! 🎁
- **highlights:** 
  1. Custom Foto, Teks & Musik Sendiri ✨
  2. Pengalaman Buka Kado Virtual & Konfeti Estetik
  3. Bisa Balas Pesan & Simpan Kenangan Secara Permanen 💌
- **ctaTitle:** Buat Kejutanmu Sekarang
- **ctaButton:** Klik Link di Bio TRUELOVE.ID 🚀

---

### 2. Breakdown 4 Segmen Terstruktur (Pola Audio-First)

#### Segmen 1: Hook (00:00 - 00:03)
- **Visual:** Close-up layar HP menampilkan halaman pembuka kotak kado dengan efek lampu meredup. Jari telunjuk mengetuk tombol *Open Your Gift* secara perlahan.
- **Audio (VN CEO):** "Kado fisik udah biasa. Kalau dikasih brankas digital yang isinya kenangan kalian berdua?"
- **Teks On-Screen:** KADO ULTAH PALING UNIK DI 2026! 🎁

#### Segmen 2: Demo (00:03 - 00:12)
- **Visual:** Animasi pita terbuka dengan ledakan konfeti tipis. Layar bertransisi halus memperlihatkan ucapan selamat dan foto kenangan berbingkai estetik.
- **Audio (VN CEO):** "Tinggal klik link-nya, dia bisa buka kotak kado, dengerin lagu favorit, dan baca pesan rahasia kamu."
- **Teks On-Screen:** Custom Foto, Teks & Musik Sendiri ✨

#### Segmen 3: Highlights (00:12 - 00:20)
- **Visual:** Tangan melakukan *smooth scroll* ke bawah memperlihatkan bagian *More Little Things* dan kolom interaktif tempat penerima mengirim balasan ucapan.
- **Audio (VN CEO):** "Bahkan dia bisa kirim balasan langsung yang kesimpen permanen di dashboard kamu. Anti basi!"
- **Teks On-Screen:** Bisa Balas Pesan & Simpan Kenangan 💌

#### Segmen 4: CTA (00:20 - 00:25)
- **Visual:** Layar diarahkan ke bagian footer yang menampilkan QR Code serta tombol aksi cepat menuju halaman landing page.
- **Audio (VN CEO):** "Mau bikin juga buat doi? Cek link di bio sekarang, cuma 15 ribuan aja!"
- **Teks On-Screen:** Klik Link di Bio TRUELOVE.ID 🚀

---

### 3. Instruksi Handoff ke Fathan (Motion Graphics & Remotion Engineer)
- Pastikan komposisi video di `video-studio/` merender 4 segmen di atas secara presisi dengan durasi total 25 detik.
- Terapkan transisi transparan berbasis `useCurrentFrame()`, `spring()`, dan `interpolate()` tanpa menggunakan CSS keyframes.
- Sinkronkan ketukan suara asli (VN) CEO pada detik ke-00:00 dengan transisi masuknya visual.
