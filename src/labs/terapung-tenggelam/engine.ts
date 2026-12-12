import Matter from 'matter-js';
import {
  BASE_TANK_VOLUME_L,
  calculateBuoyancy,
  LiquidId,
  LIQUIDS,
  MAX_TANK_SCALE_L,
  TANK_ITEMS,
  TankItemType,
  TankObjectInstance,
} from './physics';

export interface TankEngineState {
  items: TankObjectInstance[];
  liquidId: LiquidId;
  isPlaying: boolean;
  speed: 1 | 0.4;
  showReadouts: boolean;
  showForces: boolean;
  isMissionMode: boolean;
  holdRatio: number;
  missionWon: boolean;
}

export interface TankEngineCallbacks {
  onWaterLevelUpdate: (waterLevelL: number, updatedItems: TankObjectInstance[], dtMs: number) => void;
  onSplash: () => void;
  onRemoveItem: (itemId: string) => void;
}

interface PhysicsItemEntry {
  data: TankObjectInstance;
  body: Matter.Body;
  radiusPx: number;
  widthPx: number;
  heightPx: number;
  wasInLiquid: boolean;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface ConfettiDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export class TankCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private matterEngine: Matter.Engine;
  private walls: Matter.Body[] = [];
  private entries = new Map<string, PhysicsItemEntry>();

  private state: TankEngineState;
  private callbacks: TankEngineCallbacks;
  private rafId: number | null = null;
  private lastTime = 0;

  private width = 800;
  private height = 460;
  private tankLeft = 220;
  private tankRight = 580;
  private tankTop = 95;
  private tankBottom = 415;

  private currentWaterLevelL = BASE_TANK_VOLUME_L;
  private wavePhase = 0;
  private waveAmplitude = 0;
  private splashes: SplashDrop[] = [];
  private confetti: ConfettiDot[] = [];
  private confettiSpawned = false;

  private draggingId: string | null = null;
  private dragTarget: { x: number; y: number } | null = null;
  private isDirty = true;
  private lastRenderTime = 0;

  constructor(
    canvas: HTMLCanvasElement,
    initialState: TankEngineState,
    callbacks: TankEngineCallbacks,
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = context;
    this.state = initialState;
    this.callbacks = callbacks;

    this.matterEngine = Matter.Engine.create({
      gravity: { x: 0, y: 0, scale: 0.001 },
    });

    this.resize();
    this.syncItems(initialState.items);
    this.attachPointerEvents();
    this.startLoop();
  }

  private getTankGeometry() {
    const tankW = Math.min(440, Math.max(260, this.width * 0.56));
    const tankH = Math.min(340, Math.max(250, this.height * 0.72));
    this.tankLeft = Math.round((this.width - tankW) / 2);
    this.tankRight = this.tankLeft + tankW;
    this.tankBottom = Math.round(this.height - 34);
    this.tankTop = this.tankBottom - tankH;
  }

  private rebuildWalls() {
    if (this.walls.length > 0) {
      Matter.World.remove(this.matterEngine.world, this.walls);
    }
    const wallThick = 40;
    const tankW = this.tankRight - this.tankLeft;
    const tankH = this.tankBottom - this.tankTop;
    const floor = Matter.Bodies.rectangle(
      (this.tankLeft + this.tankRight) / 2,
      this.tankBottom + wallThick / 2,
      tankW + wallThick * 2,
      wallThick,
      { isStatic: true, restitution: 0.15, friction: 0.4 },
    );
    const leftWall = Matter.Bodies.rectangle(
      this.tankLeft - wallThick / 2,
      (this.tankTop + this.tankBottom) / 2 - 40,
      wallThick,
      tankH + 140,
      { isStatic: true, restitution: 0.2 },
    );
    const rightWall = Matter.Bodies.rectangle(
      this.tankRight + wallThick / 2,
      (this.tankTop + this.tankBottom) / 2 - 40,
      wallThick,
      tankH + 140,
      { isStatic: true, restitution: 0.2 },
    );
    this.walls = [floor, leftWall, rightWall];
    Matter.World.add(this.matterEngine.world, this.walls);
  }

