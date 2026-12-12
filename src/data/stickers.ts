import { LAB_MODULES } from '../data/modules';
import { MissionProgress, ModuleId } from '../types/lab';

export interface StickerDefinition {
  moduleId: ModuleId;
  code: string;
  title: string;
  subtitle: string;
  accentColor: string;
  bgColor: string;
}

export const BOTI_STICKERS: StickerDefinition[] = [
  {
    moduleId: 'jungkat-jungkit',
    code: 'SD-1',
    title: 'BOTI Penyeimbang',
    subtitle: 'Torsi & Katrol',
    accentColor: '#E09F2D',
    bgColor: '#FEF3C7',
  },
  {
    moduleId: 'terapung-tenggelam',
    code: 'SD-2',
    title: 'BOTI Kapten Perahu',
    subtitle: 'Archimedes',
    accentColor: '#2B7A9B',
    bgColor: '#E0F2FE',
  },
  {
    moduleId: 'rangkaian-listrik',
    code: 'SD-3',
    title: 'BOTI Insinyur Lampu',
    subtitle: 'Sirkuit Listrik',
    accentColor: '#D97706',
    bgColor: '#FEF9C3',
  },
  {
    moduleId: 'sinar-cermin',
    code: 'SD-4',
    title: 'BOTI Penjaga Prisma',
    subtitle: 'Sinar & Pelangi',
    accentColor: '#2E9B6B',
    bgColor: '#D1FAE5',
  },
  {
    moduleId: 'magnet-kutub',
    code: 'SD-5',
    title: 'BOTI Pemandu Kutub',
    subtitle: 'Medan Magnet',
    accentColor: '#E05A47',
    bgColor: '#FEE2E2',
  },
  {
    moduleId: 'roller-coaster',
    code: 'SMP-1',
    title: 'BOTI Juara Lintasan',
    subtitle: 'Energi Mekanik',
    accentColor: '#E05A47',
    bgColor: '#FFEDD5',
  },
  {
    moduleId: 'tarik-tambang',
    code: 'SMP-2',
    title: 'BOTI Juara Vektor',
    subtitle: 'Hukum Newton',
    accentColor: '#1F3B60',
    bgColor: '#E2E8F0',
  },
  {
    moduleId: 'gelombang-bunyi',
    code: 'SMP-3',
    title: 'BOTI Maestro Bunyi',
    subtitle: 'Frekuensi & λ',
    accentColor: '#2B7A9B',
    bgColor: '#CFFAFE',
  },
  {
    moduleId: 'kompor-wujud-zat',
    code: 'SMP-4',
    title: 'BOTI Penjelajah Kalor',
    subtitle: 'Wujud Zat',
    accentColor: '#D94F3D',
    bgColor: '#FFE4E6',
  },
  {
    moduleId: 'tekanan-hidrolik',
    code: 'SMP-5',
    title: 'BOTI Ahli Pascal',
    subtitle: 'Hidrolik & Fluida',
    accentColor: '#2E9B6B',
    bgColor: '#ECFDF5',
  },
];

export function getUnlockedStickers(progress: MissionProgress): ModuleId[] {
  return LAB_MODULES.filter((mod) => {
    const modProgress = progress[mod.id];
    if (!modProgress) return false;
    const completedMissions = Object.values(modProgress).filter((stars) => stars >= 1).length;
    return completedMissions >= mod.missionCount;
  }).map((mod) => mod.id);
}
