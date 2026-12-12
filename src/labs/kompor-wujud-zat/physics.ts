import { SimpleMissionItem } from '../../components/ui/MissionPanelCard';
import { PredictionSpec } from '../../data/predictions';

export type BurnerPower = 0 | 1 | 2 | 3; // Mati, Kecil, Sedang, Besar
export type MatterPhase =
  | 'Padat (Es)'
  | 'Melebur (0 °C)'
  | 'Cair (Air)'
  | 'Mendidih (100 °C)'
  | 'Gas (Uap)';

export interface HeatingState {
  tempC: number; // -20..120
  meltProgress: number; // 0..1 at 0°C
  boilProgress: number; // 0..1 at 100°C
  timeSec: number;
}

export const INITIAL_HEATING_STATE: HeatingState = {
  tempC: -20,
  meltProgress: 0,
  boilProgress: 0,
  timeSec: 0,
};

export function getMatterPhase(state: HeatingState): MatterPhase {
  if (state.tempC < 0) return 'Padat (Es)';
  if (state.tempC === 0 && state.meltProgress < 1) return 'Melebur (0 °C)';
  if (state.tempC < 100) return 'Cair (Air)';
  if (state.tempC === 100 && state.boilProgress < 1) return 'Mendidih (100 °C)';
  return 'Gas (Uap)';
}

/**
 * Advances thermodynamic state by dtSec.
 * Enforces flat temperature plateaus at 0 °C (melting) and 100 °C (boiling).
 */
export function stepHeatingModel(
  prev: HeatingState,
  burnerPower: BurnerPower,
  dtSec: number,
): HeatingState {
  let { tempC, meltProgress, boilProgress, timeSec } = prev;
  timeSec += dtSec;

  if (burnerPower > 0) {
    let energyBudget = burnerPower * 5.2 * dtSec;

    if (tempC < 0) {
      const needed = 0 - tempC;
      const dT = Math.min(needed, energyBudget);
      tempC += dT;
      energyBudget -= dT;
      if (Math.abs(tempC) < 1e-6) tempC = 0;
    }

    if (energyBudget > 0 && tempC === 0 && meltProgress < 1) {
      const meltRate = energyBudget / 18;
      const usedRatio = Math.min(1 - meltProgress, meltRate);
      meltProgress += usedRatio;
      energyBudget -= usedRatio * 18;
      if (meltProgress > 0.999) meltProgress = 1;
    }

    if (energyBudget > 0 && meltProgress >= 1 && tempC < 100) {
      const needed = 100 - tempC;
      const dT = Math.min(needed, energyBudget * 0.9);
      tempC += dT;
      energyBudget -= dT / 0.9;
      if (tempC > 99.999) tempC = 100;
    }

    if (energyBudget > 0 && tempC === 100 && boilProgress < 1) {
      const boilRate = energyBudget / 22;
      const usedRatio = Math.min(1 - boilProgress, boilRate);
      boilProgress += usedRatio;
      energyBudget -= usedRatio * 22;
      if (boilProgress > 0.999) boilProgress = 1;
    }

    if (energyBudget > 0 && boilProgress >= 1) {
      tempC = Math.min(120, tempC + energyBudget * 0.7);
    }
  } else {
    // Gentle cooling toward 25 °C when flame is off
    const ambient = 25;
    if (tempC > ambient) {
      tempC = Math.max(ambient, tempC - 1.6 * dtSec);
    } else if (tempC < ambient && tempC < 0) {
      // Very slow warming when ice sits at room air
      tempC = Math.min(0, tempC + 0.5 * dtSec);
    }
  }

  return {
    tempC,
    meltProgress,
    boilProgress,
    timeSec,
  };
}

export interface HeatingMission extends SimpleMissionItem {
  hint: string;
  explanation: string;
  prediction?: PredictionSpec & { answer: string };
  initialState: HeatingState;
  checkWin: (state: HeatingState, burnerPower: BurnerPower) => boolean;
}

export const HEATING_MISSIONS: HeatingMission[] = [
  {
    id: 'kw-m1',
    level: 1,
    title: 'Amati Titik Lebur 0 °C',
    instruction:
      'Nyalakan kompor dan panaskan es dari -20 °C sampai seluruh es melebur menjadi air (suhu melewati 0 °C)!',
    hint: 'Pilih api Sedang atau Besar lalu perhatikan grafik tetap datar di 0 °C selama es melebur.',
    explanation:
      'Selama es melebur pada 0 °C, seluruh kalor dipakai untuk memutuskan ikatan antar molekul es (kalor laten lebur), sehingga suhu tidak naik!',
    initialState: { tempC: -20, meltProgress: 0, boilProgress: 0, timeSec: 0 },
    checkWin: (s) => s.meltProgress >= 1 && s.tempC > 0.5,
  },
  {
    id: 'kw-m2',
    level: 2,
    title: 'Air Hangat 50 °C Lalu Matikan Api',
    instruction:
      'Panaskan es hingga menjadi air bersuhu antara 47 °C – 55 °C, lalu matikan api kompor tepat waktu!',
    hint: 'Tunggu suhu naik mendekati 50 °C, lalu segera klik tombol Api Mati.',
    explanation:
      'Setelah melebur sempurna, kalor menaikkan suhu air secara linear (Q = m·c·ΔT) hingga api dimatikan.',
    prediction: {
      question: 'Saat air dipanaskan dari 5 °C menuju 50 °C, suhunya akan?',
      options: ['Naik Terus', 'Tetap di 5 °C'],
      answer: 'Naik Terus',
    },
    initialState: { tempC: 5, meltProgress: 1, boilProgress: 0, timeSec: 0 },
    checkWin: (s, power) =>
      s.meltProgress >= 1 && s.tempC >= 47 && s.tempC <= 55 && power === 0,
  },
  {
    id: 'kw-m3',
    level: 3,
    title: 'Capai Titik Didih 100 °C',
    instruction:
      'Panaskan air hingga mencapai titik didih 100 °C dan amati munculnya gelembung uap di grafik datar!',
    hint: 'Gunakan api Besar agar suhu air cepat naik hingga mencapai 100 °C.',
    explanation:
      'Pada tekanan 1 atm, air mendidih tepat di 100 °C. Suhu kembali datar selama air berubah wujud menjadi uap air.',
    initialState: { tempC: 40, meltProgress: 1, boilProgress: 0, timeSec: 0 },
    checkWin: (s) => s.tempC >= 100 && s.boilProgress >= 0.25,
  },
];
