import { SimpleMissionItem } from '../../components/ui/MissionPanelCard';

export type PlanetId = 'earth' | 'mars' | 'moon';

export interface PlanetInfo {
  id: PlanetId;
  name: string;
  gravity: number;
}

export const PLANETS: Record<PlanetId, PlanetInfo> = {
  earth: { id: 'earth', name: 'Bumi', gravity: 9.8 },
  mars: { id: 'mars', name: 'Mars', gravity: 3.7 },
  moon: { id: 'moon', name: 'Bulan', gravity: 1.6 },
};

export const CART_MASS_KG = 100;

export interface CoasterConfig {
  hill1HeightM: number; // 4..14
  valleyHeightM: number; // 1..4
  hill2HeightM: number; // 2..12
  planet: PlanetId;
  frictionEnabled: boolean;
}

export interface CoasterSample {
  progress: number; // 0..1
  heightM: number;
  epJ: number;
  ekJ: number;
  heatJ: number;
  totalJ: number;
  speedMps: number;
  timeSec: number;
  stalled: boolean;
}

export interface CoasterSimulation {
  samples: CoasterSample[];
  reachedFinish: boolean;
  maxSpeedMps: number;
  totalTimeSec: number;
  stallProgress: number | null;
}

export function getTrackHeightM(progress: number, config: CoasterConfig): number {
  const p = Math.max(0, Math.min(1, progress));
  const h1 = config.hill1HeightM;
  const hv = Math.min(config.valleyHeightM, h1 - 0.5);
  const h2 = config.hill2HeightM;
  const hEnd = 2;

  if (p <= 0.42) {
    const t = p / 0.42;
    const blend = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return h1 + (hv - h1) * blend;
  }
  if (p <= 0.74) {
    const t = (p - 0.42) / 0.32;
    const blend = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return hv + (h2 - hv) * blend;
  }
  const t = (p - 0.74) / 0.26;
  const blend = 0.5 - 0.5 * Math.cos(Math.PI * t);
  return h2 + (hEnd - h2) * blend;
}

/**
 * Simulates the roller coaster along the track using work-energy conservation.
 * Fixed-coefficient friction scales proportionally with g, so changing planet
 * changes speed and ride duration without altering whether the cart clears hill 2.
 */
export function simulateRollerCoaster(config: CoasterConfig): CoasterSimulation {
  const g = PLANETS[config.planet].gravity;
  const m = CART_MASS_KG;
  const steps = 100;
  const trackHorizLenM = 60;
  const mu = config.frictionEnabled ? 0.036 : 0;

  const h0 = getTrackHeightM(0, config);
  // Small crest push-off proportional to g (0.25m equivalent) so flat top never pseudo-stalls at step 1
  const totalInitialJ = m * g * (h0 + 0.25);

  const samples: CoasterSample[] = [];
  let heatJ = 0;
  let timeSec = 0;
  let maxSpeedMps = 0;
  let stalled = false;
  let stallProgress: number | null = null;

  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    const h = getTrackHeightM(p, config);

    if (i > 0) {
      const prevP = (i - 1) / steps;
      const prevH = getTrackHeightM(prevP, config);
      const dx = trackHorizLenM / steps;
      const dy = h - prevH;
      const ds = Math.sqrt(dx * dx + dy * dy);
      const cosTheta = dx / ds;
      const dHeat = mu * m * g * cosTheta * ds;
      heatJ = Math.min(totalInitialJ, heatJ + dHeat);
    }

    const epJ = m * g * h;
    const rawEk = totalInitialJ - epJ - heatJ;

    if (rawEk <= 0.01 && i > 0 && !stalled) {
      stalled = true;
      stallProgress = p;
    }

    const ekJ = stalled ? 0 : Math.max(0, rawEk);
    const speedMps = stalled ? 0 : Math.sqrt((2 * ekJ) / m);
    if (speedMps > maxSpeedMps) maxSpeedMps = speedMps;

    if (i > 0 && !stalled) {
      const ds = trackHorizLenM / steps;
      const prevV = samples[i - 1].speedMps;
      const avgV = Math.max(0.8, (prevV + speedMps) / 2);
      timeSec += ds / avgV;
    }

    samples.push({
      progress: p,
      heightM: h,
      epJ,
      ekJ,
      heatJ,
      totalJ: totalInitialJ,
      speedMps,
      timeSec,
      stalled,
    });
  }

  return {
    samples,
    reachedFinish: !stalled,
    maxSpeedMps,
    totalTimeSec: timeSec,
    stallProgress,
  };
}

export interface RollerMission extends SimpleMissionItem {
  hint: string;
  explanation: string;
  initialConfig: CoasterConfig;
  checkWin: (config: CoasterConfig, sim: CoasterSimulation) => boolean;
}

export const ROLLER_MISSIONS: RollerMission[] = [
  {
    id: 'rc-m1',
    level: 1,
    title: 'Capai Finis dengan Gesekan Aktif',
    instruction:
      'Kereta mogok sebelum puncak bukit kedua karena gesekan! Naikkan bukit awal atau rendahkan bukit kedua agar kereta sampai finis.',
    hint: 'Dengan gesekan aktif, bukit awal harus lebih tinggi sekitar 2 meter dari bukit kedua.',
    explanation:
      'Gesekan rel mengubah sebagian energi mekanik menjadi panas. Karena energi total berkurang, titik awal harus lebih tinggi dari bukit kedua.',
    initialConfig: {
      hill1HeightM: 8,
      valleyHeightM: 2,
      hill2HeightM: 8,
      planet: 'earth',
      frictionEnabled: true,
    },
    checkWin: (cfg, sim) =>
      cfg.frictionEnabled && cfg.hill2HeightM >= 6 && sim.reachedFinish,
  },
  {
    id: 'rc-m2',
    level: 2,
    title: 'Taklukkan Bukit Tinggi 9 Meter',
    instruction:
      'Atur bukit kedua minimal 9 m dengan gesekan aktif, lalu sesuaikan bukit awal agar kereta berhasil melewati puncaknya!',
    hint: 'Setel Bukit Kedua ke 9 m atau lebih, lalu naikkan Bukit Awal hingga 12 m.',
    explanation:
      'Semakin tinggi bukit awal, semakin besar Energi Potensial (Ep = m·g·h) awal yang bisa diubah menjadi Energi Kinetik untuk mendaki.',
    initialConfig: {
      hill1HeightM: 9,
      valleyHeightM: 2,
      hill2HeightM: 9,
      planet: 'earth',
      frictionEnabled: true,
    },
    checkWin: (cfg, sim) =>
      cfg.frictionEnabled && cfg.hill2HeightM >= 9 && sim.reachedFinish,
  },
  {
    id: 'rc-m3',
    level: 3,
    title: 'Uji Gravitasi Mars atau Bulan',
    instruction:
      'Pindahkan lokasi uji ke Mars (3,7 m/s²) atau Bulan (1,6 m/s²) dan jalankan kereta hingga mencapai garis finis!',
    hint: 'Pilih planet Mars atau Bulan, pastikan bukit awal cukup tinggi, lalu tekan Jalankan.',
    explanation:
      'Di planet bergravitasi kecil, Ep dan gaya gesek sama-sama mengecil sebanding, sehingga jarak tempuh tetap sama tetapi kecepatan kereta lebih lambat!',
    initialConfig: {
      hill1HeightM: 10,
      valleyHeightM: 2,
      hill2HeightM: 7,
      planet: 'earth',
      frictionEnabled: true,
    },
    checkWin: (cfg, sim) => cfg.planet !== 'earth' && sim.reachedFinish,
  },
];
