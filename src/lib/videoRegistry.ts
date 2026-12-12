export type VideoCompositionCategory = 'template-showcase' | 'brand-motion';

export type TemplateShowcaseStyleId =
  | 'fullbleed-instant'
  | 'bento-camera-pan'
  | 'story-chat-reaction'
  | 'classic-4step'
  | 'product-tilt'
  | 'kinetic-split';

export type BrandMotionPresetId =
  | 'brand-motion-pov-wa'
  | 'brand-motion-transform'
  | 'brand-motion-pricing';

export type BrandVoVoiceId = 'id-ID-GadisNeural' | 'id-ID-ArdiNeural';

export interface VoWordTiming {
  text: string;
  startMs: number;
  endMs: number;
}

export interface VoSegmentTiming {
  durationMs: number;
  words: VoWordTiming[];
}

export type BrandVoMoodPresetId = 'intimate-storytelling' | 'calm-warm' | 'casual-friendly';

export interface BrandVoMoodPreset {
  id: BrandVoMoodPresetId;
  label: string;
  voice: BrandVoVoiceId;
  pitch: string;
  rate: string;
}

export const BRAND_VO_MOOD_PRESETS: readonly BrandVoMoodPreset[] = [
  {
    id: 'intimate-storytelling',
    label: 'Intimate Storytelling (Gadis — Lembut & Emosional)',
    voice: 'id-ID-GadisNeural',
    pitch: '-4Hz',
    rate: '-7%',
  },
  {
    id: 'calm-warm',
    label: 'Calm & Warm (Ardi — Tenang & Elegan)',
    voice: 'id-ID-ArdiNeural',
    pitch: '-2Hz',
    rate: '-5%',
  },
  {
    id: 'casual-friendly',
    label: 'Casual & Friendly (Gadis — Santai & Luwes)',
    voice: 'id-ID-GadisNeural',
    pitch: '-1Hz',
    rate: '+0%',
  },
];

export const BRAND_VO_VOICE_OPTIONS: readonly { value: BrandVoVoiceId; label: string }[] = [
  { value: 'id-ID-GadisNeural', label: 'Gadis — Hangat & Emosional (id-ID-GadisNeural)' },
  { value: 'id-ID-ArdiNeural', label: 'Ardi — Tenang & Elegan (id-ID-ArdiNeural)' },
];

export const BRAND_VO_PITCH_OPTIONS: readonly { value: string; label: string }[] = [
  { value: '-4Hz', label: '-4Hz (Lembut & Intim)' },
  { value: '-2Hz', label: '-2Hz (Hangat & Tenang)' },
  { value: '-1Hz', label: '-1Hz (Santai Natural)' },
  { value: '+0Hz', label: '+0Hz (Standar)' },
];

export const BRAND_VO_RATE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: '-7%', label: '-7% (Storytelling Pelan)' },
  { value: '-5%', label: '-5% (Tenang & Elegan)' },
  { value: '+0%', label: '+0% (Santai Natural)' },
  { value: '+5%', label: '+5% (Sedikit Lebih Cepat)' },
];

export interface MidnightVowPovProps {
  senderName: string;
  recipientName: string;
  customSlug: string;
  notifMessage: string;
  hookHeadline: string;
  letterQuote: string;
  milestoneBadge: string;
  songTitle: string;
  audioUrl: string;
  sfxVolume: number;
  showCaptions: boolean;
  photo1: string;
  photo2: string;
  photo3: string;
  replyBubble1: string;
  replyBubble2: string;
  replyBubble3: string;
  ctaHeadline: string;
  ctaSubtext: string;
  voVoice: BrandVoVoiceId;
  voPitch: string;
  voRate: string;
  voAct1Text: string;
  voAct2Text: string;
  voAct3Text: string;
  voAct4Text: string;
  voAct1Url: string;
  voAct2Url: string;
  voAct3Url: string;
  voAct4Url: string;
  voAct1DurationSec?: number;
  voAct2DurationSec?: number;
  voAct3DurationSec?: number;
  voAct4DurationSec?: number;
  voAct1Timing?: VoSegmentTiming;
  voAct2Timing?: VoSegmentTiming;
  voAct3Timing?: VoSegmentTiming;
  voAct4Timing?: VoSegmentTiming;
}

