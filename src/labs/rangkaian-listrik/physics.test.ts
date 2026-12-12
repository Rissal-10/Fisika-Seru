import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCUIT_MISSIONS,
  CircuitState,
  evaluateCircuit,
  evaluateCircuitMission,
} from './physics';

test('series circuit splits brightness with 2 bulbs and turns off when 1 bulb removed', () => {
  const oneBulb = evaluateCircuit({
    topology: 'seri',
    batteryCount: 2,
    mainSwitchClosed: true,
    bypassWireClosed: false,
    slotA: 'lampu',
    slotB: 'kabel',
  });
  const twoBulbs = evaluateCircuit({
    topology: 'seri',
    batteryCount: 2,
    mainSwitchClosed: true,
    bypassWireClosed: false,
    slotA: 'lampu',
    slotB: 'lampu',
  });
  const broken = evaluateCircuit({
    topology: 'seri',
    batteryCount: 2,
    mainSwitchClosed: true,
    bypassWireClosed: false,
    slotA: 'kosong',
    slotB: 'lampu',
  });

  assert.ok(oneBulb.lampABrightness > twoBulbs.lampABrightness);
  assert.equal(broken.lampBBrightness, 0);
  assert.equal(broken.isOpenCircuit, true);
});

test('parallel circuit keeps branch B lit when branch A is empty and detects short circuit', () => {
  const parallelState: CircuitState = {
    topology: 'paralel',
    batteryCount: 2,
    mainSwitchClosed: true,
    bypassWireClosed: false,
    slotA: 'kosong',
    slotB: 'lampu',
  };
  const res = evaluateCircuit(parallelState);
  assert.ok(res.lampBBrightness > 0.5);
  assert.equal(res.isShortCircuit, false);

  const m3 = evaluateCircuitMission(CIRCUIT_MISSIONS[2], parallelState, 2);
  assert.equal(m3.completed, true);
  assert.equal(m3.stars, 3);

  const shorted = evaluateCircuit({ ...parallelState, slotA: 'kabel' });
  assert.equal(shorted.isShortCircuit, true);
  assert.equal(shorted.lampBBrightness, 0);
});
