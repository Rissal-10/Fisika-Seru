import test from 'node:test';
import assert from 'node:assert/strict';
import { OPTICS_MISSIONS, traceOpticsScene } from './physics';

test('45-degree mirror reflects horizontal beam vertically into crystal with equal angles', () => {
  const m1 = structuredClone(OPTICS_MISSIONS[0].scene);
  m1.mirrors[0].angleDeg = 135;
  const res = traceOpticsScene(m1);

  assert.equal(res.hitCrystal, true);
  assert.equal(res.reflections.length, 1);
  assert.equal(res.reflections[0].incidentDeg, res.reflections[0].reflectedDeg);
  assert.equal(res.reflections[0].incidentDeg, 45);
});

test('two mirrors bypass obstacle wall and hit target crystal', () => {
  const m2 = structuredClone(OPTICS_MISSIONS[1].scene);
  m2.mirrors[0].angleDeg = 135;
  m2.mirrors[1].angleDeg = 135;
  const res = traceOpticsScene(m2);

  assert.equal(res.reflections.length, 2);
  assert.equal(res.hitCrystal, true);
});

test('prism disperses beam into 5 rainbow rays and hits crystal', () => {
  const m3 = structuredClone(OPTICS_MISSIONS[2].scene);
  m3.sourceAngleDeg = 0;
  const res = traceOpticsScene(m3);

  assert.equal(res.hitPrism, true);
  assert.equal(res.hitCrystal, true);
  assert.ok(res.rays.length >= 6);
});
