export type GradeLevel = 'SD' | 'SMP';

export type ModuleId =
  | 'jungkat-jungkit'
  | 'terapung-tenggelam'
  | 'rangkaian-listrik'
  | 'sinar-cermin'
  | 'magnet-kutub'
  | 'roller-coaster'
  | 'tarik-tambang'
  | 'gelombang-bunyi'
  | 'kompor-wujud-zat'
  | 'tekanan-hidrolik';

export type LabMode = 'sandbox' | 'mission';

export type SimSpeed = 1 | 0.4;

export interface LabModuleMeta {
  id: ModuleId;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
  concept: string;
  levels: GradeLevel[];
  gradeLabel: string;
  image?: string;
  missionCount: number;
  maxStars: number;
}

export interface NumericObservationPoint {
  x: number;
  y: number;
  xLabel: string;
  yLabel: string;
}

export interface ObservationRecord {
  id: string;
  moduleId: ModuleId;
  moduleLabel: string;
  timestamp: string;
  summary: string;
  metrics: Record<string, string>;
  numericPoint?: NumericObservationPoint;
}

export interface MissionProgress {
  [moduleId: string]: {
    [missionId: string]: number; // 1 to 3 stars
  };
}

export interface MissionAttemptsProgress {
  [moduleId: string]: {
    [missionId: string]: number;
  };
}

export interface SharedLabRoutingProps {
  initialMode?: LabMode;
  initialMissionIdx?: number;
  isTeacherMode?: boolean;
  getMissionAttempts?: (moduleId: ModuleId, missionId: string) => number;
  onRecordAttempt?: (moduleId: ModuleId, missionId: string) => void;
  onOpenResultCard?: (moduleId: ModuleId, missionTitle: string, stars: number, attempts: number) => void;
}
