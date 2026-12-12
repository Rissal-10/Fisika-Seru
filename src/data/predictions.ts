import { ModuleId } from '../types/lab';

export interface PredictionSpec {
  question: string;
  options: string[];
}

export interface PredictionComparison {
  guess: string;
  actual: string;
  matched: boolean;
  message: string;
}

export const MODULE_PREDICTIONS: Record<ModuleId, PredictionSpec> = {
  'jungkat-jungkit': {
    question: 'Papan miring ke kiri, ke kanan, atau seimbang?',
    options: ['Miring ke Kiri', 'Seimbang (0°)', 'Miring ke Kanan'],
  },
  'terapung-tenggelam': {
    question: 'Benda target ini akan terapung atau tenggelam?',
    options: ['Terapung', 'Tenggelam'],
  },
  'rangkaian-listrik': {
    question: 'Lampu mana yang akan menyala?',
    options: ['Semua Menyala', 'Sebagian Menyala', 'Semua Padam'],
  },
  'sinar-cermin': {
    question: 'Sinar akan mengenai kristal atau meleset?',
    options: ['Mengenai Kristal', 'Meleset / Terhalang'],
  },
  'magnet-kutub': {
    question: 'Benda atau mobil ini ditarik, ditolak, atau diam?',
    options: ['Ditarik', 'Ditolak', 'Diam (Non-magnetis)'],
  },
  'roller-coaster': {
    question: 'Kereta sampai finis atau tidak?',
    options: ['Sampai Finis', 'Berhenti Sebelum Finis'],
  },
  'tarik-tambang': {
    question: 'Gerobak bergerak ke mana?',
    options: ['Ke Kiri', 'Diam (Resultan 0 N)', 'Ke Kanan'],
  },
  'gelombang-bunyi': {
    question: 'Jika frekuensi naik, panjang gelombang jadi bagaimana?',
    options: ['Makin Pendek', 'Tetap', 'Makin Panjang'],
  },
  'kompor-wujud-zat': {
    question: 'Suhu naik terus atau berhenti sebentar saat berubah wujud?',
    options: ['Berhenti Sebentar (0 °C / 100 °C)', 'Naik Terus Tanpa Henti'],
  },
  'tekanan-hidrolik': {
    question: 'Lubang mana yang memancar paling jauh?',
    options: ['Lubang Atas (1 m)', 'Lubang Tengah (2 m)', 'Lubang Bawah (3 m)'],
  },
};

export function comparePrediction(
  guess: string | null | undefined,
  actual: string | null | undefined,
): PredictionComparison | null {
  if (!guess || !actual) return null;
  const matched = guess === actual;
  return {
    guess,
    actual,
    matched,
    message: matched
      ? `Tebakanmu tepat: "${actual}"!`
      : `Tebakanmu "${guess}", hasil sebenarnya "${actual}" (tidak mengurangi bintang).`,
  };
}
