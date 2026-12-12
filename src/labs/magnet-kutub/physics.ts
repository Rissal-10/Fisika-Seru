import { PredictionSpec } from '../../data/predictions';

export interface MagnetTestItem {
  id: string;
  label: string;
  materialNote: string;
  isMagnetic: boolean;
}

export const MAGNET_TEST_ITEMS: MagnetTestItem[] = [
  { id: 'klip', label: 'Klip Besi', materialNote: 'Besi', isMagnetic: true },
  { id: 'sendok', label: 'Sendok Kayu', materialNote: 'Kayu', isMagnetic: false },
  { id: 'koin', label: 'Koin Aluminium', materialNote: 'Aluminium', isMagnetic: false },
  { id: 'paku', label: 'Paku Baja', materialNote: 'Baja', isMagnetic: true },
  { id: 'botol', label: 'Botol Plastik', materialNote: 'Plastik', isMagnetic: false },
];

export type Pole = 'U' | 'S';

export interface CarTrackSimulation {
  magnetPoleFacingCar: Pole;
  carRearPole: Pole;
  forceDirection: 'repel' | 'attract';
  accelerationMps2: number;
}

export function evaluateCarMagnetForce(
  magnetPoleFacingCar: Pole,
  carRearPole: Pole,
  distanceM: number,
): CarTrackSimulation {
  const samePole = magnetPoleFacingCar === carRearPole;
  const safeDist = Math.max(0.25, distanceM);
  const magnitude = Math.min(8, 1.4 / (safeDist * safeDist));
  return {
    magnetPoleFacingCar,
    carRearPole,
    forceDirection: samePole ? 'repel' : 'attract',
    accelerationMps2: samePole ? magnitude : -magnitude * 0.8,
  };
}

export interface MagnetMission {
  id: string;
  level: number;
  title: string;
  instruction: string;
  hint: string;
  explanation: string;
  prediction?: PredictionSpec & { answer: string };
  subActivity: 'pilah' | 'mobil';
  requiredMagnetPole?: Pole;
  requiredCarPole?: Pole;
  requireFieldLines?: boolean;
}

export const MAGNET_MISSIONS: MagnetMission[] = [
  {
    id: 'mg-m1',
    level: 1,
    title: 'Misi 1: Pemburu Benda Magnetis',
    instruction:
      'Uji kelima benda dan pilah dengan benar mana yang ditarik magnet dan mana yang tidak (perhatikan bahan Koin Aluminium!).',
    hint: 'Benda dari besi dan baja bersifat magnetis. Kayu, plastik, serta logam aluminium tidak ditarik magnet.',
    explanation:
      'Magnet hanya menarik kuat benda feromagnetik seperti besi dan baja. Tidak semua logam bersifat magnetis—koin aluminium tidak menempel pada magnet!',
    prediction: {
      question: 'Apakah Koin Aluminium ditarik oleh magnet?',
      options: ['Ditarik', 'Diam (Non-magnetis)'],
      answer: 'Diam (Non-magnetis)',
    },
    subActivity: 'pilah',
  },
  {
    id: 'mg-m2',
    level: 2,
    title: 'Misi 2: Tolakan Kutub Dorong Mobil',
    instruction:
      'Mobil berhadapan dengan kutub U. Balik kutub magnet pendorong agar terjadi tolakan kutub sejenis dan mobil mencapai finis!',
    hint: 'Kutub sejenis (U bertemu U) saling tolak-menolak. Pastikan magnet pendorong menghadap U lalu tekan Dorong Mobil!',
    explanation:
      'Dua kutub magnet yang sejenis (Utara–Utara atau Selatan–Selatan) saling tolak-menolak, menghasilkan gaya dorong tanpa sentuhan!',
    prediction: {
      question: 'Jika kutub sejenis (U bertemu U) berhadapan, mobil akan?',
      options: ['Ditarik', 'Ditolak'],
      answer: 'Ditolak',
    },
    subActivity: 'mobil',
    requiredCarPole: 'U',
  },
  {
    id: 'mg-m3',
    level: 3,
    title: 'Misi 3: Medan Magnet Selatan-Selatan',
    instruction:
      'Nyalakan Garis Medan Magnet, ubah kutub belakang mobil dan magnet pendorong menjadi S–S, lalu dorong hingga finis!',
    hint: 'Aktifkan checkbox Garis Medan Magnet, atur kedua kutub ke S, lalu tekan Dorong Mobil!',
    explanation:
      'Garis medan magnet keluar dari kutub Utara (U) menuju Selatan (S). Ketika S bertemu S, medan magnet saling menekan sehingga mobil meluncur ke finis.',
    prediction: {
      question: 'Jika kutub sejenis (S bertemu S) berhadapan, mobil akan?',
      options: ['Ditarik', 'Ditolak'],
      answer: 'Ditolak',
    },
    subActivity: 'mobil',
    requiredCarPole: 'S',
    requiredMagnetPole: 'S',
    requireFieldLines: true,
  },
];
