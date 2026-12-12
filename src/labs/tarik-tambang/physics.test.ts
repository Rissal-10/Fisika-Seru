import assert from 'node:assert/strict';
import test from 'node:test';
import { CART_MASS_KG, computeTugOfWar, TUG_MISSIONS } from './physics';

test('computes resultant force and acceleration accurately for 50 kg cart', () => {
  assert.equal(CART_MASS_KG, 50);

  const balanced = computeTugOfWar([150], [100, 50]);
  assert.equal(balanced.netForceN, 0);
  assert.equal(balanced.accelerationMps2, 0);
  assert.equal(balanced.direction, 'balanced');

  const accel2 = computeTugOfWar([50], [150]);
  assert.equal(accel2.netForceN, 100);
  assert.equal(accel2.accelerationMps2, 2);
  assert.equal(accel2.direction, 'right');
});

test('tug missions evaluate equilibrium and acceleration missions', () => {
  const m1 = TUG_MISSIONS[0];
  const ev1 = computeTugOfWar([150], [100, 50]);
  assert.equal(m1.checkCondition([150], [100, 50], ev1, 0, 2.2), true);
  assert.equal(m1.checkCondition([150], [150], computeTugOfWar([150], [150]), 0, 2.2), false);

  const m3 = TUG_MISSIONS[2];
  const ev3 = computeTugOfWar([50], [150]);
  assert.equal(m3.checkCondition([50], [150], ev3, 3.0, 1.8), true);
});