export const DEFAULT_MIDNIGHT_VOW_PROPS: MidnightVowPovProps = {
  senderName: 'Dimas',
  recipientName: 'Nadia',
  customSlug: 'truelove.id/w/dimas-nadia',
  notifMessage: 'Aku bikin sesuatu khusus buat kamu. Buka ya 🤍',
  hookHeadline: 'Satu link yang bikin dia nggak bisa tidur.',
  letterQuote:
    'Terima kasih sudah jadi rumah paling hangat selama ini. Setiap detik bersamamu selalu ingin aku simpan selamanya.',
  milestoneBadge: '730 Hari Bersama',
  songTitle: 'Penjaga Hati — Nadhif Basalamah',
  audioUrl: '',
  sfxVolume: 0.45,
  showCaptions: true,
  photo1: '',
  photo2: '',
  photo3: '',
  replyBubble1: 'Ya ampun kamu bikin ini sendiri?? 😭🤍',
  replyBubble2: 'Lagunya pas banget, aku sampai baca ulang berkali-kali…',
  replyBubble3: 'Ini kado paling niat yang pernah aku terima 🥹✨',
  ctaHeadline: 'Cukup kirim foto & cerita, kami rakit jadi kenangan.',
  ctaSubtext: 'Terima beres dalam hitungan jam • truelove.id',
  voVoice: 'id-ID-GadisNeural',
  voPitch: '-4Hz',
  voRate: '-7%',
  voAct1Text: 'Bayangin... pas jam dua belas malam, dia dapat satu link rahasia dari kamu.',
  voAct2Text:
    'Pas link-nya dibuka... lagu favorit kalian langsung mengalun pelan. Ada surat dari kamu, dan foto-foto kenangan kalian berdua.',
  voAct3Text:
    'Bukan cuma chat biasa... tapi kejutan kecil yang bikin dia senyum, bahkan terharu pas bacanya.',
  voAct4Text:
    'Kamu cukup kirim foto sama ceritanya aja... sisanya, biar kami yang rakit jadi hadiah spesial. Yuk, buat sekarang di TRUELOVE.',
  voAct1Url: 'audio/vo/pov-wa-act1.mp3',
  voAct2Url: 'audio/vo/pov-wa-act2.mp3',
  voAct3Url: 'audio/vo/pov-wa-act3.mp3',
  voAct4Url: 'audio/vo/pov-wa-act4.mp3',
  voAct1DurationSec: 4.5,
  voAct2DurationSec: 6.8,
  voAct3DurationSec: 5.8,
  voAct4DurationSec: 5.6,
};

export interface RawToLuxuryMorphProps {
  hookHeadline: string;
  rawNoteSnippet: string;
  customSlug: string;
  websiteTitle: string;
  milestoneBadge: string;
  letterQuote: string;
  songTitle: string;
  photo1: string;
  photo2: string;
  photo3: string;
  ctaHeadline: string;
  ctaSubtext: string;
  audioUrl: string;
  sfxVolume: number;
  showCaptions: boolean;
  voVoice: BrandVoVoiceId;
  voPitch: string;
  voRate: string;
  voAct1Text: string;
  voAct2Text: string;
  voAct3Text: string;
  voAct4Text: string;
  voAct1Url: string;
  voAct2Url: string;
  voAct3Url: string;
  voAct4Url: string;
  voAct1DurationSec?: number;
  voAct2DurationSec?: number;
  voAct3DurationSec?: number;
  voAct4DurationSec?: number;
  voAct1Timing?: VoSegmentTiming;
  voAct2Timing?: VoSegmentTiming;
  voAct3Timing?: VoSegmentTiming;
  voAct4Timing?: VoSegmentTiming;
}

export interface PricingAndOrderFlowProps {
  hookHeadline: string;
  customSlug: string;
  ctaHeadline: string;
  ctaSubtext: string;
  audioUrl: string;
  sfxVolume: number;
  showCaptions: boolean;
  pkgBasicName: string;
  pkgBasicPrice: string;
  pkgBasicMeta: string;
  pkgTextName: string;
  pkgTextPrice: string;
  pkgTextMeta: string;
  pkgMusicName: string;
  pkgMusicPrice: string;
  pkgMusicMeta: string;
  pkgMurahName: string;
  pkgMurahPrice: string;
  pkgMurahMeta: string;
  pkgEffortName: string;
  pkgEffortPrice: string;
  pkgEffortMeta: string;
  addonLabel: string;
  addonDesc: string;
  voVoice: BrandVoVoiceId;
  voPitch: string;
  voRate: string;
  voAct1Text: string;
  voAct2Text: string;
  voAct3Text: string;
  voAct4Text: string;
  voAct1Url: string;
  voAct2Url: string;
  voAct3Url: string;
  voAct4Url: string;
  voAct1DurationSec?: number;
  voAct2DurationSec?: number;
  voAct3DurationSec?: number;
  voAct4DurationSec?: number;
  voAct1Timing?: VoSegmentTiming;
  voAct2Timing?: VoSegmentTiming;
  voAct3Timing?: VoSegmentTiming;
  voAct4Timing?: VoSegmentTiming;
}

export type BrandMotionPropsUnion =
  | MidnightVowPovProps
  | RawToLuxuryMorphProps
  | PricingAndOrderFlowProps;

export type BrandMotionPropsMap = {
  'brand-motion-pov-wa': MidnightVowPovProps;
  'brand-motion-transform': RawToLuxuryMorphProps;
  'brand-motion-pricing': PricingAndOrderFlowProps;
};

