import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateWaveMetrics, WAVE_MISSIONS } from './physics';

test('calculates wavelength lambda = v / f accurately', () => {
  const m = calculateWaveMetrics({
    freqHz: 340,
    amplitudePx: 50,
    medium: 'udara',
    viewMode: 'transversal',
  });
  assert.equal(m.speedMps, 340);
  assert.equal(m.wavelengthM, 1);

  const rope = calculateWaveMetrics({
    freqHz: 240,
    amplitudePx: 40,
    medium: 'tali',
    viewMode: 'transversal',
  });
  assert.equal(rope.speedMps, 120);
  assert.equal(rope.wavelengthM, 0.5);
});

test('wave missions validate pitch, loudness, and target matching', () => {
  assert.equal(
    WAVE_MISSIONS[0].checkWin({
      freqHz: 400,
      amplitudePx: 40,
      medium: 'udara',
      viewMode: 'transversal',
    }),
    true,
  );
  assert.equal(
    WAVE_MISSIONS[1].checkWin({
      freqHz: 250,
      amplitudePx: 68,
      medium: 'udara',
      viewMode: 'transversal',
    }),
    true,
  );
  assert.equal(
    WAVE_MISSIONS[2].checkWin({
      freqHz: 340,
      amplitudePx: 50,
      medium: 'udara',
      viewMode: 'transversal',
    }),
    true,
  );
});
