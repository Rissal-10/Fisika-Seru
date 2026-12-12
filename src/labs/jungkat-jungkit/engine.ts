import Matter from 'matter-js';
import {
  calculateTorque,
  PlacedSeesawItem,
  SEESAW_ITEMS,
  SEESAW_SLOTS,
  SeesawItemType,
} from './physics';

export interface SeesawEngineState {
  items: PlacedSeesawItem[];
  gravity: number;
  gravityId: 'earth' | 'moon';
  isPlaying: boolean;
  speed: 1 | 0.4;
  showRuler: boolean;
  showForces: boolean;
  selectedRackItem: SeesawItemType | null;
  isMissionMode: boolean;
  balanceHoldRatio: number;
  missionWon: boolean;
}

export interface SeesawEngineCallbacks {
  onFrameUpdate: (angleDeg: number, dtMs: number) => void;
  onPlaceItem: (type: SeesawItemType, slot: number) => void;
  onMoveItem: (itemId: string, newSlot: number) => void;
  onRemoveItem: (itemId: string) => void;
  onHoverSlotChange: (slot: number | null) => void;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export class SeesawCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private matterEngine: Matter.Engine;
  private beamBody: Matter.Body;
  private pivotConstraint: Matter.Constraint;
  private rafId: number | null = null;
  private lastTime = 0;
  private state: SeesawEngineState;
  private callbacks: SeesawEngineCallbacks;

  private width = 800;
  private height = 460;
  private pivotX = 400;
  private pivotY = 275;
  private beamLength = 560;
  private slotSpacing = 62;

  private draggingItemId: string | null = null;
  private dragPointer: { x: number; y: number } | null = null;
  private hoveredSlot: number | null = null;
  private confetti: ConfettiParticle[] = [];
  private confettiSpawned = false;
  private isDirty = true;
  private lastRenderTime = 0;