export const DEFAULT_RAW_TO_LUXURY_PROPS: RawToLuxuryMorphProps = {
  hookHeadline: 'Nggak bisa koding? Tetap bisa kasih hadiah mewah.',
  rawNoteSnippet: 'Ketemu pertama kali di kopi sudut kota, 2 tahun lalu...',
  customSlug: 'truelove.id/w/nadia-2tahun',
  websiteTitle: 'Dua Tahun Bersamamu',
  milestoneBadge: '730 Hari Bersama',
  letterQuote:
    'Terima kasih sudah selalu ada di setiap tawa dan lelahku. Semoga halaman kecil ini selalu mengingatkan betapa berharganya kamu.',
  songTitle: 'Nadhif Basalamah - Penjaga Hati',
  photo1: '',
  photo2: '',
  photo3: '',
  ctaHeadline: 'Kirim foto & ceritamu hari ini, jadi dalam hitungan jam.',
  ctaSubtext: 'Pesan sekarang via WhatsApp • truelove.id',
  audioUrl: '',
  sfxVolume: 0.45,
  showCaptions: true,
  voVoice: 'id-ID-GadisNeural',
  voPitch: '-1Hz',
  voRate: '+0%',
  voAct1Text:
    'Mau kasih hadiah yang beda, tapi nggak jago desain atau koding? Tenang... kamu nggak perlu bikin dari nol.',
  voAct2Text:
    'Kamu cukup kirim foto dari galeri, catatan cerita singkat, sama judul lagu favorit kalian.',
  voAct3Text:
    'Dalam hitungan jam, semuanya kami rakit jadi website interaktif eksklusif... lengkap dengan musik dan link khusus nama kalian.',
  voAct4Text:
    'Nggak perlu ribet, tinggal kirim bahannya dan biarkan dia terharu. Yuk, pesan sekarang di TRUELOVE.',
  voAct1Url: 'audio/vo/transform-act1.mp3',
  voAct2Url: 'audio/vo/transform-act2.mp3',
  voAct3Url: 'audio/vo/transform-act3.mp3',
  voAct4Url: 'audio/vo/transform-act4.mp3',
  voAct1DurationSec: 5.5,
  voAct2DurationSec: 5.6,
  voAct3DurationSec: 7.6,
  voAct4DurationSec: 5.8,
};

export const DEFAULT_PRICING_FLOW_PROPS: PricingAndOrderFlowProps = {
  hookHeadline: 'Bikin hadiah website di TRUELOVE? Mulai Rp15 ribuan.',
  customSlug: 'truelove.id/w/nadia-2tahun',
  ctaHeadline: 'Pilih paketmu sekarang dan buat dia terharu.',
  ctaSubtext: 'Order cepat via WhatsApp • truelove.id',
  audioUrl: '',
  sfxVolume: 0.45,
  showCaptions: true,
  pkgBasicName: 'Template',
  pkgBasicPrice: 'Rp15.000',
  pkgBasicMeta: 'Aktif 2 bulan · Custom nama + foto',
  pkgTextName: 'Template + Teks',
  pkgTextPrice: 'Rp25.000',
  pkgTextMeta: 'Aktif 2 bulan · Nama + foto + custom teks',
  pkgMusicName: 'Template + Music',
  pkgMusicPrice: 'Rp25.000',
  pkgMusicMeta: 'Aktif 2 bulan · Nama + foto + 1 musik',
  pkgMurahName: 'Paket Murah',
  pkgMurahPrice: 'Rp30.000',
  pkgMurahMeta: 'Aktif 6 bulan · Nama + foto + custom teks + 1 musik',
  pkgEffortName: 'Paket Effort',
  pkgEffortPrice: 'Rp99.000',
  pkgEffortMeta:
    'Semua fitur + custom theme, custom copy, custom music, & penyesuaian layout/interaksi',
  addonLabel: 'Add-on Desain Premium: +Rp20.000',
  addonDesc: 'Berlaku untuk semua template dengan tier Premium',
  voVoice: 'id-ID-GadisNeural',
  voPitch: '-1Hz',
  voRate: '+0%',
  voAct1Text:
    'Penasaran cara pesan website hadiah di TRUELOVE dan harganya? Sini aku spill.',
  voAct2Text:
    'Pertama, pilih template sesuai momenmu. Kedua, isi form buat kirim foto, cerita, dan lagu. Ketiga, link custom langsung jadi.',
  voAct3Text:
    'Harganya? Mulai lima belas ribu buat Template dasar, dua puluh lima ribu tambah teks atau musik, sampai Paket Murah tiga puluh ribu yang sudah lengkap. Mau full custom? Ada Paket Effort sembilan puluh sembilan ribu, dan add-on desain premium cuma tambah dua puluh ribu.',
  voAct4Text:
    'Nggak perlu jago koding, tinggal terima beres. Yuk, pesan sekarang di TRUELOVE.',
  voAct1Url: 'audio/vo/pricing-act1.mp3',
  voAct2Url: 'audio/vo/pricing-act2.mp3',
  voAct3Url: 'audio/vo/pricing-act3.mp3',
  voAct4Url: 'audio/vo/pricing-act4.mp3',
  voAct1DurationSec: 5.2,
  voAct2DurationSec: 8.6,
  voAct3DurationSec: 14.2,
  voAct4DurationSec: 5.0,
};

