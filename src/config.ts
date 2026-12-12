/**
 * ✏️ KONFIGURASI KANTOR AI: TRUELOVE AI HQ (7 Agen + Dinamis via src/data/agents.json)
 * Semua yang tampil di kantor diambil dari file ini & src/data/agents.json.
 *
 * kredit-maliki: Template oleh Maliki Saputra (@malikisaputra) — https://malikisaputra.biz.id.
 * Lisensi Nonkomersial Maliki Studio: wajib mempertahankan kredit asli (lihat LICENSE & README.md).
 */

import agentsData from './data/agents.json';
import deskSlotsData from './data/desk-slots.json';
import laporanAgen from './laporan.json';
import type { GayaId } from './gaya/daftar';

export const KANTOR = {
  nama: 'TRUELOVE AI HQ',
  /** Baris kecil di bawah nama. */
  subjudul: 'Studio Template Ucapan Digital',
};

/**
 * Gaya 3D kantor (lihat README, "Ganti gaya 3D"): 'asli' | 'clay' | 'felt' | 'voxel' | 'vinyl' | 'diorama' | 'kayu' |
 * 'stickman' | 'pulau' | 'toko' | 'menara' | 'taman' | 'gedung30' | 'hologram' | 'angkringan' | 'pecellele' | 'bakso'. Bisa ditimpa lewat ?gaya=<id> atau pemilih di layar.
 */
export const GAYA: GayaId = 'asli';
/** Tombol pemilih gaya di pojok kanan bawah. false = sembunyikan (mis. untuk video final). */
export const TAMPIL_PEMILIH_GAYA = true;

/**
 * Tiga ruangan dari kiri ke kanan.
 * Catatan: key ('bizdev', 'keuangan', 'studio') dipertahankan agar kompatibel dengan layout sekat & monitor ganda di OfficeScene.tsx.
 * - Kiri (bizdev): Engineering & Ops (maks. 4 meja, dual monitor)
 * - Tengah (keuangan): Strategi & Produk (maks. 4 meja di area Mission Board)
 * - Kanan (studio): Kreatif & Konten (maks. 4 meja produksi konten)
 */
export const RUANGAN = [
  { key: 'bizdev', label: 'Engineering & Ops', x0: -7, x1: -1.8, warna: '#e6e2f0', karpet: '#5c6bc0' },
  { key: 'keuangan', label: 'Strategi & Produk', x0: -1.8, x1: 2, warna: '#f6e7e4', karpet: '#e63963' },
  { key: 'studio', label: 'Kreatif & Konten', x0: 2, x1: 7, warna: '#f4e6d8', karpet: '#ff758f' },
] as const;
export type RoomKey = (typeof RUANGAN)[number]['key'];

export type Aktivitas = 'kerja' | 'laporan' | 'belajar';
export type PeranAgen = 'manager' | 'eksekutor';

export interface JadwalAgenItem {
  mulai: string;
  menit: number;
  hari: number[];
  aktivitas: Aktivitas;
  label: string;
}

export interface Agen {
  key: string;
  nama: string;
  /** Tugasnya, satu baris. */
  tugas: string;
  ruang: RoomKey;
  /** Warna baju. */
  warna: string;
  /** Posisi meja (x kiri–kanan −7…7, z belakang–depan −3…3). */
  x: number;
  z: number;
  /** Peran tim: manager atau eksekutor. */
  peran?: PeranAgen;
  /** Penanda 7 agen bawaan HQ. */
  bawaan?: boolean;
  /** Jadwal dasar milik agen ini di src/data/agents.json. */
  jadwal?: JadwalAgenItem[];
}

export interface DeskSlot {
  x: number;
  z: number;
}

/** Slot koordinat meja aman anti-tabrakan per ruangan (maksimal 4 meja per ruangan, bebas koridor z = 0.05 & sekat). */
export const SLOT_MEJA: Record<RoomKey, readonly DeskSlot[]> = deskSlotsData as Record<RoomKey, readonly DeskSlot[]>;

/** Daftar agen aktif TRUELOVE AI HQ di kantor 3D (dibaca dari src/data/agents.json). */
export const AGEN: Agen[] = agentsData as Agen[];

export interface StudioAgent extends Agen {
  peran: PeranAgen;
  virtualStudio: true;
  zona: 'video-studio';
}

/**
 * Agen area sudut "Video Studio" (terpasang sebagai 2 meja & avatar 3D di sudut kanan depan ruang studio,
 * tanpa mengganggu batas slot meja agen dinamis di src/data/desk-slots.json).
 */
