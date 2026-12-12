import { PredictionSpec } from '../../data/predictions';

export type LiquidId = 'air' | 'minyak' | 'air_garam';

export interface LiquidDef {
  id: LiquidId;
  label: string;
  density: number; // kg/L (same numerically as g/cm^3)
  fillColor: string;
  surfaceColor: string;
  deepColor: string;
}

export const LIQUIDS: Record<LiquidId, LiquidDef> = {
  air: {
    id: 'air',
    label: 'Air Tawar',
    density: 1.0,
    fillColor: 'rgba(43, 122, 155, 0.34)',
    surfaceColor: '#2B7A9B',
    deepColor: 'rgba(31, 59, 96, 0.48)',
  },
  minyak: {
    id: 'minyak',
    label: 'Minyak Goreng',
    density: 0.8,
    fillColor: 'rgba(251, 191, 36, 0.40)',
    surfaceColor: '#D97706',
    deepColor: 'rgba(217, 119, 6, 0.55)',
  },
  air_garam: {
    id: 'air_garam',
    label: 'Air Garam',
    density: 1.2,
    fillColor: 'rgba(45, 212, 191, 0.38)',
    surfaceColor: '#0D9488',
    deepColor: 'rgba(13, 148, 136, 0.54)',
  },
};

export type TankItemType = 'kayu' | 'es' | 'batu' | 'besi' | 'plastisin' | 'kustom';

export interface TankItemDef {
  type: TankItemType;
  label: string;
  defaultMassKg: number;
  defaultVolumeL: number;
  color: string;
  strokeColor: string;
}

export const TANK_ITEMS: Record<TankItemType, TankItemDef> = {
  kayu: {
    type: 'kayu',
    label: 'Balok Kayu',
    defaultMassKg: 3.0,
    defaultVolumeL: 5.0,
    color: '#D97706',
    strokeColor: '#78350F',
  },
  es: {
    type: 'es',
    label: 'Es Batu',
    defaultMassKg: 1.8,
    defaultVolumeL: 2.0,
    color: '#E0F2FE',
    strokeColor: '#0284C7',
  },
  batu: {
    type: 'batu',
    label: 'Batu Sungai',
    defaultMassKg: 5.0,
    defaultVolumeL: 2.0,
    color: '#64748B',
    strokeColor: '#334155',
  },
  besi: {
    type: 'besi',
    label: 'Bola Besi',
    defaultMassKg: 7.8,
    defaultVolumeL: 1.0,
    color: '#475569',
    strokeColor: '#0F172A',
  },
  plastisin: {
    type: 'plastisin',
    label: 'Plastisin',
    defaultMassKg: 3.2,
    defaultVolumeL: 2.0,
    color: '#E05A47',
    strokeColor: '#992C1E',
  },
  kustom: {
    type: 'kustom',
    label: 'Benda Kustom',
    defaultMassKg: 4.0,
    defaultVolumeL: 4.0,
    color: '#6366F1',
    strokeColor: '#312E81',
  },
};

export const BASE_TANK_VOLUME_L = 20.0;
export const MAX_TANK_SCALE_L = 35.0;

export type BuoyancyStatus = 'terapung' | 'melayang' | 'tenggelam';

export interface BuoyancyCalculation {
  densityKgPerL: number;
  weightN: number;
  maxBuoyancyN: number;
  status: BuoyancyStatus;
  equilibriumSubmergedFraction: number;
  displacedVolumeL: number;
}

export function calculateBuoyancy(
  massKg: number,
  volumeL: number,
  liquidDensity: number,
  gravity = 9.8,
): BuoyancyCalculation {
  const safeVol = Math.max(0.2, volumeL);
  const densityKgPerL = massKg / safeVol;
  const weightN = massKg * gravity;
  const maxBuoyancyN = liquidDensity * safeVol * gravity;

  let status: BuoyancyStatus = 'terapung';
  if (Math.abs(densityKgPerL - liquidDensity) <= 0.04) {
    status = 'melayang';
  } else if (densityKgPerL > liquidDensity) {
    status = 'tenggelam';
  }

  const equilibriumSubmergedFraction = Math.min(1, Math.max(0.05, densityKgPerL / liquidDensity));
  const displacedVolumeL = safeVol * (status === 'terapung' ? equilibriumSubmergedFraction : 1);

  return {
    densityKgPerL,
    weightN,
    maxBuoyancyN,
    status,
    equilibriumSubmergedFraction,
    displacedVolumeL,
  };
}

export interface TankObjectInstance {
  id: string;
  type: TankItemType;
  label: string;
  massKg: number;
  volumeL: number;
  locked: boolean;
  submergedFraction: number; // 0..1 live from engine
}

