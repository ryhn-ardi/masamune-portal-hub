export type AppCategory = 'Utilitas' | 'Edukasi' | 'Eksperimen' | (string & {});

export type AppIconKey =
  | 'terminal'
  | 'qr'
  | 'atom'
  | 'languages'
  | 'waves'
  | 'layers'
  | 'cpu'
  | 'compass';

export interface PortalApp {
  id: string;
  code: string;
  name: string;
  category: AppCategory;
  description: string;
  url: string;
  icon: AppIconKey;
}

export interface PortalIdentity {
  brandName: string;
  brandCode: string;
  tagline: string;
  domain: string;
  version: string;
  copyrightName: string;
  socials: {
    github: string;
    instagram: string;
    email: string;
  };
}

/**
 * Konfigurasi Identitas Utama Portal
 * Ubah properti di bawah ini sesuai nama brand, domain, dan profil Anda.
 */
export const PORTAL_IDENTITY: PortalIdentity = {
  brandName: 'MASAMUNE.LAB',
  brandCode: 'HUB // 00',
  tagline: 'Kumpulan web tools, aplikasi utilitas, dan eksperimen digital interaktif.',
  domain: 'https://masamune.dev',
  version: 'SYS v2.4.0',
  copyrightName: 'MASAMUNE.LAB',
  socials: {
    github: 'https://github.com',
    instagram: 'https://instagram.com',
    email: 'mailto:reyhan.masamune@gmail.com',
  },
};

/**
 * Daftar Koleksi Web Apps & Tools
 * Tambahkan objek baru ke dalam array ini untuk langsung menampilkannya di grid & filter kategori.
 */
export const PORTAL_APPS: PortalApp[] = [
  {
    id: 'json-regex-lab',
    code: 'SYS // 01',
    name: 'JSON & Regex Forge',
    category: 'Utilitas',
    description:
      'Formatter JSON instan, validator skema, serta penguji ekspresi reguler real-time langsung di browser.',
    url: 'https://regex.masamune.dev',
    icon: 'terminal',
  },
  {
    id: 'qr-vector-studio',
    code: 'SYS // 02',
    name: 'QR & Vector Encoder',
    category: 'Utilitas',
    description:
      'Generator QR Code presisi dengan ekspor SVG bersih dan kustomisasi parameter koreksi galat.',
    url: 'https://qr.masamune.dev',
    icon: 'qr',
  },
  {
    id: 'physics-orbit-sim',
    code: 'SYS // 03',
    name: 'Orbital Mechanics Sim',
    category: 'Edukasi',
    description:
      'Simulasi interaktif hukum gravitasi Newton, lintasan elips, dan kecepatan lepas benda langit.',
    url: 'https://orbit.masamune.dev',
    icon: 'atom',
  },
  {
    id: 'kana-kanji-drill',
    code: 'SYS // 04',
    name: 'Kana & Kanji Matrix',
    category: 'Edukasi',
    description:
      'Modul latihan hafalan Hiragana, Katakana, dan Kanji dasar berbasis sistem pengulangan berjarak.',
    url: 'https://kana.masamune.dev',
    icon: 'languages',
  },
  {
    id: 'audio-shader-synth',
    code: 'SYS // 05',
    name: 'WebAudio Shader Synth',
    category: 'Eksperimen',
    description:
      'Eksperimen synthesizer WebAudio API yang dipadukan dengan visualisasi spektrum GLSL secara live.',
    url: 'https://synth.masamune.dev',
    icon: 'waves',
  },
  {
    id: 'clip-path-architect',
    code: 'SYS // 06',
    name: 'HUD Polygon Builder',
    category: 'Eksperimen',
    description:
      'Editor visual interaktif untuk merancang sudut chamfered CSS clip-path dan mengekspor kodenya.',
    url: 'https://polygon.masamune.dev',
    icon: 'layers',
  },
];