  public resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? 800));
    const h = Math.max(360, Math.floor(rect?.height ?? 460));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.getTankGeometry();
    this.rebuildWalls();
  }

  private getItemDimensions(type: TankItemType, volumeL: number) {
    if (type === 'besi') {
      const r = 22;
      return { radiusPx: r, widthPx: r * 2, heightPx: r * 2 };
    }
    if (type === 'batu') {
      return { radiusPx: 26, widthPx: 54, heightPx: 44 };
    }
    if (type === 'es') {
      return { radiusPx: 25, widthPx: 48, heightPx: 48 };
    }
    if (type === 'kayu') {
      return { radiusPx: 32, widthPx: 74, heightPx: 48 };
    }
    if (type === 'plastisin') {
      return volumeL >= 4.0
        ? { radiusPx: 36, widthPx: 92, heightPx: 38 }
        : { radiusPx: 24, widthPx: 48, heightPx: 44 };
    }
    // Custom item scales smoothly with volumeL (1..10 L)
    const scale = 36 + Math.sqrt(volumeL) * 14;
    return {
      radiusPx: scale / 2,
      widthPx: Math.round(scale * 1.1),
      heightPx: Math.round(scale * 0.9),
    };
  }

  public updateState(next: TankEngineState) {
    const wasWon = this.state.missionWon;
    const liquidChanged = next.liquidId !== this.state.liquidId;
    this.state = next;
    this.isDirty = true;
    this.syncItems(next.items);

    if (liquidChanged && this.entries.size > 0) {
      this.waveAmplitude = Math.max(this.waveAmplitude, 1.6);
    }

    if (next.missionWon && !wasWon && !this.confettiSpawned) {
      this.spawnConfetti();
      this.confettiSpawned = true;
    } else if (!next.missionWon) {
      this.confettiSpawned = false;
    }
  }

  private syncItems(items: TankObjectInstance[]) {
    const activeIds = new Set(items.map((i) => i.id));

    // Remove deleted items
    for (const [id, entry] of this.entries.entries()) {
      if (!activeIds.has(id)) {
        Matter.World.remove(this.matterEngine.world, entry.body);
        this.entries.delete(id);
      }
    }

    // Add or update items
    const tankCenterX = (this.tankLeft + this.tankRight) / 2;
    let spawnOffset = 0;

    for (const item of items) {
      const existing = this.entries.get(item.id);
      const dims = this.getItemDimensions(item.type, item.volumeL);

      if (!existing) {
        const offsetX = ((this.entries.size % 3) - 1) * 58 + spawnOffset * 12;
        spawnOffset++;
        const spawnX = Math.max(
          this.tankLeft + 46,
          Math.min(this.tankRight - 46, tankCenterX + offsetX),
        );
        const spawnY = this.tankTop - 10;

        const body =
          item.type === 'besi'
            ? Matter.Bodies.circle(spawnX, spawnY, dims.radiusPx, {
                restitution: 0.15,
                friction: 0.3,
                frictionAir: 0.02,
                mass: Math.max(0.5, item.massKg),
              })
            : Matter.Bodies.rectangle(spawnX, spawnY, dims.widthPx, dims.heightPx, {
                restitution: 0.12,
                friction: 0.35,
                frictionAir: 0.02,
                chamfer: { radius: item.type === 'batu' ? 16 : 7 },
                mass: Math.max(0.5, item.massKg),
              });

        Matter.World.add(this.matterEngine.world, body);
        this.entries.set(item.id, {
          data: item,
          body,
          ...dims,
          wasInLiquid: false,
        });
      } else {
        const sizeChanged =
          Math.abs(existing.widthPx - dims.widthPx) > 2 ||
          Math.abs(existing.heightPx - dims.heightPx) > 2;
        if (sizeChanged) {
          const sx = dims.widthPx / existing.widthPx;
          const sy = dims.heightPx / existing.heightPx;
          Matter.Body.scale(existing.body, sx, sy);
          existing.widthPx = dims.widthPx;
          existing.heightPx = dims.heightPx;
          existing.radiusPx = dims.radiusPx;
        }
        Matter.Body.setMass(existing.body, Math.max(0.5, item.massKg));
        existing.data = item;
      }
    }
  }

  public resetTank() {
    for (const entry of this.entries.values()) {
      Matter.World.remove(this.matterEngine.world, entry.body);
    }
    this.entries.clear();
    this.splashes = [];
    this.confetti = [];
    this.confettiSpawned = false;
    this.currentWaterLevelL = BASE_TANK_VOLUME_L;
    this.waveAmplitude = 0;
    this.isDirty = true;
  }

  private volumeToY(volumeL: number): number {
    const tankH = this.tankBottom - this.tankTop;
    const ratio = Math.max(0, Math.min(1, volumeL / MAX_TANK_SCALE_L));
    return this.tankBottom - ratio * tankH;
  }

  private getCanvasPoint(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.isDirty = true;
    const pt = this.getCanvasPoint(e);
    for (const [id, entry] of this.entries.entries()) {
      if (entry.data.locked) continue;
      const dist = Math.hypot(pt.x - entry.body.position.x, pt.y - entry.body.position.y);
      if (dist <= Math.max(entry.widthPx, entry.heightPx) * 0.65) {
        this.draggingId = id;
        this.dragTarget = pt;
        this.canvas.setPointerCapture(e.pointerId);
        return;
      }
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.draggingId) return;
    const pt = this.getCanvasPoint(e);
    this.dragTarget = pt;
    if (pt.y > this.volumeToY(this.currentWaterLevelL) - 10) {
      this.waveAmplitude = Math.max(this.waveAmplitude, 1.2);
    }
    this.isDirty = true;
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.draggingId) return;
    this.isDirty = true;
    const pt = this.getCanvasPoint(e);
    const id = this.draggingId;
    this.draggingId = null;
    this.dragTarget = null;
    if (this.canvas.hasPointerCapture(e.pointerId)) {
      this.canvas.releasePointerCapture(e.pointerId);
    }
    // If dragged outside tank horizontally, remove item
    if (pt.x < this.tankLeft - 30 || pt.x > this.tankRight + 30) {
      this.callbacks.onRemoveItem(id);
    }
  };

  private attachPointerEvents() {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  private detachPointerEvents() {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private spawnSplash(x: number, y: number) {
    this.callbacks.onSplash();
    this.waveAmplitude = Math.max(this.waveAmplitude, 3.0);
    for (let i = 0; i < 14; i++) {
      this.splashes.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y - 4,
        vx: (Math.random() - 0.5) * 3.8,
        vy: -Math.random() * 4.5 - 1.5,
        r: 2.5 + Math.random() * 3,
        alpha: 0.9,
      });
    }
  }

  private spawnConfetti() {
    const colors = ['#1F3B60', '#FFC24F', '#2E9B6B', '#E05A47', '#2B7A9B'];
    const cx = (this.tankLeft + this.tankRight) / 2;
    for (let i = 0; i < 40; i++) {
      this.confetti.push({
        x: cx + (Math.random() - 0.5) * 200,
        y: this.tankTop + 20,
        vx: (Math.random() - 0.5) * 5,
        vy: -Math.random() * 4.5 - 1.2,
        color: colors[i % colors.length],
        size: 5 + Math.random() * 4,
        life: 1,
      });
    }
  }

  private startLoop() {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - this.lastTime;
      let totalSpeed = 0;
      for (const entry of this.entries.values()) {
        totalSpeed += Math.abs(entry.body.velocity.x) + Math.abs(entry.body.velocity.y);
      }
      const hasActiveMotion =
        this.isDirty ||
        this.draggingId !== null ||
        this.splashes.length > 0 ||
        this.confetti.length > 0 ||
        this.waveAmplitude > 0.04 ||
        totalSpeed > 0.04;
      const minInterval = hasActiveMotion ? 28 : 140;
      if (elapsed < minInterval) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }

      const rawDt = Math.min(36, Math.max(8, elapsed));
      this.lastTime = now;
      const dt = rawDt * this.state.speed;
      this.stepPhysics(dt);

      if (hasActiveMotion || now - this.lastRenderTime > 140) {
        this.render();
        this.lastRenderTime = now;
        this.isDirty = false;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stepPhysics(dtMs: number) {
    const liquid = LIQUIDS[this.state.liquidId];
    const surfaceY = this.volumeToY(this.currentWaterLevelL);
    let displacedSum = 0;

    if (this.state.isPlaying) {
      if (this.waveAmplitude > 0.04) {
        this.wavePhase += 0.14 * this.state.speed;
        this.waveAmplitude *= Math.pow(0.91, dtMs / 16);
        if (this.waveAmplitude <= 0.04) {
          this.waveAmplitude = 0;
        }
      }

      let remaining = dtMs;
      while (remaining > 0) {
        const step = Math.min(16, remaining);
        remaining -= step;
        const gravAccel = 0.0011;

        for (const [id, entry] of this.entries.entries()) {
          const body = entry.body;

          if (this.draggingId === id && this.dragTarget) {
            const clampedX = Math.max(
              this.tankLeft + 26,
              Math.min(this.tankRight - 26, this.dragTarget.x),
            );
            const clampedY = Math.max(40, Math.min(this.tankBottom - 20, this.dragTarget.y));
            Matter.Body.setPosition(body, { x: clampedX, y: clampedY });
            Matter.Body.setVelocity(body, { x: 0, y: 0 });
            continue;
          }

          const topY = body.bounds.min.y;
          const bottomY = body.bounds.max.y;
          const itemH = Math.max(12, bottomY - topY);

          let submergedFrac = 0;
          if (bottomY > surfaceY) {
            submergedFrac = Math.min(1, Math.max(0, (bottomY - surfaceY) / itemH));
          }

          if (submergedFrac > 0.08 && !entry.wasInLiquid && body.velocity.y > 0.9) {
            this.spawnSplash(body.position.x, surfaceY);
          }
          entry.wasInLiquid = submergedFrac > 0.05;

          entry.data = {
            ...entry.data,
            submergedFraction: submergedFrac,
          };

          const calc = calculateBuoyancy(
            entry.data.massKg,
            entry.data.volumeL,
            liquid.density,
          );

          // Net vertical acceleration: gravity downward minus Archimedes buoyancy upward
          const netFactor =
            submergedFrac > 0
              ? 1 - (liquid.density / Math.max(0.05, calc.densityKgPerL)) * submergedFrac
              : 1;

          let forceY = body.mass * gravAccel * netFactor;

          if (calc.status === 'melayang' && submergedFrac >= 0.92) {
            const midWaterY = (surfaceY + this.tankBottom) / 2;
            const dy = midWaterY - body.position.y;
            forceY = dy * body.mass * 0.000035;
          }

          const nearEquilibrium =
            submergedFrac > 0 &&
            ((calc.status === 'terapung' && Math.abs(netFactor) < 0.004) ||
              (calc.status === 'tenggelam' && body.bounds.max.y >= this.tankBottom - 2) ||
              (calc.status === 'melayang' && submergedFrac >= 0.92));

          if (
            nearEquilibrium &&
            Math.abs(body.velocity.y) < 0.06 &&
            Math.abs(body.velocity.x) < 0.06
          ) {
            forceY = 0;
            Matter.Body.setVelocity(body, { x: 0, y: 0 });
            Matter.Body.setAngularVelocity(body, 0);
            if (Math.abs(body.angle) < 0.06) {
              Matter.Body.setAngle(body, 0);
            }
          } else {
            Matter.Body.applyForce(body, body.position, {
              x: 0,
              y: forceY,
            });

            if (submergedFrac > 0) {
              Matter.Body.setVelocity(body, {
                x: body.velocity.x * (1 - 0.1 * submergedFrac),
                y: body.velocity.y * (1 - 0.22 * submergedFrac),
              });
              Matter.Body.setAngularVelocity(
                body,
                body.angularVelocity * (1 - 0.22 * submergedFrac) - body.angle * 0.04,
              );
              if (
                nearEquilibrium &&
                Math.abs(body.velocity.y) < 0.3 &&
                Math.abs(body.velocity.x) < 0.25
              ) {
                Matter.Body.setVelocity(body, {
                  x: body.velocity.x * 0.5,
                  y: body.velocity.y * 0.4,
                });
              }
            } else {
              Matter.Body.setAngularVelocity(
                body,
                body.angularVelocity * 0.96 - body.angle * 0.01,
              );
            }
          }

          if (body.position.x < this.tankLeft + 20) {
            Matter.Body.setPosition(body, { x: this.tankLeft + 20, y: body.position.y });
          } else if (body.position.x > this.tankRight - 20) {
            Matter.Body.setPosition(body, { x: this.tankRight - 20, y: body.position.y });
          }
        }

        Matter.Engine.update(this.matterEngine, step);
      }

      for (const entry of this.entries.values()) {
        displacedSum += entry.data.volumeL * entry.data.submergedFraction;
      }
    } else {
      for (const entry of this.entries.values()) {
        displacedSum += entry.data.volumeL * entry.data.submergedFraction;
      }
    }

    const targetWaterL = Math.min(MAX_TANK_SCALE_L, BASE_TANK_VOLUME_L + displacedSum);
    if (Math.abs(targetWaterL - this.currentWaterLevelL) < 0.015) {
      this.currentWaterLevelL = targetWaterL;
    } else {
      this.currentWaterLevelL += (targetWaterL - this.currentWaterLevelL) * 0.2;
    }

    // Update splash drops
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.2;
      s.alpha -= 0.028;
      if (s.alpha <= 0) this.splashes.splice(i, 1);
    }

    // Update confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.14;
      c.life -= 0.012;
      if (c.life <= 0) this.confetti.splice(i, 1);
    }

    const updatedItems = Array.from(this.entries.values()).map((e) => e.data);
    this.callbacks.onWaterLevelUpdate(
      this.currentWaterLevelL,
      updatedItems,
      this.state.isPlaying ? dtMs : 0,
    );
  }

  private render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const liquid = LIQUIDS[this.state.liquidId];
    const surfaceY = this.volumeToY(this.currentWaterLevelL);

    ctx.clearRect(0, 0, w, h);

    // 1. Lab Background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#FFFBF2');
    bg.addColorStop(1, '#F5EAD8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Lab wooden table surface
    ctx.fillStyle = '#E2D3BC';
    ctx.fillRect(0, this.tankBottom, w, h - this.tankBottom);
    ctx.fillStyle = '#D2BFA3';
    ctx.fillRect(0, this.tankBottom, w, 3);

    // 2. Tank Back Glass
    ctx.fillStyle = 'rgba(255, 251, 242, 0.9)';
    ctx.fillRect(
      this.tankLeft,
      this.tankTop,
      this.tankRight - this.tankLeft,
      this.tankBottom - this.tankTop,
    );

    // 3. Objects inside tank (rendered behind semi-transparent liquid tint!)
    for (const entry of this.entries.values()) {
      this.drawObject(entry, liquid.density);
    }

    // 4. Liquid Fill with Damped Surface Wave (settles flat for easy reading)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(this.tankLeft, this.tankBottom);
    ctx.lineTo(this.tankLeft, surfaceY);
    const segments = 24;
    const tankW = this.tankRight - this.tankLeft;
    for (let i = 0; i <= segments; i++) {
      const px = this.tankLeft + (i / segments) * tankW;
      const py =
        surfaceY +
        (this.waveAmplitude > 0
          ? Math.sin(this.wavePhase + i * 0.45) * this.waveAmplitude
          : 0);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(this.tankRight, this.tankBottom);
    ctx.closePath();

    const liqGrad = ctx.createLinearGradient(0, surfaceY, 0, this.tankBottom);
    liqGrad.addColorStop(0, liquid.fillColor);
    liqGrad.addColorStop(1, liquid.deepColor);
    ctx.fillStyle = liqGrad;
    ctx.fill();

    // Crisp liquid surface meniscus line
    ctx.strokeStyle = liquid.surfaceColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const px = this.tankLeft + (i / segments) * tankW;
      const py =
        surfaceY +
        (this.waveAmplitude > 0
          ? Math.sin(this.wavePhase + i * 0.45) * this.waveAmplitude
          : 0);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // 5. Glass Tank Frame & Graduated Volume Scale (0 L .. 35 L)
    ctx.strokeStyle = '#526785';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.tankLeft, this.tankTop);
    ctx.lineTo(this.tankLeft, this.tankBottom);
    ctx.lineTo(this.tankRight, this.tankBottom);
    ctx.lineTo(this.tankRight, this.tankTop);
    ctx.stroke();

    // Graduated Volume Ticks on Left Wall
    ctx.save();
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    for (let v = 5; v <= MAX_TANK_SCALE_L; v += 5) {
      const ty = this.volumeToY(v);
      const isBase = v === BASE_TANK_VOLUME_L;
      ctx.strokeStyle = isBase ? '#2B7A9B' : '#526785';
      ctx.lineWidth = isBase ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(this.tankLeft, ty);
      ctx.lineTo(this.tankLeft + (v % 10 === 0 ? 14 : 9), ty);
      ctx.stroke();

      ctx.fillStyle = isBase ? '#2B7A9B' : '#526785';
      ctx.fillText(`${v} L`, this.tankLeft - 8, ty + 4);
    }

    // Live Water Level Marker on Right Wall
    ctx.fillStyle = '#1F3B60';
    ctx.textAlign = 'left';
    ctx.beginPath();
    ctx.moveTo(this.tankRight + 2, surfaceY);
    ctx.lineTo(this.tankRight + 10, surfaceY - 5);
    ctx.lineTo(this.tankRight + 10, surfaceY + 5);
    ctx.closePath();
    ctx.fillStyle = liquid.surfaceColor;
    ctx.fill();

    ctx.fillStyle = '#FFFBF2';
    ctx.strokeStyle = liquid.surfaceColor;
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, this.tankRight + 14, surfaceY - 12, 64, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1F3B60';
    ctx.fillText(`${this.currentWaterLevelL.toFixed(1)} L`, this.tankRight + 22, surfaceY + 4);
    ctx.restore();

    // 6. Optional Force Vectors & Non-overlapping Readout Labels
    const placedBadges: Array<{ x: number; y: number }> = [];
    for (const entry of this.entries.values()) {
      const calc = calculateBuoyancy(
        entry.data.massKg,
        entry.data.volumeL,
        liquid.density,
      );
      if (this.state.showForces) {
        this.drawBuoyancyArrows(entry, calc.weightN, calc.maxBuoyancyN * entry.data.submergedFraction);
      }
      if (this.state.showReadouts) {
        let badgeY = entry.body.position.y - entry.heightPx / 2 - 20;
        const badgeX = entry.body.position.x;
        for (const prev of placedBadges) {
          if (Math.abs(prev.x - badgeX) < 110 && Math.abs(prev.y - badgeY) < 24) {
            badgeY = prev.y - 24;
          }
        }
        placedBadges.push({ x: badgeX, y: badgeY });
        this.drawObjectReadout(entry, calc.densityKgPerL, badgeX, badgeY);
      }
    }

    // 7. Splash droplets
    for (const s of this.splashes) {
      ctx.save();
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = liquid.surfaceColor;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Mission Hold Progress Bar
    if (this.state.isMissionMode && this.state.holdRatio > 0 && !this.state.missionWon) {
      const barW = 210;
      const barX = (this.tankLeft + this.tankRight) / 2 - barW / 2;
      const barY = 18;
      ctx.fillStyle = 'rgba(255, 251, 242, 0.96)';
      this.roundRect(ctx, barX - 6, barY - 6, barW + 12, 34, 12);
      ctx.fill();
      ctx.strokeStyle = '#2E9B6B';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#E2D3BC';
      this.roundRect(ctx, barX, barY + 12, barW, 8, 4);
      ctx.fill();

      ctx.fillStyle = '#2E9B6B';
      this.roundRect(ctx, barX, barY + 12, barW * this.state.holdRatio, 8, 4);
      ctx.fill();

      ctx.fillStyle = '#1E6B49';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Mengamati Kestabilan...', barX + barW / 2, barY + 6);
    }

    // 9. Confetti
    for (const c of this.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, c.life);
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, c.size, c.size * 0.7);
      ctx.restore();
    }
  }

  private drawObject(entry: PhysicsItemEntry, _liquidDensity: number) {
    const ctx = this.ctx;
    const { body, data, widthPx, heightPx, radiusPx } = entry;
    const def = TANK_ITEMS[data.type];

    ctx.save();
    ctx.translate(body.position.x, body.position.y);
    ctx.rotate(body.angle);

    if (data.type === 'besi') {
      const grad = ctx.createRadialGradient(-6, -6, 3, 0, 0, radiusPx);
      grad.addColorStop(0, '#94A3B8');
      grad.addColorStop(0.55, '#475569');
      grad.addColorStop(1, '#1E293B');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, radiusPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();
    } else if (data.type === 'batu') {
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      this.roundRect(ctx, -widthPx / 2, -heightPx / 2, widthPx, heightPx, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(-6, -7, 12, 5, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (data.type === 'es') {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      this.roundRect(ctx, -widthPx / 2, -heightPx / 2, widthPx, heightPx, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(6, -14);
      ctx.moveTo(-12, -14);
      ctx.lineTo(-12, 4);
      ctx.stroke();
    } else if (data.type === 'kayu') {
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2;
      this.roundRect(ctx, -widthPx / 2, -heightPx / 2, widthPx, heightPx, 6);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-widthPx / 2 + 6, -6);
      ctx.lineTo(widthPx / 2 - 6, -6);
      ctx.moveTo(-widthPx / 2 + 10, 7);
      ctx.lineTo(widthPx / 2 - 8, 7);
      ctx.stroke();
    } else if (data.type === 'plastisin') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.strokeColor;
      ctx.lineWidth = 2.5;
      if (data.volumeL >= 4.0) {
        // Hollow boat shape
        ctx.beginPath();
        ctx.moveTo(-widthPx / 2, -heightPx / 2 + 4);
        ctx.lineTo(-widthPx / 2 + 12, heightPx / 2);
        ctx.lineTo(widthPx / 2 - 12, heightPx / 2);
        ctx.lineTo(widthPx / 2, -heightPx / 2 + 4);
        ctx.lineTo(widthPx / 2 - 10, -heightPx / 2 + 4);
        ctx.lineTo(widthPx / 2 - 17, heightPx / 2 - 11);
        ctx.lineTo(-widthPx / 2 + 17, heightPx / 2 - 11);
        ctx.lineTo(-widthPx / 2 + 10, -heightPx / 2 + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Dense clay ball
        ctx.beginPath();
        ctx.arc(0, 0, radiusPx - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.strokeColor;
      ctx.lineWidth = 2;
      this.roundRect(ctx, -widthPx / 2, -heightPx / 2, widthPx, heightPx, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KUSTOM', 0, 4);
    }

    ctx.restore();
  }

  private drawObjectReadout(
    entry: PhysicsItemEntry,
    densityKgPerL: number,
    badgeX: number,
    badgeY: number,
  ) {
    const ctx = this.ctx;
    const { data } = entry;
    const x = Math.max(this.tankLeft + 58, Math.min(this.tankRight - 58, badgeX));
    const y = badgeY;

    const text = `${data.massKg.toFixed(1)}kg·${data.volumeL.toFixed(1)}L (ρ=${densityKgPerL.toFixed(2)})`;
    ctx.save();
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    const textW = ctx.measureText(text).width + 10;
    ctx.fillStyle = 'rgba(255, 251, 242, 0.96)';
    ctx.strokeStyle = '#E2D3BC';
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, x - textW / 2, y - 10, textW, 19, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1F3B60';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y + 3);
    ctx.restore();
  }

  private drawBuoyancyArrows(entry: PhysicsItemEntry, weightN: number, buoyancyN: number) {
    const ctx = this.ctx;
    const x = entry.body.position.x;
    const y = entry.body.position.y;

    // Downward gravity weight arrow (Terracotta Red)
    const wLen = Math.min(72, Math.max(20, weightN * 0.9));
    ctx.save();
    ctx.strokeStyle = '#E05A47';
    ctx.fillStyle = '#E05A47';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x - 6, y + wLen - 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 6, y + wLen);
    ctx.lineTo(x - 11, y + wLen - 9);
    ctx.lineTo(x - 1, y + wLen - 9);
    ctx.closePath();
    ctx.fill();

    // Upward Archimedes buoyancy arrow (Seafoam Green) if submerged
    if (buoyancyN > 0.5) {
      const bLen = Math.min(72, Math.max(20, buoyancyN * 0.9));
      ctx.strokeStyle = '#2E9B6B';
      ctx.fillStyle = '#2E9B6B';
      ctx.beginPath();
      ctx.moveTo(x + 6, y);
      ctx.lineTo(x + 6, y - bLen + 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 6, y - bLen);
      ctx.lineTo(x + 1, y - bLen + 9);
      ctx.lineTo(x + 11, y - bLen + 9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.detachPointerEvents();
    Matter.World.clear(this.matterEngine.world, false);
    Matter.Engine.clear(this.matterEngine);
  }
}