export interface TankMission {
  id: string;
  level: number;
  title: string;
  instruction: string;
  hint: string;
  explanation: string;
  prediction?: PredictionSpec & { answer: string };
  initialLiquid: LiquidId;
  initialItems: Array<{
    type: TankItemType;
    massKg: number;
    volumeL: number;
    locked: boolean;
  }>;
  availableItems: TankItemType[];
  allowLiquidSwitch: boolean;
  allowCustomSliders: boolean;
  holdDurationMs: number;
  winType: 'float_ice' | 'target_level_25' | 'neutral_custom' | 'float_plastisin';
}

export function evaluateTankMission(
  mission: TankMission,
  itemsInTank: TankObjectInstance[],
  liquidId: LiquidId,
  waterLevelL: number,
  elapsedHoldMs: number,
  movesCount: number,
): {
  conditionMet: boolean;
  progressRatio: number;
  completed: boolean;
  stars: number;
  feedbackText: string;
} {
  const liquid = LIQUIDS[liquidId];
  let conditionMet = false;
  let feedbackText = 'Amati posisi benda dan skala volume tangki.';

  if (mission.winType === 'float_ice') {
    const ice = itemsInTank.find((it) => it.type === 'es');
    if (!ice) {
      feedbackText = 'Masukkan Es Batu ke dalam tangki untuk menguji apakah ia terapung.';
    } else {
      const calc = calculateBuoyancy(ice.massKg, ice.volumeL, liquid.density);
      if (calc.status === 'terapung') {
        conditionMet = true;
        feedbackText = 'Es batu mulai terapung! Pertahankan selama 2 detik.';
      } else {
        feedbackText =
          'Es batu tenggelam di minyak (massa jenis es 0,90 > minyak 0,80). Coba ganti cairannya!';
      }
    }
  } else if (mission.winType === 'target_level_25') {
    const diff = Math.abs(waterLevelL - 25.0);
    if (itemsInTank.length === 0) {
      feedbackText = 'Cemplungkan benda dari rak agar permukaan air naik tepat ke 25,0 L.';
    } else if (diff <= 0.35) {
      conditionMet = true;
      feedbackText = 'Tepat di 25,0 L! Tahan sebentar agar pengukuran stabil.';
    } else if (waterLevelL < 25.0) {
      feedbackText = `Air baru naik ke ${waterLevelL.toFixed(1)} L. Tambahkan benda lagi agar mencapai 25,0 L.`;
    } else {
      feedbackText = `Kelebihan sedikit (${waterLevelL.toFixed(1)} L). Keluarkan satu benda dari tangki.`;
    }
  } else if (mission.winType === 'float_plastisin') {
    const clay = itemsInTank.find((it) => it.type === 'plastisin');
    if (!clay) {
      feedbackText = 'Masukkan Plastisin ke dalam tangki lalu ubah bentuknya menjadi Perahu!';
    } else {
      const calc = calculateBuoyancy(clay.massKg, clay.volumeL, liquid.density);
      if (calc.status === 'terapung') {
        conditionMet = true;
        feedbackText = 'Berhasil! Perahu plastisin terapung stabil di permukaan air.';
      } else {
        feedbackText =
          'Bola plastisin padat tenggelam (ρ = 1,60 kg/L). Ubah bentuknya menjadi Perahu Berongga!';
      }
    }
  } else if (mission.winType === 'neutral_custom') {
    const custom = itemsInTank.find((it) => it.type === 'kustom');
    if (!custom) {
      feedbackText = 'Masukkan Benda Kustom ke dalam tangki lalu atur massa & volumenya.';
    } else {
      const calc = calculateBuoyancy(custom.massKg, custom.volumeL, liquid.density);
      if (calc.status === 'melayang') {
        conditionMet = true;
        feedbackText = 'Massa jenis pas! Benda melayang seimbang di tengah cairan.';
      } else if (calc.status === 'terapung') {
        feedbackText = `Terlalu ringan (ρ = ${calc.densityKgPerL.toFixed(2)} kg/L). Tambah massa atau perkecil volume.`;
      } else {
        feedbackText = `Terlalu berat (ρ = ${calc.densityKgPerL.toFixed(2)} kg/L). Kurangi massa atau perbesar volume.`;
      }
    }
  }

  const progressRatio = conditionMet
    ? Math.min(1, elapsedHoldMs / mission.holdDurationMs)
    : 0;
  const completed = conditionMet && elapsedHoldMs >= mission.holdDurationMs;

  let stars = 1;
  if (completed) {
    stars = movesCount <= 3 ? 3 : movesCount <= 6 ? 2 : 1;
  }

  return {
    conditionMet,
    progressRatio,
    completed,
    stars,
    feedbackText,
  };
}