  constructor(
    canvas: HTMLCanvasElement,
    initialState: SeesawEngineState,
    callbacks: SeesawEngineCallbacks,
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
      gravity: { x: 0, y: 1, scale: 0.001 },
    });

    this.beamBody = Matter.Bodies.rectangle(this.pivotX, this.pivotY, this.beamLength, 18, {
      density: 0.005,
      frictionAir: 0.08,
      inertia: 140000,
    });

    this.pivotConstraint = Matter.Constraint.create({
      pointA: { x: this.pivotX, y: this.pivotY },
      bodyB: this.beamBody,
      pointB: { x: 0, y: 0 },
      stiffness: 1,
      length: 0,
    });

    Matter.World.add(this.matterEngine.world, [this.beamBody, this.pivotConstraint]);

    this.resize();
    this.attachPointerEvents();
    this.startLoop();
  }

  public updateState(next: SeesawEngineState) {
    const wasWon = this.state.missionWon;
    this.state = next;
    this.isDirty = true;
    if (next.missionWon && !wasWon && !this.confettiSpawned) {
      this.spawnConfetti();
      this.confettiSpawned = true;
    } else if (!next.missionWon) {
      this.confettiSpawned = false;
    }
  }

  public resetBeam() {
    Matter.Body.setAngle(this.beamBody, 0);
    Matter.Body.setAngularVelocity(this.beamBody, 0);
    this.confetti = [];
    this.confettiSpawned = false;
    this.isDirty = true;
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

    this.pivotX = w / 2;
    this.pivotY = Math.round(h * 0.62);
    this.beamLength = Math.min(w - 88, 620);
    this.slotSpacing = (this.beamLength * 0.88) / 8;

    this.pivotConstraint.pointA = { x: this.pivotX, y: this.pivotY };
    Matter.Body.setPosition(this.beamBody, { x: this.pivotX, y: this.pivotY });
  }

  public getSlotFromCanvasX(canvasX: number): number | null {
    const dx = canvasX - this.pivotX;
    let bestSlot: number | null = null;
    let bestDist = Infinity;
    for (const slot of SEESAW_SLOTS) {
      const slotX = slot * this.slotSpacing;
      const dist = Math.abs(dx - slotX);
      if (dist < bestDist && dist <= this.slotSpacing * 0.68) {
        bestDist = dist;
        bestSlot = slot;
      }
    }
    return bestSlot;
  }

  private getSlotWorldCoords(slot: number, yOffset = -12): { x: number; y: number } {
    const angle = this.beamBody.angle;
    const localX = slot * this.slotSpacing;
    return {
      x: this.pivotX + localX * Math.cos(angle) - yOffset * Math.sin(angle),
      y: this.pivotY + localX * Math.sin(angle) + yOffset * Math.cos(angle),
    };
  }

  private findItemAtPoint(px: number, py: number): PlacedSeesawItem | null {
    for (let i = this.state.items.length - 1; i >= 0; i--) {
      const item = this.state.items[i];
      if (item.locked) continue;
      const pos = this.getSlotWorldCoords(item.position, -30);
      const dist = Math.hypot(px - pos.x, py - pos.y);
      if (dist <= 32) {
        return item;
      }
    }
    return null;
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.isDirty = true;
    const pt = this.getCanvasPoint(e);
    const hitItem = this.findItemAtPoint(pt.x, pt.y);
    if (hitItem) {
      this.draggingItemId = hitItem.id;
      this.dragPointer = pt;
      this.canvas.setPointerCapture(e.pointerId);
      return;
    }

    // If student selected an item from the bottom rack, clicking near a slot places it!
    if (this.state.selectedRackItem) {
      const slot = this.getSlotFromCanvasX(pt.x);
      if (slot !== null) {
        this.callbacks.onPlaceItem(this.state.selectedRackItem, slot);
      }
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const pt = this.getCanvasPoint(e);
    const slot = this.getSlotFromCanvasX(pt.x);
    if (slot !== this.hoveredSlot) {
      this.hoveredSlot = slot;
      this.isDirty = true;
      this.callbacks.onHoverSlotChange(slot);
    }
    if (this.draggingItemId) {
      this.dragPointer = pt;
      this.isDirty = true;
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.draggingItemId) return;
    this.isDirty = true;
    const pt = this.getCanvasPoint(e);
    const targetId = this.draggingItemId;
    this.draggingItemId = null;
    this.dragPointer = null;

    if (this.canvas.hasPointerCapture(e.pointerId)) {
      this.canvas.releasePointerCapture(e.pointerId);
    }

    // If dropped near the beam horizontally and vertically, move to slot; otherwise remove
    const nearBeamY = Math.abs(pt.y - this.pivotY) < 135;
    const slot = nearBeamY ? this.getSlotFromCanvasX(pt.x) : null;
    if (slot !== null) {
      this.callbacks.onMoveItem(targetId, slot);
    } else {
      this.callbacks.onRemoveItem(targetId);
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

  private spawnConfetti() {
    const colors = ['#1F3B60', '#FFC24F', '#2E9B6B', '#E05A47', '#2B7A9B'];
    for (let i = 0; i < 42; i++) {
      this.confetti.push({
        x: this.pivotX + (Math.random() - 0.5) * 260,
        y: this.pivotY - 120 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 5.2,
        vy: -Math.random() * 5 - 1.5,
        color: colors[i % colors.length],
        size: 5 + Math.random() * 5,
        life: 1,
      });
    }
    this.isDirty = true;
  }

  private startLoop() {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - this.lastTime;
      const minInterval = this.isDirty || this.draggingItemId ? 16 : 28;
      if (elapsed < minInterval) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      const rawDt = Math.min(40, Math.max(8, elapsed));
      this.lastTime = now;
      const dt = rawDt * this.state.speed;

      const needsRender = this.stepPhysics(dt);
      if (needsRender || this.isDirty || now - this.lastRenderTime > 120) {
        this.render();
        this.lastRenderTime = now;
        this.isDirty = false;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stepPhysics(dtMs: number): boolean {
    const torqueSummary = calculateTorque(this.state.items, this.state.gravity);
    let activeMotion = false;

    if (this.state.isPlaying) {
      const targetRad = (torqueSummary.targetAngleDeg * Math.PI) / 180;
      const currentAngle = this.beamBody.angle;
      const angleDiff = targetRad - currentAngle;
      const angularVel = this.beamBody.angularVelocity;

      if (Math.abs(angleDiff) < 0.002 && Math.abs(angularVel) < 0.0006) {
        if (Math.abs(angleDiff) > 0) {
          Matter.Body.setAngle(this.beamBody, targetRad);
          Matter.Body.setAngularVelocity(this.beamBody, 0);
          activeMotion = true;
        }
      } else {
        activeMotion = true;
        // Smooth spring-damper torque using Matter.js body properties
        const springK = 0.014 * (dtMs / 16.67);
        const damping = 0.82;
        const nextVel = angularVel * damping + angleDiff * springK;
        Matter.Body.setAngularVelocity(this.beamBody, nextVel);

        let remaining = dtMs;
        while (remaining > 0) {
          const step = Math.min(16, remaining);
          Matter.Engine.update(this.matterEngine, step);
          remaining -= step;
        }

        // Keep beam centered on fulcrum and clamped within physical stoppers
        const maxRad = (18 * Math.PI) / 180;
        if (this.beamBody.angle > maxRad) {
          Matter.Body.setAngle(this.beamBody, maxRad);
          Matter.Body.setAngularVelocity(this.beamBody, 0);
        } else if (this.beamBody.angle < -maxRad) {
          Matter.Body.setAngle(this.beamBody, -maxRad);
          Matter.Body.setAngularVelocity(this.beamBody, 0);
        }
        Matter.Body.setPosition(this.beamBody, { x: this.pivotX, y: this.pivotY });
      }
    }

    // Update confetti
    if (this.confetti.length > 0) {
      activeMotion = true;
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const p = this.confetti[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.life -= 0.012;
        if (p.life <= 0) {
          this.confetti.splice(i, 1);
        }
      }
    }

    const angleDeg = (this.beamBody.angle * 180) / Math.PI;
    this.callbacks.onFrameUpdate(angleDeg, this.state.isPlaying ? dtMs : 0);

    return (
      activeMotion ||
      this.draggingItemId !== null ||
      (this.state.isMissionMode && !this.state.missionWon && this.state.balanceHoldRatio > 0)
    );
  }

  private render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const isMoon = this.state.gravityId === 'moon';

    // 1. Background
    ctx.clearRect(0, 0, w, h);
    if (isMoon) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#152842');
      grad.addColorStop(1, '#1F3B60');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle moon stars & craters floor
      ctx.fillStyle = 'rgba(245, 234, 216, 0.55)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 97) % (w - 40)) + 20;
        const sy = ((i * 53) % Math.max(80, this.pivotY - 80)) + 16;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 2) + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2B466B';
      ctx.fillRect(0, this.pivotY + 95, w, h - (this.pivotY + 95));
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#FFFBF2');
      grad.addColorStop(1, '#F5EAD8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Classroom floor
      ctx.fillStyle = '#E2D3BC';
      ctx.fillRect(0, this.pivotY + 95, w, h - (this.pivotY + 95));
      ctx.fillStyle = '#D2BFA3';
      ctx.fillRect(0, this.pivotY + 95, w, 3);
    }

    // 2. Angle & Balance Indicator at top center
    const angleDeg = (this.beamBody.angle * 180) / Math.PI;
    const isBalanced = Math.abs(angleDeg) <= 2 && this.state.items.length > 0;

    // 3. Fulcrum Triangle
    const baseY = this.pivotY + 95;
    if (isBalanced) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.pivotX, this.pivotY, 34, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(46, 155, 107, 0.2)';
      ctx.fill();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.moveTo(this.pivotX, this.pivotY - 4);
    ctx.lineTo(this.pivotX - 42, baseY);
    ctx.lineTo(this.pivotX + 42, baseY);
    ctx.closePath();
    ctx.fillStyle = '#B45309';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#78350F';
    ctx.stroke();

    // 4. Optional Ruler / Meteran Jarak below beam
    if (this.state.showRuler) {
      this.drawRuler(isMoon);
    }

    // 5. Seesaw Wooden Beam (rotated by Matter.js angle)
    ctx.save();
    ctx.translate(this.pivotX, this.pivotY);
    ctx.rotate(this.beamBody.angle);

    // Beam shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    this.roundRect(ctx, -this.beamLength / 2, -5, this.beamLength, 20, 9);
    ctx.fill();

    // Beam body
    const woodGrad = ctx.createLinearGradient(0, -10, 0, 10);
    woodGrad.addColorStop(0, '#FBBF24');
    woodGrad.addColorStop(1, '#D97706');
    ctx.fillStyle = woodGrad;
    this.roundRect(ctx, -this.beamLength / 2, -10, this.beamLength, 20, 9);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#92400E';
    ctx.stroke();

    // Slot markers (-4 .. +4)
    for (const slot of SEESAW_SLOTS) {
      const sx = slot * this.slotSpacing;
      const isHovered = this.hoveredSlot === slot && (this.state.selectedRackItem || this.draggingItemId);

      ctx.beginPath();
      ctx.arc(sx, 0, isHovered ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isHovered ? '#2B7A9B' : '#FFFBF2';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = isHovered ? '#1F3B60' : '#92400E';
      ctx.stroke();

      if (isHovered) {
        ctx.beginPath();
        ctx.arc(sx, -24, 18, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(43, 122, 155, 0.6)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Center pivot pin
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fillStyle = isBalanced ? '#2E9B6B' : '#F5EAD8';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1F3B60';
    ctx.stroke();

    ctx.restore();

    // 6. Placed Items on Beam
    for (const item of this.state.items) {
      const isBeingDragged = this.draggingItemId === item.id && this.dragPointer;
      const coords = isBeingDragged
        ? this.dragPointer!
        : this.getSlotWorldCoords(item.position, -10);

      this.drawItem(
        item.type,
        coords.x,
        coords.y,
        isBeingDragged ? 0 : this.beamBody.angle,
        item.locked,
        isMoon,
      );

      if (this.state.showForces && !isBeingDragged) {
        const forceN = item.mass * this.state.gravity;
        this.drawForceArrow(coords.x, coords.y + 8, forceN, isMoon);
      }
    }

    // Upward fulcrum reaction force arrow when showForces is active
    if (this.state.showForces && this.state.items.length > 0) {
      const totalForceN =
        this.state.items.reduce((sum, it) => sum + it.mass, 0) * this.state.gravity;
      this.drawFulcrumArrow(this.pivotX, this.pivotY + 14, totalForceN, isMoon);
    }

    // 7. Mission Hold Progress Bar (if Mission Mode and balancing)
    if (this.state.isMissionMode && this.state.balanceHoldRatio > 0 && !this.state.missionWon) {
      const barW = 210;
      const barX = this.pivotX - barW / 2;
      const barY = 22;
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
      this.roundRect(ctx, barX, barY + 12, barW * this.state.balanceHoldRatio, 8, 4);
      ctx.fill();

      ctx.fillStyle = '#1E6B49';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Tahan Seimbang...', this.pivotX, barY + 6);
    }

    // 8. Confetti
    for (const p of this.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
      ctx.restore();
    }
  }

  private drawRuler(isMoon: boolean) {
    const ctx = this.ctx;
    const y = this.pivotY + 118;
    const halfSpan = 4 * this.slotSpacing;

    ctx.save();
    ctx.strokeStyle = isMoon ? '#94A3B8' : '#526785';
    ctx.fillStyle = isMoon ? '#F5EAD8' : '#1F3B60';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(this.pivotX - halfSpan - 12, y);
    ctx.lineTo(this.pivotX + halfSpan + 12, y);
    ctx.stroke();

    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';

    for (let m = -4; m <= 4; m++) {
      const tx = this.pivotX + m * this.slotSpacing;
      ctx.beginPath();
      ctx.moveTo(tx, y - 6);
      ctx.lineTo(tx, y + 6);
      ctx.stroke();

      const label = m === 0 ? '0' : `${Math.abs(m)}m`;
      ctx.fillText(label, tx, y + 20);
    }
    ctx.restore();
  }

  private drawForceArrow(x: number, startY: number, forceN: number, isMoon: boolean) {
    const ctx = this.ctx;
    const len = Math.min(84, Math.max(24, forceN * 0.72));
    const endY = startY + len;

    ctx.save();
    ctx.strokeStyle = '#E05A47';
    ctx.fillStyle = '#E05A47';
    ctx.lineWidth = 3.5;

    ctx.beginPath();
    ctx.moveTo(x, startY);
    ctx.lineTo(x, endY - 8);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, endY);
    ctx.lineTo(x - 6, endY - 10);
    ctx.lineTo(x + 6, endY - 10);
    ctx.closePath();
    ctx.fill();

    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isMoon ? '#FCA5A5' : '#B83E2D';
    ctx.fillText(`${forceN.toFixed(1)} N`, x, endY + 14);
    ctx.restore();
  }

  private drawFulcrumArrow(x: number, startY: number, totalForceN: number, isMoon: boolean) {
    const ctx = this.ctx;
    const len = Math.min(72, Math.max(26, totalForceN * 0.4));
    const tipY = startY - len;

    ctx.save();
    ctx.strokeStyle = '#2E9B6B';
    ctx.fillStyle = '#2E9B6B';
    ctx.lineWidth = 3.5;

    ctx.beginPath();
    ctx.moveTo(x, startY + 24);
    ctx.lineTo(x, tipY + 8);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, tipY);
    ctx.lineTo(x - 6, tipY + 10);
    ctx.lineTo(x + 6, tipY + 10);
    ctx.closePath();
    ctx.fill();

    const label = `↑ ${totalForceN.toFixed(1)} N`;
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    const boxW = ctx.measureText(label).width + 12;
    ctx.fillStyle = isMoon ? 'rgba(21, 40, 66, 0.94)' : 'rgba(255, 251, 242, 0.96)';
    ctx.strokeStyle = '#2E9B6B';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, x - boxW / 2, startY + 26, boxW, 20, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = isMoon ? '#6EE7B7' : '#1E6B49';
    ctx.fillText(label, x, startY + 40);
    ctx.restore();
  }

  private drawItem(
    type: SeesawItemType,
    x: number,
    y: number,
    angleRad: number,
    locked: boolean,
    isMoon: boolean,
  ) {
    const ctx = this.ctx;
    const def = SEESAW_ITEMS[type];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);

    if (type === 'kucing') {
      // Cute orange cat sitting on plank
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      // Body
      ctx.beginPath();
      ctx.ellipse(0, -16, 15, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail
      ctx.beginPath();
      ctx.moveTo(12, -8);
      ctx.quadraticCurveTo(25, -14, 21, -26);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#92400E';
      // Head
      ctx.beginPath();
      ctx.arc(0, -34, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#FBBF24';
      ctx.fill();
      ctx.stroke();
      // Ears
      ctx.beginPath();
      ctx.moveTo(-10, -40);
      ctx.lineTo(-12, -52);
      ctx.lineTo(-3, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, -40);
      ctx.lineTo(12, -52);
      ctx.lineTo(3, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Eyes & nose (surprised when plank tilts steeply)
      const isSteep = Math.abs(this.beamBody.angle) >= 0.19;
      if (isSteep) {
        ctx.fillStyle = '#FFFBF2';
        ctx.beginPath();
        ctx.arc(-4.5, -35, 3.2, 0, Math.PI * 2);
        ctx.arc(4.5, -35, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1F3B60';
        ctx.beginPath();
        ctx.arc(-4.5, -35, 1.4, 0, Math.PI * 2);
        ctx.arc(4.5, -35, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E05A47';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -29.5, 2.3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(-4, -35, 1.8, 0, Math.PI * 2);
        ctx.arc(4, -35, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(0, -31, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'semangka') {
      // Striped green watermelon
      ctx.beginPath();
      ctx.arc(0, -22, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#065F46';
      ctx.stroke();
      // Stripes
      ctx.strokeStyle = '#047857';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-6, -22, 18, -1.1, 1.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, -22, 18, Math.PI - 1.1, Math.PI + 1.1);
      ctx.stroke();
      // Stem curl
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.quadraticCurveTo(6, -52, 10, -48);
      ctx.stroke();
    } else if (type === 'beras') {
      // Heavy burlap rice sack
      ctx.fillStyle = '#FDE68A';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      this.roundRect(ctx, -23, -46, 46, 46, 12);
      ctx.fill();
      ctx.stroke();
      // Tie neck
      ctx.fillStyle = '#D97706';
      this.roundRect(ctx, -12, -52, 24, 9, 4);
      ctx.fill();
      ctx.stroke();
      // Label
      ctx.fillStyle = '#78350F';
      ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BERAS', 0, -21);
    } else {
      // Mystery Box
      ctx.fillStyle = '#6366F1';
      ctx.strokeStyle = '#312E81';
      ctx.lineWidth = 2;
      this.roundRect(ctx, -21, -42, 42, 42, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 22px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', 0, -14);
    }

    // Mass Tag above item
    const labelText = def.hideMassLabel ? '? kg' : `${def.mass} kg`;
    ctx.fillStyle = isMoon ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = locked ? '#F59E0B' : '#CBD5E1';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, -22, -74, 44, 20, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isMoon ? '#F8FAFC' : '#1E293B';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(locked ? `🔒${labelText}` : labelText, 0, -60);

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
