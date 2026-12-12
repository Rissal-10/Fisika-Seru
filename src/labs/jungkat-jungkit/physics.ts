import { PredictionSpec } from '../../data/predictions';

export type GravityId = 'earth' | 'moon';

export interface GravityPreset {
  id: GravityId;
  label: string;
  g: number; // m/s^2
}

export const GRAVITY_PRESETS: Record<GravityId, GravityPreset> = {
  earth: { id: 'earth', label: 'Bumi (9.8 m/s²)', g: 9.8 },
  moon: { id: 'moon', label: 'Bulan (1.6 m/s²)', g: 1.6 },
};

export type SeesawItemType = 'kucing' | 'semangka' | 'beras' | 'misteri';

export interface SeesawItemDef {
  type: SeesawItemType;
  label: string;
  mass: number;
  hideMassLabel?: boolean;
  color: string;
  accentColor: string;
}

export const SEESAW_ITEMS: Record<SeesawItemType, SeesawItemDef> = {
  kucing: {
    type: 'kucing',
    label: 'Kucing',
    mass: 2,
    color: '#F59E0B',
    accentColor: '#B45309',
  },
  semangka: {
    type: 'semangka',
    label: 'Semangka',
    mass: 5,
    color: '#10B981',
    accentColor: '#047857',
  },
  beras: {
    type: 'beras',
    label: 'Karung Beras',
    mass: 10,
    color: '#D97706',
    accentColor: '#92400E',
  },
  misteri: {
    type: 'misteri',
    label: 'Kotak Misteri',
    mass: 4,
    hideMassLabel: true,
    color: '#6366F1',
    accentColor: '#4338CA',
  },
};

export const SEESAW_SLOTS = [-4, -3, -2, -1, 1, 2, 3, 4] as const;

export interface PlacedSeesawItem {
  id: string;
  type: SeesawItemType;
  mass: number;
  position: number; // -4..-1 (left) or 1..4 (right) in meters
  locked: boolean;
}

export interface SeesawMission {
  id: string;
  level: number;
  title: string;
  instruction: string;
  hint: string;
  explanation: string;
  prediction?: PredictionSpec & { answer: string };
  subLab?: 'seesaw' | 'katrol';
  initialObjects: Array<{
    type: SeesawItemType;
    mass: number;
    position: number;
    locked: boolean;
  }>;
  availableItems: SeesawItemType[];
  maxMovesForThreeStars: number;
  winCondition: {
    type: 'balance' | 'pulley_lift';
    tolerance: number; // degrees
    holdDurationMs: number;
    requireStudentItem?: boolean;
    minPulleys?: number;
  };
}

export interface PulleyCalculation {
  bucketMassKg: number;
  bucketWeightN: number;
  pulleyCount: 1 | 2 | 3;
  mechanicalAdvantage: number;
  effortForceN: number;
  ropePullMetersPerMeterLift: number;
}

export function calculatePulley(
  bucketMassKg: number,
  pulleyCount: 1 | 2 | 3,
  gravity = 9.8,
): PulleyCalculation {
  const bucketWeightN = bucketMassKg * gravity;
  const mechanicalAdvantage = pulleyCount;
  const effortForceN = bucketWeightN / mechanicalAdvantage;
  return {
    bucketMassKg,
    bucketWeightN,
    pulleyCount,
    mechanicalAdvantage,
    effortForceN,
    ropePullMetersPerMeterLift: mechanicalAdvantage,
  };
}

export interface TorqueSummary {
  leftTorqueNm: number;
  rightTorqueNm: number;
  netTorqueNm: number; // positive = tilts right (clockwise), negative = tilts left
  totalMassKg: number;
  targetAngleDeg: number;
  isBalanced: boolean;
  coachingMessage: string;
}

export function calculateTorque(
  items: PlacedSeesawItem[],
  gravity: number,
  toleranceDeg = 2.0,
): TorqueSummary {
  let leftTorqueNm = 0;
  let rightTorqueNm = 0;
  let totalMassKg = 0;

  for (const item of items) {
    totalMassKg += item.mass;
    const forceN = item.mass * gravity;
    if (item.position < 0) {
      leftTorqueNm += forceN * Math.abs(item.position);
    } else if (item.position > 0) {
      rightTorqueNm += forceN * Math.abs(item.position);
    }
  }

  // Positive net torque rotates clockwise (right side goes down)
  const netTorqueNm = rightTorqueNm - leftTorqueNm;
  const maxAngle = 18;
  // Scale angle smoothly relative to gravity so Moon still responds cleanly
  const scaleFactor = Math.max(gravity, 1) * 18;
  const rawAngle = (netTorqueNm / scaleFactor) * maxAngle;
  const targetAngleDeg = Math.max(-maxAngle, Math.min(maxAngle, rawAngle));

  const hasAnyItem = items.length > 0;
  const isBalanced =
    hasAnyItem &&
    Math.abs(targetAngleDeg) <= Math.min(toleranceDeg, 1.2) &&
    Math.abs(netTorqueNm) <= Math.max(gravity * 0.4, 0.5);

  let coachingMessage = 'Letakkan benda di kiri atau kanan papan untuk mulai mengamati.';
  if (hasAnyItem) {
    if (isBalanced) {
      coachingMessage = 'Seimbang sempurna! Torsi kiri dan torsi kanan sama besar.';
    } else if (Math.abs(targetAngleDeg) <= 6) {
      coachingMessage =
        netTorqueNm > 0
          ? 'Hampir seimbang! Sisi kanan sedikit lebih berat—geser beban kanan mendekati tengah.'
          : 'Hampir seimbang! Sisi kiri sedikit lebih berat—geser beban kiri mendekati tengah.';
    } else {
      coachingMessage =
        netTorqueNm > 0
          ? 'Sisi kanan turun. Tambahkan beban di sisi kiri atau geser beban kanan lebih ke tengah.'
          : 'Sisi kiri turun. Tambahkan beban di sisi kanan atau geser beban kiri lebih jauh ke ujung.';
    }
  }

  return {
    leftTorqueNm,
    rightTorqueNm,
    netTorqueNm,
    totalMassKg,
    targetAngleDeg,
    isBalanced,
    coachingMessage,
  };
}

export function evaluateSeesawMission(
  mission: SeesawMission,
  items: PlacedSeesawItem[],
  currentAngleDeg: number,
  elapsedBalancedMs: number,
  movesCount: number,
): {
  isWithinTolerance: boolean;
  progressRatio: number;
  completed: boolean;
  stars: number;
} {
  const hasStudentItem = items.some((it) => !it.locked);
  const requirementMet = !mission.winCondition.requireStudentItem || hasStudentItem;
  const isWithinTolerance =
    requirementMet && Math.abs(currentAngleDeg) <= mission.winCondition.tolerance;

  const progressRatio = isWithinTolerance
    ? Math.min(1, elapsedBalancedMs / mission.winCondition.holdDurationMs)
    : 0;

  const completed = isWithinTolerance && elapsedBalancedMs >= mission.winCondition.holdDurationMs;

  let stars = 1;
  if (completed) {
    if (movesCount <= mission.maxMovesForThreeStars) {
      stars = 3;
    } else if (movesCount <= mission.maxMovesForThreeStars + 2) {
      stars = 2;
    }
  }

  return {
    isWithinTolerance,
    progressRatio,
    completed,
    stars,
  };
}
