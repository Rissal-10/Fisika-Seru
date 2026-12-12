import { SimpleMissionItem } from '../../components/ui/MissionPanelCard';

export const CART_MASS_KG = 50;
export type PullerForceN = 50 | 100 | 150;

export interface TugEvaluation {
  leftForceN: number;
  rightForceN: number;
  netForceN: number; // positive = right, negative = left
  accelerationMps2: number;
  direction: 'left' | 'right' | 'balanced';
}

export function computeTugOfWar(
  leftForces: PullerForceN[],
  rightForces: PullerForceN[],
): TugEvaluation {
  const leftForceN = leftForces.reduce((acc, f) => acc + f, 0);
  const rightForceN = rightForces.reduce((acc, f) => acc + f, 0);
  const netForceN = rightForceN - leftForceN;
  const accelerationMps2 = netForceN / CART_MASS_KG;
  const direction =
    netForceN > 0 ? 'right' : netForceN < 0 ? 'left' : 'balanced';

  return {
    leftForceN,
    rightForceN,
    netForceN,
    accelerationMps2,
    direction,
  };
}

export interface TugMission extends SimpleMissionItem {
  hint: string;
  explanation: string;
  initialLeft: PullerForceN[];
  initialRight: PullerForceN[];
  lockLeft?: boolean;
  targetSide: 'balanced' | 'right' | 'left';
  checkCondition: (
    leftForces: PullerForceN[],
    rightForces: PullerForceN[],
    evalResult: TugEvaluation,
    cartPosM: number,
    elapsedSec: number,
  ) => boolean;
}

export const TUG_MISSIONS: TugMission[] = [
  {
    id: 'ttg-m1',
    level: 1,
    title: 'Seimbangkan Gerobak dengan 2 Penarik',
    instruction:
      'Sisi kiri menarik dengan 150 N. Pasang tepat 2 karakter di sisi kanan agar gerobak tetap diam (ΣF = 0 N)!',
    hint: 'Pilih satu penarik 100 N dan satu penarik 50 N di sisi kanan (100 + 50 = 150 N).',
    explanation:
      'Jika gaya ke kiri sama besar dengan gaya ke kanan (ΣF = 0), percepatan benda adalah nol sehingga gerobak tetap diam (Hukum I Newton).',
    initialLeft: [150],
    initialRight: [],
    lockLeft: true,
    targetSide: 'balanced',
    checkCondition: (_l, r, ev, _pos, elapsed) =>
      r.length === 2 && ev.netForceN === 0 && elapsed >= 2.0,
  },
  {
    id: 'ttg-m2',
    level: 2,
    title: 'Kalahkan Tim Merah',
    instruction:
      'Tim merah menarik 200 N ke kiri. Tambahkan karakter di sisi kanan agar gerobak melaju sampai garis target kanan!',
    hint: 'Pasang gaya kanan lebih besar dari 200 N, misalnya 150 N + 100 N.',
    explanation:
      'Resultan gaya ke kanan lebih besar daripada ke kiri, sehingga gerobak bergerak searah gaya total yang lebih besar.',
    initialLeft: [100, 100],
    initialRight: [100],
    lockLeft: true,
    targetSide: 'right',
    checkCondition: (_l, _r, ev, cartPosM) => ev.netForceN > 0 && cartPosM >= 2.8,
  },
  {
    id: 'ttg-m3',
    level: 3,
    title: 'Percepatan Tepat 2,0 m/s²',
    instruction:
      'Massa gerobak 50 kg dan sisi kiri menarik 50 N. Atur tim kanan agar percepatan gerobak tepat 2,0 m/s² ke kanan hingga mencapai target!',
    hint: 'Gunakan rumus ΣF = m·a = 50 × 2,0 = 100 N ke kanan. Karena kiri 50 N, kanan harus 150 N!',
    explanation:
      'Sesuai Hukum II Newton (a = ΣF / m), resultan 100 N pada massa 50 kg menghasilkan percepatan tepat 2,0 m/s².',
    initialLeft: [50],
    initialRight: [],
    lockLeft: true,
    targetSide: 'right',
    checkCondition: (_l, _r, ev, cartPosM) =>
      Math.abs(ev.accelerationMps2 - 2.0) < 0.05 && cartPosM >= 2.8,
  },
];
