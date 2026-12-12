import { SimpleMissionItem } from '../../components/ui/MissionPanelCard';
import { PredictionSpec } from '../../data/predictions';

export type WaveViewMode = 'transversal' | 'longitudinal';
export type WaveMedium = 'udara' | 'tali';

export const MEDIUM_SPEED_MPS: Record<WaveMedium, number> = {
  udara: 340,
  tali: 120,
};

export interface WaveState {
  freqHz: number; // 100..680
  amplitudePx: number; // 15..80
  medium: WaveMedium;
  viewMode: WaveViewMode;
}

export interface WaveMetrics {
  speedMps: number;
  wavelengthM: number;
  periodMs: number;
}

export function calculateWaveMetrics(state: WaveState): WaveMetrics {
  const speedMps = MEDIUM_SPEED_MPS[state.medium];
  const wavelengthM = speedMps / Math.max(1, state.freqHz);
  const periodMs = 1000 / Math.max(1, state.freqHz);
  return { speedMps, wavelengthM, periodMs };
}

export interface WaveMission extends SimpleMissionItem {
  hint: string;
  explanation: string;
  prediction?: PredictionSpec & { answer: string };
  initialState: WaveState;
  targetFreqHz: number;
  targetAmplitudePx: number;
  checkWin: (state: WaveState) => boolean;
}

export const WAVE_MISSIONS: WaveMission[] = [
  {
    id: 'gb-m1',
    level: 1,
    title: 'Nada Lebih Tinggi Tanpa Lebih Keras',
    instruction:
      'Naikkan frekuensi agar nada menjadi lebih tinggi (minimal 360 Hz), tetapi jaga amplitudo tetap di kisaran 40 px agar tidak lebih keras!',
    hint: 'Geser slider Frekuensi ke kanan (>= 360 Hz) dan biarkan Amplitudo tetap 40 px.',
    explanation:
      'Tinggi-rendah nada bunyi ditentukan oleh frekuensi (f), sedangkan keras-lemahnya ditentukan oleh amplitudo (A).',
    initialState: {
      freqHz: 200,
      amplitudePx: 40,
      medium: 'udara',
      viewMode: 'transversal',
    },
    targetFreqHz: 400,
    targetAmplitudePx: 40,
    checkWin: (s) => s.freqHz >= 360 && Math.abs(s.amplitudePx - 40) <= 6,
  },
  {
    id: 'gb-m2',
    level: 2,
    title: 'Perbesar Amplitudo Tanpa Ubah Nada',
    instruction:
      'Buat bunyi terdengar lebih keras (Amplitudo >= 65 px) sambil mempertahankan frekuensi nada tetap di sekitar 250 Hz!',
    hint: 'Geser slider Amplitudo hingga >= 65 px dan jaga Frekuensi di sekitar 250 Hz.',
    explanation:
      'Amplitudo yang lebih besar membawa energi getaran lebih besar sehingga bunyi lebih nyaring, tanpa mengubah frekuensi nadanya.',
    prediction: {
      question: 'Jika amplitudo diperbesar saat frekuensi tetap, bunyi menjadi?',
      options: ['Lebih Nyaring', 'Tetap', 'Lebih Pelan'],
      answer: 'Lebih Nyaring',
    },
    initialState: {
      freqHz: 250,
      amplitudePx: 25,
      medium: 'udara',
      viewMode: 'transversal',
    },
    targetFreqHz: 250,
    targetAmplitudePx: 70,
    checkWin: (s) => s.amplitudePx >= 65 && Math.abs(s.freqHz - 250) <= 15,
  },
  {
    id: 'gb-m3',
    level: 3,
    title: 'Cocokkan Panjang Gelombang λ = 1,00 m',
    instruction:
      'Dengan cepat rambat udara v = 340 m/s, atur frekuensi dan amplitudo agar gelombangmu tepat berimpit dengan gelombang target (λ = 1,00 m, A = 50 px)!',
    hint: 'Dari rumus λ = v / f -> f = 340 / 1,00 = 340 Hz, dan setel Amplitudo = 50 px.',
    explanation:
      'Karena λ = v / f, pada medium udara (v = 340 m/s) panjang gelombang 1,00 meter dihasilkan tepat pada frekuensi 340 Hz!',
    initialState: {
      freqHz: 180,
      amplitudePx: 30,
      medium: 'udara',
      viewMode: 'transversal',
    },
    targetFreqHz: 340,
    targetAmplitudePx: 50,
    checkWin: (s) =>
      s.medium === 'udara' &&
      Math.abs(s.freqHz - 340) <= 15 &&
      Math.abs(s.amplitudePx - 50) <= 6,
  },
];
