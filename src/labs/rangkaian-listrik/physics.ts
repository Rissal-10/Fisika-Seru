import { PredictionSpec } from '../../data/predictions';

export type CircuitTopology = 'seri' | 'paralel';
export type SlotComponent = 'kosong' | 'lampu' | 'kabel';

export interface CircuitState {
  topology: CircuitTopology;
  batteryCount: 1 | 2 | 3;
  mainSwitchClosed: boolean;
  bypassWireClosed: boolean;
  slotA: SlotComponent;
  slotB: SlotComponent;
}

export interface CircuitEvaluation {
  voltageV: number;
  isShortCircuit: boolean;
  isOpenCircuit: boolean;
  lampABrightness: number; // 0 .. 1
  lampBBrightness: number; // 0 .. 1
  totalCurrentA: number;
  statusMessage: string;
}

export function evaluateCircuit(state: CircuitState): CircuitEvaluation {
  const voltageV = state.batteryCount * 1.5;

  if (!state.mainSwitchClosed) {
    return {
      voltageV,
      isShortCircuit: false,
      isOpenCircuit: true,
      lampABrightness: 0,
      lampBBrightness: 0,
      totalCurrentA: 0,
      statusMessage: 'Sakelar utama masih terbuka (OFF). Tutup sakelar agar arus mengalir!',
    };
  }

  if (state.bypassWireClosed) {
    return {
      voltageV,
      isShortCircuit: true,
      isOpenCircuit: false,
      lampABrightness: 0,
      lampBBrightness: 0,
      totalCurrentA: 9.9,
      statusMessage:
        'Korsleting! Kabel pintas menghubungkan kutub + dan - langsung tanpa lampu. Lepas kabel pintas!',
    };
  }

  const singleBrightness = Math.min(1, state.batteryCount * 0.34);

  if (state.topology === 'seri') {
    if (state.slotA === 'kosong' || state.slotB === 'kosong') {
      return {
        voltageV,
        isShortCircuit: false,
        isOpenCircuit: true,
        lampABrightness: 0,
        lampBBrightness: 0,
        totalCurrentA: 0,
        statusMessage:
          'Rangkaian seri terputus! Pastikan kedua slot di jalur seri terisi (lampu atau kabel).',
      };
    }

    if (state.slotA === 'kabel' && state.slotB === 'kabel') {
      return {
        voltageV,
        isShortCircuit: true,
        isOpenCircuit: false,
        lampABrightness: 0,
        lampBBrightness: 0,
        totalCurrentA: 9.9,
        statusMessage:
          'Korsleting! Tidak ada lampu sebagai beban di jalur seri. Pasang minimal 1 bohlam.',
      };
    }

    const bulbCount =
      (state.slotA === 'lampu' ? 1 : 0) + (state.slotB === 'lampu' ? 1 : 0);
    const brightness =
      bulbCount === 1 ? singleBrightness : Math.min(1, singleBrightness * 0.56);
    const totalCurrentA = Number((voltageV / (bulbCount * 3)).toFixed(2));

    return {
      voltageV,
      isShortCircuit: false,
      isOpenCircuit: false,
      lampABrightness: state.slotA === 'lampu' ? brightness : 0,
      lampBBrightness: state.slotB === 'lampu' ? brightness : 0,
      totalCurrentA,
      statusMessage:
        bulbCount === 2
          ? 'Rangkaian seri menyala! Tegangan terbagi ke dua bohlam sehingga nyala sedikit lebih redup.'
          : 'Rangkaian seri tertutup dan bohlam menyala normal!',
    };
  }

  // Parallel topology
  if (state.slotA === 'kabel' || state.slotB === 'kabel') {
    return {
      voltageV,
      isShortCircuit: true,
      isOpenCircuit: false,
      lampABrightness: 0,
      lampBBrightness: 0,
      totalCurrentA: 9.9,
      statusMessage:
        'Korsleting di cabang paralel! Kabel langsung tanpa lampu menyedot seluruh arus.',
    };
  }

  const aLit = state.slotA === 'lampu';
  const bLit = state.slotB === 'lampu';
  if (!aLit && !bLit) {
    return {
      voltageV,
      isShortCircuit: false,
      isOpenCircuit: true,
      lampABrightness: 0,
      lampBBrightness: 0,
      totalCurrentA: 0,
      statusMessage: 'Pasang minimal 1 bohlam di Jalur A atau Jalur B untuk menyalakan rangkaian.',
    };
  }

  const litCount = (aLit ? 1 : 0) + (bLit ? 1 : 0);
  return {
    voltageV,
    isShortCircuit: false,
    isOpenCircuit: false,
    lampABrightness: aLit ? singleBrightness : 0,
    lampBBrightness: bLit ? singleBrightness : 0,
    totalCurrentA: Number(((voltageV / 3) * litCount).toFixed(2)),
    statusMessage:
      litCount === 2
        ? 'Kedua lampu paralel menyala terang penuh karena mendapat tegangan langsung dari baterai!'
        : 'Satu cabang dilepas, tetapi lampu di cabang paralel lainnya tetap menyala!',
  };
}

