import assert from 'node:assert/strict';
import test from 'node:test';
import { ROLLER_MISSIONS, simulateRollerCoaster } from './physics';

test('equal hill heights stall when friction is enabled', () => {
  const sim = simulateRollerCoaster({
    hill1HeightM: 8,
    valleyHeightM: 2,
    hill2HeightM: 8,
    planet: 'earth',
    frictionEnabled: true,
  });
  assert.equal(sim.reachedFinish, false);
  assert.ok(sim.stallProgress !== null);
});

test('higher start hill clears second hill with friction and preserves planet reachability', () => {
  const earth = simulateRollerCoaster({
    hill1HeightM: 12,
    valleyHeightM: 2,
    hill2HeightM: 9,
    planet: 'earth',
    frictionEnabled: true,
  });
  const moon = simulateRollerCoaster({
    hill1HeightM: 12,
    valleyHeightM: 2,
    hill2HeightM: 9,
    planet: 'moon',
    frictionEnabled: true,
  });

  assert.equal(earth.reachedFinish, true);
  assert.equal(moon.reachedFinish, true);
  assert.ok(earth.maxSpeedMps > moon.maxSpeedMps);
  assert.ok(moon.totalTimeSec > earth.totalTimeSec);
});

test('mission definitions evaluate accurately', () => {
  const cfg = {
    hill1HeightM: 12,
    valleyHeightM: 2,
    hill2HeightM: 9,
    planet: 'mars' as const,
    frictionEnabled: true,
  };
  const sim = simulateRollerCoaster(cfg);
  assert.equal(ROLLER_MISSIONS[0].checkWin(cfg, sim), true);
  assert.equal(ROLLER_MISSIONS[1].checkWin(cfg, sim), true);
  assert.equal(ROLLER_MISSIONS[2].checkWin(cfg, sim), true);
});