export const DEFAULT_BRAND_MOTION_PROPS_BY_ID: BrandMotionPropsMap = {
  'brand-motion-pov-wa': DEFAULT_MIDNIGHT_VOW_PROPS,
  'brand-motion-transform': DEFAULT_RAW_TO_LUXURY_PROPS,
  'brand-motion-pricing': DEFAULT_PRICING_FLOW_PROPS,
};

export const PRICING_FLOW_FIELD_SCHEMA: readonly BrandMotionFieldSchema[] = [
  { key: 'hookHeadline', label: 'Hook Headline (Babak 1)', type: 'textarea', group: 'hook', placeholder: 'Bikin hadiah website di TRUELOVE? Mulai Rp15 ribuan.' },
  { key: 'customSlug', label: 'Link Preview Website Siap (Babak 2)', type: 'text', group: 'hook', placeholder: 'truelove.id/w/nadia-2tahun' },
  { key: 'audioUrl', label: 'Musik Latar Opsional (URL HTTP / assets/...)', type: 'audio', group: 'hook', placeholder: 'Kosongkan jika tanpa musik latar, atau isi assets/bgm.mp3' },

  { key: 'pkgBasicName', label: 'Paket 1 · Nama', type: 'text', group: 'story', placeholder: 'Template' },
  { key: 'pkgBasicPrice', label: 'Paket 1 · Harga', type: 'text', group: 'story', placeholder: 'Rp15.000' },
  { key: 'pkgBasicMeta', label: 'Paket 1 · Deskripsi', type: 'text', group: 'story', placeholder: 'Aktif 2 bulan · Custom nama + foto' },
  { key: 'pkgTextName', label: 'Paket 2 · Nama', type: 'text', group: 'story', placeholder: 'Template + Teks' },
  { key: 'pkgTextPrice', label: 'Paket 2 · Harga', type: 'text', group: 'story', placeholder: 'Rp25.000' },
  { key: 'pkgTextMeta', label: 'Paket 2 · Deskripsi', type: 'text', group: 'story', placeholder: 'Aktif 2 bulan · Nama + foto + custom teks' },
  { key: 'pkgMusicName', label: 'Paket 3 · Nama', type: 'text', group: 'story', placeholder: 'Template + Music' },
  { key: 'pkgMusicPrice', label: 'Paket 3 · Harga', type: 'text', group: 'story', placeholder: 'Rp25.000' },
  { key: 'pkgMusicMeta', label: 'Paket 3 · Deskripsi', type: 'text', group: 'story', placeholder: 'Aktif 2 bulan · Nama + foto + 1 musik' },

  { key: 'pkgMurahName', label: 'Paket 4 (Best Seller) · Nama', type: 'text', group: 'reactions', placeholder: 'Paket Murah' },
  { key: 'pkgMurahPrice', label: 'Paket 4 (Best Seller) · Harga', type: 'text', group: 'reactions', placeholder: 'Rp30.000' },
  { key: 'pkgMurahMeta', label: 'Paket 4 (Best Seller) · Deskripsi', type: 'text', group: 'reactions', placeholder: 'Aktif 6 bulan · Nama + foto + custom teks + 1 musik' },
  { key: 'pkgEffortName', label: 'Paket 5 (VIP All-In) · Nama', type: 'text', group: 'reactions', placeholder: 'Paket Effort' },
  { key: 'pkgEffortPrice', label: 'Paket 5 (VIP All-In) · Harga', type: 'text', group: 'reactions', placeholder: 'Rp99.000' },
  { key: 'pkgEffortMeta', label: 'Paket 5 (VIP All-In) · Deskripsi', type: 'textarea', group: 'reactions', placeholder: 'Semua fitur + custom theme, custom copy, custom music, & penyesuaian layout/interaksi' },
  { key: 'addonLabel', label: 'Add-on Premium · Label', type: 'text', group: 'reactions', placeholder: 'Add-on Desain Premium: +Rp20.000' },
  { key: 'addonDesc', label: 'Add-on Premium · Keterangan', type: 'text', group: 'reactions', placeholder: 'Berlaku untuk semua template dengan tier Premium' },

  { key: 'ctaHeadline', label: 'CTA Headline (Babak 4)', type: 'textarea', group: 'cta', placeholder: 'Pilih paketmu sekarang dan buat dia terharu.' },
  { key: 'ctaSubtext', label: 'CTA Pill Subtext', type: 'text', group: 'cta', placeholder: 'Order cepat via WhatsApp • truelove.id' },
];

export interface BrandMotionFieldSchema {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'image' | 'audio';
  group: 'hook' | 'story' | 'media' | 'reactions' | 'cta';
  placeholder: string;
}

