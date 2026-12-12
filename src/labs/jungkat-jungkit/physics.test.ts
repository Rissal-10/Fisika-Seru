import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePulley,
  calculateTorque,
  evaluateSeesawMission,
  GRAVITY_PRESETS,
  PlacedSeesawItem,
} from './physics';
import { SEESAW_MISSIONS } from './missions';

test('equal masses at equal opposite distances produce zero net torque and balance', () => {
  const items: PlacedSeesawItem[] = [
    { id: 'a', type: 'semangka', mass: 5, position: -2, locked: true },
    { id: 'b', type: 'semangka', mass: 5, position: 2, locked: false },
  ];

  const summary = calculateTorque(items, GRAVITY_PRESETS.earth.g);
  assert.equal(summary.netTorqueNm, 0);
  assert.equal(summary.targetAngleDeg, 0);
  assert.equal(summary.isBalanced, true);
});

test('10 kg at 1 m balances 5 kg at 2 m regardless of Earth or Moon gravity', () => {
  const items: PlacedSeesawItem[] = [
    { id: 'a', type: 'beras', mass: 10, position: -1, locked: true },
    { id: 'b', type: 'semangka', mass: 5, position: 2, locked: false },
  ];

  const earth = calculateTorque(items, GRAVITY_PRESETS.earth.g);
  const moon = calculateTorque(items, GRAVITY_PRESETS.moon.g);

  assert.equal(earth.isBalanced, true);
  assert.equal(moon.isBalanced, true);
  assert.ok(earth.leftTorqueNm > moon.leftTorqueNm);
});

test('unbalanced seesaw tilts toward heavier torque side with helpful coaching', () => {
  const items: PlacedSeesawItem[] = [
    { id: 'a', type: 'beras', mass: 10, position: -3, locked: true },
    { id: 'b', type: 'kucing', mass: 2, position: 1, locked: false },
  ];

  const summary = calculateTorque(items, GRAVITY_PRESETS.earth.g);
  assert.equal(summary.isBalanced, false);
  assert.ok(summary.targetAngleDeg < 0);
  assert.ok(summary.coachingMessage.includes('Sisi kiri turun'));
});

test('mission 3 completes after holding balance for 2000 ms with 3 stars on optimal moves', () => {
  const mission3 = SEESAW_MISSIONS[2];
  const items: PlacedSeesawItem[] = [
    { id: 'm', type: 'misteri', mass: 4, position: -2, locked: true },
    { id: 'k', type: 'kucing', mass: 2, position: 4, locked: false },
  ];

  const half = evaluateSeesawMission(mission3, items, 0.4, 1000, 1);
  assert.equal(half.completed, false);
  assert.equal(half.progressRatio, 0.5);

  const done = evaluateSeesawMission(mission3, items, 0.4, 2100, 1);
  assert.equal(done.completed, true);
  assert.equal(done.stars, 3);
});

test('pulley mechanical advantage divides effort force by number of pulleys', () => {
  const p1 = calculatePulley(12, 1, 10);
  const p2 = calculatePulley(12, 2, 10);
  const p3 = calculatePulley(12, 3, 10);
  assert.equal(p1.effortForceN, 120);
  assert.equal(p2.effortForceN, 60);
  assert.equal(p3.effortForceN, 40);
});
