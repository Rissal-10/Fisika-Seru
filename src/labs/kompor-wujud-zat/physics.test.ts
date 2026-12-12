import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatterPhase,
  HEATING_MISSIONS,
  INITIAL_HEATING_STATE,
  stepHeatingModel,
} from './physics';

test('heating model maintains flat plateau at 0C during melting and 100C during boiling', () => {
  let state = { ...INITIAL_HEATING_STATE };
  assert.equal(getMatterPhase(state), 'Padat (Es)');

  let sawMeltingPlateau = false;
  let sawBoilingPlateau = false;

  for (let i = 0; i < 400; i++) {
    state = stepHeatingModel(state, 3, 0.2);
    if (state.tempC === 0 && state.meltProgress > 0 && state.meltProgress < 1) {
      sawMeltingPlateau = true;
      assert.equal(getMatterPhase(state), 'Melebur (0 °C)');
    }
    if (state.tempC === 100 && state.boilProgress > 0 && state.boilProgress < 1) {
      sawBoilingPlateau = true;
      assert.equal(getMatterPhase(state), 'Mendidih (100 °C)');
    }
  }

  assert.equal(sawMeltingPlateau, true);
  assert.equal(sawBoilingPlateau, true);
  assert.ok(state.tempC >= 100);
});

test('heating mission 2 requires target temperature with flame off', () => {
  const m2 = HEATING_MISSIONS[1];
  const s = { tempC: 50, meltProgress: 1, boilProgress: 0, timeSec: 12 };
  assert.equal(m2.checkWin(s, 2), false);
  assert.equal(m2.checkWin(s, 0), true);
});