export const RAW_TO_LUXURY_FIELD_SCHEMA: readonly BrandMotionFieldSchema[] = [
  { key: 'hookHeadline', label: 'Hook Headline (Babak 1)', type: 'textarea', group: 'hook', placeholder: 'Nggak bisa koding? Tetap bisa kasih hadiah mewah.' },
  { key: 'rawNoteSnippet', label: 'Cuplikan Kartu Notes (Babak 1)', type: 'textarea', group: 'hook', placeholder: 'Ketemu pertama kali di kopi sudut kota, 2 tahun lalu...' },

  { key: 'customSlug', label: 'Custom Slug Browser Bar (Babak 3 & 4)', type: 'text', group: 'story', placeholder: 'truelove.id/w/nadia-2tahun' },
  { key: 'websiteTitle', label: 'Judul Website Romantis (Babak 3)', type: 'text', group: 'story', placeholder: 'Dua Tahun Bersamamu' },
  { key: 'milestoneBadge', label: 'Lencana Milestone (Babak 3)', type: 'text', group: 'story', placeholder: '730 Hari Bersama' },
  { key: 'letterQuote', label: 'Kartu Surat Romantis (Babak 3)', type: 'textarea', group: 'story', placeholder: 'Terima kasih sudah selalu ada di setiap tawa dan lelahku…' },
  { key: 'songTitle', label: 'Lagu Favorit (Kartu Babak 1 & LuxuryMusicPill)', type: 'text', group: 'story', placeholder: 'Nadhif Basalamah - Penjaga Hati' },
  { key: 'audioUrl', label: 'Musik Latar Opsional (URL HTTP / assets/...)', type: 'audio', group: 'story', placeholder: 'Kosongkan jika tanpa musik latar, atau isi assets/bgm.mp3' },

  { key: 'photo1', label: 'Foto 1 · IMG_4029.JPG & Polaroid 1 (URL / Upload)', type: 'image', group: 'media', placeholder: 'Kosongkan untuk gradien emas-mawar bawaan' },
  { key: 'photo2', label: 'Foto 2 · IMG_4188.JPG & Polaroid 2 (URL / Upload)', type: 'image', group: 'media', placeholder: 'Kosongkan untuk gradien emas-mawar bawaan' },
  { key: 'photo3', label: 'Foto 3 · Polaroid Galeri 3 (URL / Upload)', type: 'image', group: 'media', placeholder: 'Kosongkan untuk gradien emas-mawar bawaan' },

  { key: 'ctaHeadline', label: 'CTA Headline (Babak 4)', type: 'textarea', group: 'cta', placeholder: 'Kirim foto & ceritamu hari ini, jadi dalam hitungan jam.' },
  { key: 'ctaSubtext', label: 'CTA Pill Subtext', type: 'text', group: 'cta', placeholder: 'Pesan sekarang via WhatsApp • truelove.id' },
];

export const MIDNIGHT_VOW_FIELD_SCHEMA: readonly BrandMotionFieldSchema[] = [
  { key: 'senderName', label: 'Nama Pengirim (WA)', type: 'text', group: 'hook', placeholder: 'Dimas' },
  { key: 'recipientName', label: 'Nama Penerima', type: 'text', group: 'hook', placeholder: 'Nadia' },
  { key: 'customSlug', label: 'Custom Slug Preview', type: 'text', group: 'hook', placeholder: 'truelove.id/w/dimas-nadia' },
  { key: 'notifMessage', label: 'Pesan Notifikasi 23:59', type: 'text', group: 'hook', placeholder: 'Aku bikin sesuatu khusus buat kamu…' },
  { key: 'hookHeadline', label: 'Hook Headline (Babak 1)', type: 'textarea', group: 'hook', placeholder: 'Satu link yang bikin dia nggak bisa tidur.' },

  { key: 'letterQuote', label: 'Kutipan Surat Romantis (Babak 2)', type: 'textarea', group: 'story', placeholder: 'Terima kasih sudah jadi rumah paling hangat…' },
  { key: 'milestoneBadge', label: 'Lencana Milestone (Babak 3)', type: 'text', group: 'story', placeholder: '730 Hari Bersama' },
  { key: 'songTitle', label: 'Judul Lagu (LuxuryMusicPill)', type: 'text', group: 'story', placeholder: 'Penjaga Hati — Nadhif Basalamah' },
  { key: 'audioUrl', label: 'Audio Opsional (URL HTTP / assets/...)', type: 'audio', group: 'story', placeholder: 'Kosongkan jika tanpa audio, atau isi assets/bgm.mp3' },

  { key: 'photo1', label: 'Foto Polaroid 1 (URL / Upload)', type: 'image', group: 'media', placeholder: 'Kosongkan untuk ilustrasi mewah bawaan' },
  { key: 'photo2', label: 'Foto Polaroid 2 (URL / Upload)', type: 'image', group: 'media', placeholder: 'Kosongkan untuk ilustrasi mewah bawaan' },
  { key: 'photo3', label: 'Foto Polaroid 3 (URL / Upload)', type: 'image', group: 'media', placeholder: 'Kosongkan untuk ilustrasi mewah bawaan' },

  { key: 'replyBubble1', label: 'Balasan WA 1 (Frame 465)', type: 'text', group: 'reactions', placeholder: 'Ya ampun kamu bikin ini sendiri?? 😭🤍' },
  { key: 'replyBubble2', label: 'Balasan WA 2 (Frame 515)', type: 'text', group: 'reactions', placeholder: 'Lagunya pas banget, aku sampai baca ulang…' },
  { key: 'replyBubble3', label: 'Balasan WA 3 (Frame 565)', type: 'text', group: 'reactions', placeholder: 'Ini kado paling niat yang pernah aku terima 🥹✨' },

  { key: 'ctaHeadline', label: 'CTA Headline (Babak 4)', type: 'textarea', group: 'cta', placeholder: 'Cukup kirim foto & cerita, kami rakit jadi kenangan.' },
  { key: 'ctaSubtext', label: 'CTA Pill Subtext', type: 'text', group: 'cta', placeholder: 'Terima beres dalam hitungan jam • truelove.id' },
];