export const STUDIO_AGENTS: readonly StudioAgent[] = [
  {
    key: 'adam',
    nama: 'Adam',
    tugas: 'Video & Audio-Visual Producer · paket video 9:16 4 segmen (hook, demo, highlights, cta) pola Audio-First 1× VN CEO',
    ruang: 'studio',
    warna: '#ec4899',
    x: 4.4,
    z: 1.1,
    peran: 'eksekutor',
    bawaan: true,
    virtualStudio: true,
    zona: 'video-studio',
    jadwal: [
      { mulai: '09:05', menit: 35, hari: [1, 2, 3, 4, 5], aktivitas: 'kerja', label: 'susun paket video 9:16 4 segmen…' },
      { mulai: '13:30', menit: 45, hari: [1, 2, 3, 4, 5], aktivitas: 'kerja', label: 'sinkron 1× VN CEO & Whisper lokal…' },
      { mulai: '20:00', menit: 90, hari: [1, 2, 3, 4, 5, 6, 7], aktivitas: 'belajar', label: 'riset pacing audio-first & hook…' },
    ],
  },
  {
    key: 'fathan',
    nama: 'Fathan',
    tugas: 'Motion Graphics & Remotion Engineer · komposisi video React di video-studio/ (useCurrentFrame, spring, interpolate; tanpa CSS keyframes)',
    ruang: 'studio',
    warna: '#8b5cf6',
    x: 6.05,
    z: 1.1,
    peran: 'eksekutor',
    bawaan: true,
    virtualStudio: true,
    zona: 'video-studio',
    jadwal: [
      { mulai: '09:20', menit: 40, hari: [1, 2, 3, 4, 5], aktivitas: 'kerja', label: 'rakit animasi Remotion 9:16…' },
      { mulai: '14:15', menit: 45, hari: [1, 2, 3, 4, 5], aktivitas: 'kerja', label: 'polish spring & render MP4 final…' },
      { mulai: '20:00', menit: 90, hari: [1, 2, 3, 4, 5, 6, 7], aktivitas: 'belajar', label: 'riset motion Remotion deterministik…' },
    ],
  },
] as const;

/** Gabungan seluruh agen yang tampil sebagai meja & avatar 3D di kantor (agen inti + sudut Video Studio). */
export const ALL_OFFICE_AGENTS: readonly Agen[] = [
  ...AGEN,
  ...STUDIO_AGENTS.filter((sa) => !AGEN.some((a) => a.key === sa.key)),
];

export interface JadwalEntry {
  agen: string[] | '*';
  mulai: string;
  menit: number;
  hari: number[];
  aktivitas: Aktivitas;
  label: string;
}

/** Jadwal kerja (WIB). `agen: '*'` = semua agen. `hari` 1 = Senin … 7 = Minggu. `menit` = lama tampil. */
export const JADWAL: JadwalEntry[] = [
  ...ALL_OFFICE_AGENTS.flatMap((a) =>
    (a.jadwal ?? []).map((j) => ({
      agen: [a.key] as string[],
      mulai: j.mulai,
      menit: j.menit,
      hari: j.hari,
      aktivitas: j.aktivitas,
      label: j.label,
    })),
  ),
  // Laporan harian sore (semua agen)
  { agen: '*', mulai: '15:45', menit: 25, hari: [1, 2, 3, 4, 5], aktivitas: 'laporan', label: 'menulis laporan harian…' },
];

/** Jam kantor: di luar jadwal, agen "siap menerima perintah" (atau ngopi, lihat papan, ngobrol). */
export const JAM_KANTOR = { buka: '08:00', tutup: '18:00' };

export interface Laporan {
  /** Ringkasan hari ini (gelembung di atas kepala). */
  ringkasan?: string;
  /** Butir yang menunggu keputusanmu (tanda "!" dan Mission Board). */
  menunggu?: string[];
  /** Butir mendesak (mejanya berkedip). */
  mendesak?: string[];
  /** Angka hari ini (Mission Board). Jangan isi nominal uang kalau videonya mau dibagikan. */
  angka?: { label: string; nilai: string }[];
}

/**
 * Laporan hari ini per agen (aman untuk video publik — tanpa nominal uang sensitif atau data pribadi).
 */
export const LAPORAN: Record<string, Laporan> = laporanAgen;

/** Timelapse: satu hari dalam tiga babak (detik = lama tiap babak di video). */
export const BABAK = [
  { dari: '08:25', sampai: '09:45', detik: 12, judul: 'Pagi · strategi, konten & kode' },
  { dari: '15:40', sampai: '16:15', detik: 9, judul: 'Sore · laporan harian tim' },
  { dari: '19:50', sampai: '20:30', detik: 9, judul: 'Malam · tayang 20.00 & riset' },
];
