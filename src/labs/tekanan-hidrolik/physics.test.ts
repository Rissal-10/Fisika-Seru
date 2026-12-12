import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateHydrostatic,
  calculatePascal,
  HYDRAULIC_LOADS,
  HYDRAULIC_MISSIONS,
} from './physics';

test('calculates Pascal hydraulic force multiplication accurately', () => {
  const res = calculatePascal(500, 10, 200, HYDRAULIC_LOADS.mobil.weightN);
  assert.equal(res.ratio, 20);
  assert.equal(res.f2N, 10000);
  assert.equal(res.lifted, true);

  const tooSmall = calculatePascal(400, 10, 200, HYDRAULIC_LOADS.mobil.weightN);
  assert.equal(tooSmall.lifted, false);
});

test('hydrostatic pressure rises with depth while jet range peaks at half height', () => {
  const top = calculateHydrostatic(1, 4);
  const mid = calculateHydrostatic(2, 4);
  const bottom = calculateHydrostatic(3, 4);

  assert.ok(bottom.pressureKPa > mid.pressureKPa && mid.pressureKPa > top.pressureKPa);
  assert.equal(mid.jetRangeM, 4);
  assert.ok(mid.jetRangeM > top.jetRangeM);
  assert.ok(mid.jetRangeM > bottom.jetRangeM);
});

test('hydraulic missions evaluate Pascal and Torricelli spouts', () => {
  assert.equal(
    HYDRAULIC_MISSIONS[0].checkWin({
      tab: 'pascal',
      f1N: 500,
      a1Cm2: 10,
      a2Cm2: 200,
      loadId: 'mobil',
      activeSpoutDepthM: 1,
      manometerDepthM: 2,
    }),
    true,
  );
  assert.equal(
    HYDRAULIC_MISSIONS[2].checkWin({
      tab: 'hidrostatis',
      f1N: 500,
      a1Cm2: 10,
      a2Cm2: 200,
      loadId: 'mobil',
      activeSpoutDepthM: 2,
      manometerDepthM: 2,
    }),
    true,
  );
});