export interface CircuitMission {
  id: string;
  level: number;
  title: string;
  instruction: string;
  hint: string;
  explanation: string;
  prediction?: PredictionSpec & { answer: string };
  initialState: CircuitState;
  winType: 'light_one' | 'bright_two_batteries' | 'parallel_independent';
}

export const CIRCUIT_MISSIONS: CircuitMission[] = [
  {
    id: 'rl-m1',
    level: 1,
    title: 'Misi 1: Nyalakan Bohlam Pertama',
    instruction:
      'Tutup Sakelar Utama dan pasang 1 Bohlam serta 1 Kabel pada rangkaian seri agar lampu menyala tanpa korsleting!',
    hint: 'Pastikan Sakelar Utama ON, tidak ada kabel pintas korsleting, lalu isi Slot A dengan Lampu dan Slot B dengan Kabel.',
    explanation:
      'Arus listrik hanya mengalir dalam rangkaian tertutup tanpa jalan pintas. Sakelar yang tertutup menyambungkan aliran energi dari baterai ke bohlam.',
    initialState: {
      topology: 'seri',
      batteryCount: 2,
      mainSwitchClosed: false,
      bypassWireClosed: false,
      slotA: 'kosong',
      slotB: 'kabel',
    },
    winType: 'light_one',
  },
  {
    id: 'rl-m2',
    level: 2,
    title: 'Misi 2: Nyala Terang Maksimal',
    instruction:
      'Tambahkan baterai seri menjadi 3 baterai (4,5 V) dan pasang 1 bohlam agar menyala paling terang!',
    hint: 'Pilih 3 Baterai di panel kiri, pakai mode Seri dengan 1 Lampu + 1 Kabel, lalu tutup Sakelar.',
    explanation:
      'Menyusun baterai secara seri menjumlahkan tegangannya (1,5 V × 3 = 4,5 V), mendorong arus lebih besar sehingga bohlam bersinar lebih terang!',
    prediction: {
      question: 'Jika baterai seri ditambah dari 1 menjadi 3, nyala lampu jadi?',
      options: ['Makin Terang', 'Tetap', 'Makin Redup'],
      answer: 'Makin Terang',
    },
    initialState: {
      topology: 'seri',
      batteryCount: 1,
      mainSwitchClosed: true,
      bypassWireClosed: false,
      slotA: 'lampu',
      slotB: 'kabel',
    },
    winType: 'bright_two_batteries',
  },
  {
    id: 'rl-m3',
    level: 3,
    title: 'Misi 3: Keunggulan Rangkaian Paralel',
    instruction:
      'Gunakan rangkaian Paralel! Buat lampu di Jalur B tetap menyala terang saat lampu di Jalur A dilepas (Kosong).',
    hint: 'Pilih tipe Paralel, kosongkan Jalur A, pasang Lampu di Jalur B, lalu tutup Sakelar Utama.',
    explanation:
      'Pada rangkaian paralel, setiap cabang memiliki jalur arus sendiri ke baterai. Ketika satu lampu dilepas atau putus, cabang lain tetap mendapat arus dan menyala!',
    initialState: {
      topology: 'seri',
      batteryCount: 2,
      mainSwitchClosed: true,
      bypassWireClosed: false,
      slotA: 'lampu',
      slotB: 'lampu',
    },
    winType: 'parallel_independent',
  },
];

export function evaluateCircuitMission(
  mission: CircuitMission,
  state: CircuitState,
  movesCount: number,
): { completed: boolean; stars: number } {
  const res = evaluateCircuit(state);
  if (res.isShortCircuit) return { completed: false, stars: 1 };

  let completed = false;
  if (mission.winType === 'light_one') {
    completed = res.lampABrightness > 0 || res.lampBBrightness > 0;
  } else if (mission.winType === 'bright_two_batteries') {
    completed =
      state.batteryCount === 3 &&
      (res.lampABrightness >= 0.9 || res.lampBBrightness >= 0.9);
  } else if (mission.winType === 'parallel_independent') {
    completed =
      state.topology === 'paralel' &&
      state.slotA === 'kosong' &&
      res.lampBBrightness > 0;
  }

  const stars = movesCount <= 2 ? 3 : movesCount <= 5 ? 2 : 1;
  return { completed, stars };
}
