import { PredictionSpec } from '../../data/predictions';

export interface MirrorElement {
  id: string;
  label: string;
  x: number;
  y: number;
  angleDeg: number; // angle of mirror surface in degrees
  halfLength: number;
  enabled: boolean;
}

export interface PrismElement {
  x: number;
  y: number;
  size: number;
  enabled: boolean;
}

export interface WallObstacle {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface RaySegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
}

export interface ReflectionInfo {
  x: number;
  y: number;
  incidentDeg: number;
  reflectedDeg: number;
}

export interface OpticsTraceResult {
  rays: RaySegment[];
  reflections: ReflectionInfo[];
  hitCrystal: boolean;
  hitPrism: boolean;
}

export interface OpticsSceneInput {
  sourceX: number;
  sourceY: number;
  sourceAngleDeg: number;
  mirrors: MirrorElement[];
  prism: PrismElement;
  walls: WallObstacle[];
  crystalX: number;
  crystalY: number;
  crystalRadius: number;
}

const RAINBOW_COLORS = ['#E05A47', '#FFC24F', '#2E9B6B', '#2B7A9B', '#818CF8'];

function intersectSegment(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): { t: number; x: number; y: number; nx: number; ny: number } | null {
  const sx = x2 - x1;
  const sy = y2 - y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  if (t > 2.5 && u >= 0 && u <= 1) {
    const len = Math.hypot(sx, sy) || 1;
    let nx = -sy / len;
    let ny = sx / len;
    if (dx * nx + dy * ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    return { t, x: ox + dx * t, y: oy + dy * t, nx, ny };
  }
  return null;
}

function intersectCircle(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  r: number,
): number | null {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / 2;
  const t2 = (-b + sqrtD) / 2;
  if (t1 > 2.5) return t1;
  if (t2 > 2.5) return t2;
  return null;
}

export function traceOpticsScene(scene: OpticsSceneInput): OpticsTraceResult {
  const rays: RaySegment[] = [];
  const reflections: ReflectionInfo[] = [];
  let hitCrystal = false;
  let hitPrism = false;

  const traceSingle = (
    startX: number,
    startY: number,
    dirX: number,
    dirY: number,
    color: string,
    width: number,
    depth: number,
  ) => {
    if (depth > 5) return;

    let bestT = 900;
    let hitType: 'none' | 'mirror' | 'wall' | 'crystal' | 'prism' = 'none';
    let hitData: { x: number; y: number; nx: number; ny: number } | null = null;

    // Check walls
    for (const w of scene.walls) {
      const hit = intersectSegment(startX, startY, dirX, dirY, w.x1, w.y1, w.x2, w.y2);
      if (hit && hit.t < bestT) {
        bestT = hit.t;
        hitType = 'wall';
        hitData = hit;
      }
    }

    // Check mirrors
    for (const m of scene.mirrors) {
      if (!m.enabled) continue;
      const rad = (m.angleDeg * Math.PI) / 180;
      const mx = Math.cos(rad) * m.halfLength;
      const my = Math.sin(rad) * m.halfLength;
      const hit = intersectSegment(
        startX,
        startY,
        dirX,
        dirY,
        m.x - mx,
        m.y - my,
        m.x + mx,
        m.y + my,
      );
      if (hit && hit.t < bestT) {
        bestT = hit.t;
        hitType = 'mirror';
        hitData = hit;
      }
    }

    // Check prism
    if (scene.prism.enabled) {
      const pT = intersectCircle(
        startX,
        startY,
        dirX,
        dirY,
        scene.prism.x,
        scene.prism.y,
        scene.prism.size,
      );
      if (pT !== null && pT < bestT) {
        bestT = pT;
        hitType = 'prism';
        hitData = {
          x: startX + dirX * pT,
          y: startY + dirY * pT,
          nx: 0,
          ny: 0,
        };
      }
    }

    // Check crystal
    const cT = intersectCircle(
      startX,
      startY,
      dirX,
      dirY,
      scene.crystalX,
      scene.crystalY,
      scene.crystalRadius,
    );
    if (cT !== null && cT < bestT) {
      bestT = cT;
      hitType = 'crystal';
      hitData = {
        x: startX + dirX * cT,
        y: startY + dirY * cT,
        nx: 0,
        ny: 0,
      };
    }

    const endX = hitData ? hitData.x : startX + dirX * bestT;
    const endY = hitData ? hitData.y : startY + dirY * bestT;
    rays.push({ x1: startX, y1: startY, x2: endX, y2: endY, color, width });

    if (hitType === 'crystal') {
      hitCrystal = true;
      return;
    }

    if (hitType === 'prism' && hitData) {
      hitPrism = true;
      const baseAngle = Math.atan2(dirY, dirX);
      const offsets = [-0.24, -0.12, 0, 0.12, 0.24];
      offsets.forEach((off, idx) => {
        const a = baseAngle + off;
        traceSingle(
          scene.prism.x + Math.cos(a) * (scene.prism.size + 4),
          scene.prism.y + Math.sin(a) * (scene.prism.size + 4),
          Math.cos(a),
          Math.sin(a),
          RAINBOW_COLORS[idx],
          2.6,
          depth + 1,
        );
      });
      return;
    }

    if (hitType === 'mirror' && hitData) {
      const dot = dirX * hitData.nx + dirY * hitData.ny;
      const rx = dirX - 2 * dot * hitData.nx;
      const ry = dirY - 2 * dot * hitData.ny;
      const incCos = Math.min(1, Math.max(-1, -(dirX * hitData.nx + dirY * hitData.ny)));
      const angleDeg = Math.round((Math.acos(incCos) * 180) / Math.PI);
      reflections.push({
        x: hitData.x,
        y: hitData.y,
        incidentDeg: angleDeg,
        reflectedDeg: angleDeg,
      });
      traceSingle(hitData.x, hitData.y, rx, ry, color, width, depth + 1);
    }
  };

  const rad = (scene.sourceAngleDeg * Math.PI) / 180;
  traceSingle(
    scene.sourceX,
    scene.sourceY,
    Math.cos(rad),
    Math.sin(rad),
    '#FFC24F',
    4,
    0,
  );

  return { rays, reflections, hitCrystal, hitPrism };
}

export interface OpticsMission {
  id: string;
  level: number;
  title: string;
  instruction: string;
  hint: string;
  explanation: string;
  prediction?: PredictionSpec & { answer: string };
  scene: OpticsSceneInput;
  requirePrism?: boolean;
  requireBounces?: number;
}

export const OPTICS_MISSIONS: OpticsMission[] = [
  {
    id: 'sc-m1',
    level: 1,
    title: 'Misi 1: Pantulan Pertama',
    instruction:
      'Putar Cermin 1 agar sinar senter memantul ke atas tepat mengenai Kristal Hijau!',
    hint: 'Atur sudut Cermin 1 ke sekitar 135° (atau -45°) agar sinar mendatar memantul tegak lurus ke atas.',
    explanation:
      'Menurut hukum pemantulan cahaya, sudut pantul selalu sama besar dengan sudut datang (θ_pantul = θ_datang). Cermin miring 45° membelokkan sinar 90°!',
    requireBounces: 1,
    scene: {
      sourceX: 70,
      sourceY: 260,
      sourceAngleDeg: 0,
      mirrors: [
        { id: 'm1', label: 'Cermin 1', x: 340, y: 260, angleDeg: 110, halfLength: 48, enabled: true },
        { id: 'm2', label: 'Cermin 2', x: 480, y: 120, angleDeg: 45, halfLength: 48, enabled: false },
      ],
      prism: { x: 240, y: 260, size: 28, enabled: false },
      walls: [],
      crystalX: 340,
      crystalY: 85,
      crystalRadius: 24,
    },
  },
  {
    id: 'sc-m2',
    level: 2,
    title: 'Misi 2: Lewati Tembok dengan 2 Cermin',
    instruction:
      'Kristal terhalang tembok! Gunakan 2 cermin untuk membelokkan sinar melewati atas tembok menuju kristal.',
    hint: 'Arahkan Cermin 1 sekitar 135° ke atas menuju Cermin 2, lalu putar Cermin 2 sekitar 135° ke kanan mengenai kristal.',
    explanation:
      'Dua cermin yang disusun berurutan (seperti prinsip periskop kapal selam) dapat mengarahkan cahaya melewati rintangan.',
    requireBounces: 2,
    scene: {
      sourceX: 70,
      sourceY: 280,
      sourceAngleDeg: 0,
      mirrors: [
        { id: 'm1', label: 'Cermin 1', x: 240, y: 280, angleDeg: 115, halfLength: 48, enabled: true },
        { id: 'm2', label: 'Cermin 2', x: 240, y: 110, angleDeg: 115, halfLength: 48, enabled: true },
      ],
      prism: { x: 400, y: 200, size: 28, enabled: false },
      walls: [{ x1: 380, y1: 185, x2: 380, y2: 350 }],
      crystalX: 540,
      crystalY: 110,
      crystalRadius: 24,
    },
  },
  {
    id: 'sc-m3',
    level: 3,
    title: 'Misi 3: Pelangi dari Prisma Kaca',
    instruction:
      'Aktifkan Prisma Kaca di jalur sinar atau atur sudut senter agar spektrum pelangi mengenai Kristal Target!',
    hint: 'Aktifkan Prisma Kaca, lalu atur sudut senter ke 0° sehingga berkas cahaya menembus prisma dan menyebar menjadi pelangi.',
    explanation:
      'Cahaya tampak terurai (dispersi) saat menembus prisma kaca karena setiap warna memiliki pembelokan indeks bias yang sedikit berbeda!',
    prediction: {
      question: 'Saat cahaya putih menembus prisma kaca, cahaya akan?',
      options: ['Terurai Jadi Pelangi', 'Memantul 1 Warna'],
      answer: 'Terurai Jadi Pelangi',
    },
    requirePrism: true,
    scene: {
      sourceX: 70,
      sourceY: 200,
      sourceAngleDeg: -14,
      mirrors: [
        { id: 'm1', label: 'Cermin 1', x: 440, y: 310, angleDeg: 45, halfLength: 48, enabled: false },
        { id: 'm2', label: 'Cermin 2', x: 520, y: 110, angleDeg: 135, halfLength: 48, enabled: false },
      ],
      prism: { x: 290, y: 200, size: 30, enabled: true },
      walls: [],
      crystalX: 520,
      crystalY: 200,
      crystalRadius: 26,
    },
  },
];
