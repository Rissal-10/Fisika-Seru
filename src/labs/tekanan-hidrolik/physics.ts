import { SimpleMissionItem } from '../../components/ui/MissionPanelCard';
import { PredictionSpec } from '../../data/predictions';

export type HydraulicLoadId = 'motor' | 'mobil' | 'gajah';

export interface HydraulicLoad {
  id: HydraulicLoadId;
  name: string;
  weightN: number;
}

export const HYDRAULIC_LOADS: Record<HydraulicLoadId, HydraulicLoad> = {
  motor: { id: 'motor', name: 'Motor', weightN: 2500 },
  mobil: { id: 'mobil', name: 'Mobil', weightN: 10000 },
  gajah: { id: 'gajah', name: 'Gajah', weightN: 20000 },
};

export interface PascalResult {
  f2N: number;
  ratio: number;
  pressureKPa: number;
  lifted: boolean;
}

export function calculatePascal(
  f1N: number,
  a1Cm2: number,
  a2Cm2: number,
  loadN: number,
): PascalResult {
  const safeA1 = Math.max(1, a1Cm2);
  const ratio = a2Cm2 / safeA1;
  const f2N = f1N * ratio;
  const areaM2 = safeA1 / 10000;
  const pressureKPa = f1N / areaM2 / 1000;
  return {
    f2N,
    ratio,
    pressureKPa,
    lifted: f2N >= loadN,
  };
}

export interface HydrostaticResult {
  depthM: number;
  heightAboveFloorM: number;
  pressureKPa: number;
  effluxSpeedMps: number;
  jetRangeM: number;
}

/**
 * Computes hydrostatic pressure P = rho * g * h and Torricelli jet range.
 * For a tank standing on the floor of height H, maximum horizontal jet range
 * occurs at mid-depth h = H / 2: R = 2 * sqrt(h * (H - h)).
 */
export function calculateHydrostatic(
  depthM: number,
  tankHeightM = 4,
  densityKgM3 = 1000,
  g = 10,
): HydrostaticResult {
  const clampedDepth = Math.max(0, Math.min(tankHeightM, depthM));
  const heightAboveFloorM = Math.max(0, tankHeightM - clampedDepth);
  const pressureKPa = (densityKgM3 * g * clampedDepth) / 1000;
  const effluxSpeedMps = Math.sqrt(2 * g * clampedDepth);
  const jetRangeM = 2 * Math.sqrt(clampedDepth * heightAboveFloorM);
  return {
    depthM: clampedDepth,
    heightAboveFloorM,
    pressureKPa,
    effluxSpeedMps,
    jetRangeM,
  };
}

export type HydraulicTab = 'pascal' | 'hidrostatis';

export interface HydraulicState {
  tab: HydraulicTab;
  f1N: number; // 100..1000
  a1Cm2: number; // 5..25
  a2Cm2: number; // 50..400
  loadId: HydraulicLoadId;
  activeSpoutDepthM: 1 | 2 | 3;
  manometerDepthM: number; // 0..4
}

export interface HydraulicMission extends SimpleMissionItem {
  hint: string;
  explanation: string;
  prediction: PredictionSpec & { answer: string };
  initialState: HydraulicState;
  checkWin: (state: HydraulicState) => boolean;
}

export const HYDRAULIC_MISSIONS: HydraulicMission[] = [
  {
    id: 'th-m1',
    level: 1,
    title: 'Angkat Mobil 10.000 N (Rasio 20:1)',
    instruction:
      'Gunakan gaya dorong F1 maksimal 500 N untuk mengangkat Mobil 10.000 N dengan mengatur luas piston A1 dan A2!',
    hint: 'Dengan A1 = 10 cm² dan A2 = 200 cm² (rasio 20:1), F1 = 500 N sudah menghasilkan 10.000 N!',
    explanation:
      'Menurut Hukum Pascal (F1/A1 = F2/A2), memperbesar perbandingan luas piston A2/A1 hingga 20 kali lipat membuat gaya angkat ikut berlipat 20 kali!',
    prediction: {
      question: 'Supaya gaya angkat makin besar, piston besar (A2) harus diapakan?',
      options: ['Diperbesar', 'Diperkecil'],
      answer: 'Diperbesar',
    },
    initialState: {
      tab: 'pascal',
      f1N: 500,
      a1Cm2: 10,
      a2Cm2: 100,
      loadId: 'mobil',
      activeSpoutDepthM: 1,
      manometerDepthM: 2,
    },
    checkWin: (s) => {
      const res = calculatePascal(s.f1N, s.a1Cm2, s.a2Cm2, HYDRAULIC_LOADS.mobil.weightN);
      return s.tab === 'pascal' && s.loadId === 'mobil' && s.f1N <= 500 && res.lifted;
    },
  },
  {
    id: 'th-m2',
    level: 2,
    title: 'Angkat Gajah 20.000 N',
    instruction:
      'Pilih beban Gajah (20.000 N), lalu atur F1, A1, dan A2 agar dongkrak hidrolik sanggup mengangkatnya!',
    hint: 'Pilih beban Gajah, kecilkan A1 atau perbesar A2 hingga F2 >= 20.000 N.',
    explanation:
      'Tekanan diteruskan ke segala arah sama besar dalam fluida tertutup, memungkinkan gaya kecil mengangkat beban raksasa jika luas piston keluaran sangat besar.',
    prediction: {
      question: 'Kalau F1 tetap dan piston kecil (A1) diperkecil, gaya angkat jadi?',
      options: ['Makin Besar', 'Tetap', 'Makin Kecil'],
      answer: 'Makin Besar',
    },
    initialState: {
      tab: 'pascal',
      f1N: 500,
      a1Cm2: 10,
      a2Cm2: 200,
      loadId: 'gajah',
      activeSpoutDepthM: 1,
      manometerDepthM: 2,
    },
    checkWin: (s) => {
      const res = calculatePascal(s.f1N, s.a1Cm2, s.a2Cm2, HYDRAULIC_LOADS.gajah.weightN);
      return s.tab === 'pascal' && s.loadId === 'gajah' && res.lifted;
    },
  },
  {
    id: 'th-m3',
    level: 3,
    title: 'Pancaran Keran Terjauh di Tangki',
    instruction:
      'Pindah ke tab Tangki Keran & Manometer, lalu buka keran yang menghasilkan jarak pancaran terjauh hingga mengenai target 4,0 m!',
    hint: 'Lubang paling bawah tekanannya paling besar, tetapi cepat menyentuh lantai. Coba keran tengah di kedalaman 2 m (setengah tinggi tangki 4 m)!',
    explanation:
      'Tekanan hidrostatis (P = ρ·g·h) terbesar memang di dasar, tetapi jarak pancaran terjauh (R = 2√(h·(H−h))) tercapai tepat di setengah tinggi air!',
    prediction: {
      question: 'Lubang mana yang memancar paling jauh?',
      options: ['Lubang Atas (1 m)', 'Lubang Tengah (2 m)', 'Lubang Bawah (3 m)'],
      answer: 'Lubang Tengah (2 m)',
    },
    initialState: {
      tab: 'hidrostatis',
      f1N: 500,
      a1Cm2: 10,
      a2Cm2: 200,
      loadId: 'mobil',
      activeSpoutDepthM: 1,
      manometerDepthM: 1,
    },
    checkWin: (s) => s.tab === 'hidrostatis' && s.activeSpoutDepthM === 2,
  },
];