export interface VideoCompositionRegistryItem {
  id: TemplateShowcaseStyleId | BrandMotionPresetId;
  compositionId: string;
  category: VideoCompositionCategory;
  label: string;
  shortTitle: string;
  description: string;
  aspectRatio: '9:16';
  durationInFrames?: number;
  fps?: number;
  badge: string;
  status: 'ready' | 'foundation';
  motionComponents?: readonly string[];
  fields?: readonly BrandMotionFieldSchema[];
  voPrefix?: string;
  voActFrames?: readonly [number, number, number, number];
  voActLabels?: readonly [string, string, string, string];
  groupTitles?: Partial<Record<'hook' | 'story' | 'media' | 'reactions' | 'cta', string>>;
}

export const VIDEO_CATEGORY_TABS: readonly {
  id: VideoCompositionCategory;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'template-showcase',
    label: 'Katalog Template',
    subtitle: '6 layout demo template produk TRUELOVE',
  },
  {
    id: 'brand-motion',
    label: 'Brand Motion Ads',
    subtitle: 'Video iklan mewah pemasaran TRUELOVE (9:16)',
  },
];

export const VIDEO_COMPOSITION_REGISTRY: readonly VideoCompositionRegistryItem[] = [
  // === KATEGORI 1: KATALOG TEMPLATE ('template-showcase') — 6 komposisi aktif ===
  {
    id: 'fullbleed-instant',
    compositionId: 'TrueloveShowcase',
    category: 'template-showcase',
    label: 'Full-Bleed Instant (Langsung Demo HP Penuh — Rekomendasi TikTok)',
    shortTitle: 'Full-Bleed Instant',
    description: 'Langsung demo HP edge-to-edge sejak frame 0 + hook raksasa + floating pills + CTA overlay.',
    aspectRatio: '9:16',
    badge: 'Rekomendasi',
    status: 'ready',
  },
  {
    id: 'bento-camera-pan',
    compositionId: 'TrueloveShowcase',
    category: 'template-showcase',
    label: 'Bento Camera Pan (Kolase Majalah + Gerak Kamera)',
    shortTitle: 'Bento Camera Pan',
    description: 'Kanvas bento 1600×2600 (4 zona terhubung) dengan gerak kamera virtual pan & zoom.',
    aspectRatio: '9:16',
    badge: 'Bento 4-Zona',
    status: 'ready',
  },
  {
    id: 'story-chat-reaction',
    compositionId: 'TrueloveShowcase',
    category: 'template-showcase',
    label: 'Story Chat Reaction (Alur Chat + Balasan Reaksi)',
    shortTitle: 'Story Chat Reaction',
    description: 'Chat interaktif + tap link → demo penuh → balasan chat reaksi emosional kiri-kanan.',
    aspectRatio: '9:16',
    badge: 'POV Chat',
    status: 'ready',
  },
  {
    id: 'classic-4step',
    compositionId: 'TrueloveShowcase',
    category: 'template-showcase',
    label: 'Classic 4-Step (Pembuka → HP Tengah → 3 Kartu → CTA)',
    shortTitle: 'Classic 4-Step',
    description: 'Struktur 4 babak klasik dengan tirai/bintang/surat/polaroid, mockup HP tengah, dan 3 kartu.',
    aspectRatio: '9:16',
    badge: 'Klasik',
    status: 'ready',
  },
  {
    id: 'product-tilt',
    compositionId: 'TrueloveShowcase',
    category: 'template-showcase',
    label: 'Product Launch Tilt (Perspektif 3D + Split Kiri-Kanan)',
    shortTitle: 'Product Tilt 3D',
    description: 'Editorial wipe + HP perspektif 3D tilt → split kiri-kanan + CTA glow.',
    aspectRatio: '9:16',
    badge: '3D Tilt',
    status: 'ready',
  },
  {
    id: 'kinetic-split',
    compositionId: 'TrueloveShowcase',
    category: 'template-showcase',
    label: 'Kinetic Split-Screen (Tipografi Cepat + Split Atas-Bawah)',
    shortTitle: 'Kinetic Split',
    description: 'Tipografi kinetik cepat + split atas-bawah dengan progress bar & kartu angka 01–03.',
    aspectRatio: '9:16',
    badge: 'Kinetik',
    status: 'ready',
  },

  // === KATEGORI 2: BRAND MOTION ADS ('brand-motion') ===
  {
    id: 'brand-motion-pov-wa',
    compositionId: 'brand-motion-pov-wa',
    category: 'brand-motion',
    label: 'Brand Motion 01: Midnight Vow POV (28s · 840f @ 30fps)',
    shortTitle: 'Brand Motion 01: Midnight Vow POV',
    description:
      '4 babak sinematik (840 frames): Lock-screen 23:59 WA + tap → segel amplop velvet, musik & 3 polaroid → 3 balasan pasangan → Brand Lockup TRUELOVE shimmer.',
    aspectRatio: '9:16',
    durationInFrames: 840,
    fps: 30,
    badge: '28s · Siap Render',
    status: 'ready',
    motionComponents: [
      'PhoneStage25D',
      'TapRippleCursor',
      'KineticHeadline',
      'WhatsAppNotifCard',
      'FloatingChatBubble',
      'LuxuryMusicPill',
    ],
    fields: MIDNIGHT_VOW_FIELD_SCHEMA,
    voPrefix: 'pov-wa',
    voActFrames: [12, 174, 435, 654],
    voActLabels: [
      'Frame 12 · Babak 1 (Hook 23:59)',
      'Frame 174 · Babak 2 (Surat & Polaroid)',
      'Frame 435 · Babak 3 (Reaksi Chat)',
      'Frame 654 · Babak 4 (Brand & CTA)',
    ],
    groupTitles: {
      hook: 'Babak 1 (0–165f) · Lock-Screen 23:59 & Hook',
      story: 'Babak 2 (150–435f) · Surat Velvet, Milestone & Musik',
      media: 'Babak 2 · 3 Foto Polaroid (URL / Pilih Aset / Upload)',
      reactions: 'Babak 3 (420–660f) · 3 Balasan Chat Pasangan',
      cta: 'Babak 4 (645–840f) · Brand Lockup TRUELOVE & CTA',
    },
  },
  {
    id: 'brand-motion-transform',
    compositionId: 'brand-motion-transform',
    category: 'brand-motion',
    label: 'Brand Motion 02: Raw to Luxury Morph (28s · 840f @ 30fps)',
    shortTitle: 'Brand Motion 02: Raw to Luxury Morph',
    description:
      '4 babak transformasi (840 frames): 4 kartu bahan mentah sehari-hari → Golden Portal Morph & flash bloom → Website mewah interaktif di PhoneStage25D → Brand Lockup TRUELOVE.',
    aspectRatio: '9:16',
    durationInFrames: 840,
    fps: 30,
    badge: '28s · Siap Render',
    status: 'ready',
    motionComponents: [
      'PhoneStage25D',
      'TapRippleCursor',
      'KineticHeadline',
      'LuxuryMusicPill',
    ],
    fields: RAW_TO_LUXURY_FIELD_SCHEMA,
    voPrefix: 'transform',
    voActFrames: [12, 195, 390, 645],
    voActLabels: [
      'Frame 12 · Babak 1 (Bahan Mentah)',
      'Frame 195 · Babak 2 (Golden Portal Morph)',
      'Frame 390 · Babak 3 (Website Mewah Jadi)',
      'Frame 645 · Babak 4 (Brand & CTA)',
    ],
    groupTitles: {
      hook: 'Babak 1 (0–180f) · Hook & Catatan Bahan Mentah',
      story: 'Babak 3 (360–645f) · Website Mewah, Lagu & Musik Latar',
      media: 'Babak 1 & 3 · 3 Foto Galeri & Polaroid (URL / Pilih Aset / Upload)',
      cta: 'Babak 4 (630–840f) · Brand Lockup TRUELOVE & CTA',
    },
  },
  {
    id: 'brand-motion-pricing',
    compositionId: 'brand-motion-pricing',
    category: 'brand-motion',
    label: 'Brand Motion 03: 3 Langkah & Daftar Harga (35s · 1050f @ 30fps)',
    shortTitle: 'Brand Motion 03: 3 Langkah & Daftar Harga',
    description:
      '4 babak edukasi & konversi (1050 frames): Ringkasan 3 langkah → Simulasi order di HP 2.5D → Showcase 5 paket resmi (Rp15rb–Rp99rb) & Add-on +Rp20rb → Brand Lockup TRUELOVE.',
    aspectRatio: '9:16',
    durationInFrames: 1050,
    fps: 30,
    badge: '35s · Siap Render',
    status: 'ready',
    motionComponents: [
      'PhoneStage25D',
      'TapRippleCursor',
      'KineticHeadline',
      'LuxuryMusicPill',
      'SfxCue',
      'EditorialCaptionBar',
    ],
    fields: PRICING_FLOW_FIELD_SCHEMA,
    voPrefix: 'pricing',
    voActFrames: [12, 165, 435, 875],
    voActLabels: [
      'Frame 12 · Babak 1 (Hook 3 Langkah)',
      'Frame 165 · Babak 2 (Simulasi Order HP)',
      'Frame 435 · Babak 3 (5 Paket & Add-on)',
      'Frame 875 · Babak 4 (Brand & CTA)',
    ],
    groupTitles: {
      hook: 'Babak 1 & 2 · Hook, Link Preview & Musik Latar',
      story: 'Babak 3A · Paket Basic s.d. Template + Music (Rp15rb–Rp25rb)',
      reactions: 'Babak 3A/3B · Paket Murah (Best Seller), Paket Effort VIP & Add-on',
      cta: 'Babak 4 (865–1050f) · Brand Lockup TRUELOVE & CTA',
    },
  },
];

