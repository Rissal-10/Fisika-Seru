import { LabMode, ModuleId } from '../types/lab';

export const VALID_LAB_IDS: ModuleId[] = [
  'jungkat-jungkit',
  'terapung-tenggelam',
  'rangkaian-listrik',
  'sinar-cermin',
  'magnet-kutub',
  'roller-coaster',
  'tarik-tambang',
  'gelombang-bunyi',
  'kompor-wujud-zat',
  'tekanan-hidrolik',
];

export interface ParsedRouteState {
  lab: ModuleId | null;
  mode: LabMode | null;
  missionIndex: number | null;
  guruMode: boolean;
  ujianCode: string | null;
}

export function parseTeacherLinkParams(search: string): ParsedRouteState {
  const params = new URLSearchParams(search);
  const ujianCode = params.get('ujian')?.trim() || null;

  const rawLab = params.get('lab');
  const lab =
    rawLab && VALID_LAB_IDS.includes(rawLab as ModuleId)
      ? (rawLab as ModuleId)
      : params.get('autostart') === '1'
        ? 'jungkat-jungkit'
        : null;

  const rawMission = params.get('mission');
  const parsedMission = rawMission ? Number.parseInt(rawMission, 10) : NaN;
  const missionIndex =
    Number.isFinite(parsedMission) && parsedMission >= 1 ? parsedMission - 1 : null;

  const guruMode = params.get('guru') === '1';
  const rawMode = params.get('mode');
  const mode: LabMode | null =
    rawMode === 'mission' || guruMode || missionIndex !== null
      ? 'mission'
      : rawMode === 'sandbox'
        ? 'sandbox'
        : null;

  return {
    lab,
    mode,
    missionIndex,
    guruMode,
    ujianCode,
  };
}

export function buildTeacherShareUrl(
  origin: string,
  moduleId: ModuleId,
  missionIndex: number,
): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const missionNumber = Math.max(1, Math.floor(missionIndex) + 1);
  return `${cleanOrigin}/?lab=${encodeURIComponent(moduleId)}&mode=mission&mission=${missionNumber}&guru=1`;
}