export const TEMPLATE_SHOWCASE_COMPOSITIONS = VIDEO_COMPOSITION_REGISTRY.filter(
  (item): item is VideoCompositionRegistryItem & { id: TemplateShowcaseStyleId } =>
    item.category === 'template-showcase',
);

export const BRAND_MOTION_COMPOSITIONS = VIDEO_COMPOSITION_REGISTRY.filter(
  (item): item is VideoCompositionRegistryItem & { id: BrandMotionPresetId } =>
    item.category === 'brand-motion',
);

export interface OrganicFoleySpec {
  key:
    | 'phone-vibrate'
    | 'notif-chime'
    | 'tap-click'
    | 'paper-envelope'
    | 'camera-shutter'
    | 'pop-card'
    | 'whoosh-transition'
    | 'bass-drop-shimmer';
  label: string;
  usage: string;
}

export const ORGANIC_FOLEY_CATALOG: readonly OrganicFoleySpec[] = [
  { key: 'phone-vibrate', label: 'phone-vibrate.mp3', usage: 'Getaran HP di meja saat WA 23:59 masuk' },
  { key: 'notif-chime', label: 'notif-chime.mp3', usage: 'Lonceng hangat notifikasi WhatsApp' },
  { key: 'tap-click', label: 'tap-click.mp3', usage: 'Sentuhan jari TapRippleCursor pada layar/tombol' },
  { key: 'paper-envelope', label: 'paper-envelope.mp3', usage: 'Desis kertas lembut saat segel amplop dibuka' },
  { key: 'camera-shutter', label: 'camera-shutter.mp3', usage: 'Jepretan mekanis polaroid & tap galeri HP' },
  { key: 'pop-card', label: 'pop-card.mp3', usage: 'Pop kartu bahan mentah, bubble chat, & pill keunggulan' },
  { key: 'whoosh-transition', label: 'whoosh-transition.mp3', usage: 'Transisi kamera & tarikan Golden Portal' },
  { key: 'bass-drop-shimmer', label: 'bass-drop-shimmer.mp3', usage: 'Sub-bass + shimmer amplop, portal morph, & logo TRUELOVE' },
];

export const MOTION_LIBRARY_COMPONENTS: readonly {
  file: string;
  name: string;
  summary: string;
}[] = [
  {
    file: 'video-studio/src/remotion/motion/PhoneStage25D.tsx',
    name: 'PhoneStage25D',
    summary: 'Mockup HP bezel tipis 2.5D (rotasi X/Y dinamis, pantulan kaca diagonal, bayangan lembut)',
  },
  {
    file: 'video-studio/src/remotion/motion/TapRippleCursor.tsx',
    name: 'TapRippleCursor',
    summary: 'Kursor sentuhan spring(), efek tekan skala, & ripple lingkaran emas/putih',
  },
  {
    file: 'video-studio/src/remotion/motion/KineticHeadline.tsx',
    name: 'KineticHeadline',
    summary: 'Tipografi besar editorial dengan masked slide-up bertahap per baris/kata',
  },
  {
    file: 'video-studio/src/remotion/motion/WhatsAppNotifCard.tsx',
    name: 'WhatsAppNotifCard + FloatingChatBubble',
    summary: 'Kartu notifikasi lock-screen 23:59 (preview truelove.id/w/...) & bubble balasan pegas',
  },
  {
    file: 'video-studio/src/remotion/motion/LuxuryMusicPill.tsx',
    name: 'LuxuryMusicPill',
    summary: 'Pemutar musik mini glassmorphism dengan visualizer bar animasi & judul kustom',
  },
];
