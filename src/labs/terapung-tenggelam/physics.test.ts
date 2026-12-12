import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_TANK_VOLUME_L,
  calculateBuoyancy,
  evaluateTankMission,
  LIQUIDS,
  TANK_ITEMS,
  TankObjectInstance,
} from './physics';
import { TANK_MISSIONS } from './missions';

test('ice floats in fresh water (1.00) and sinks in cooking oil (0.80)', () => {
  const ice = TANK_ITEMS.es;
  const inWater = calculateBuoyancy(ice.defaultMassKg, ice.defaultVolumeL, LIQUIDS.air.density);
  const inOil = calculateBuoyancy(ice.defaultMassKg, ice.defaultVolumeL, LIQUIDS.minyak.density);

  assert.equal(inWater.status, 'terapung');
  assert.ok(Math.abs(inWater.equilibriumSubmergedFraction - 0.9) < 0.01);
  assert.equal(inOil.status, 'tenggelam');
  assert.equal(inOil.equilibriumSubmergedFraction, 1);
});

test('Archimedes displacement of stone + floating wood in fresh water equals 5.0 L', () => {
  const batu = calculateBuoyancy(
    TANK_ITEMS.batu.defaultMassKg,
    TANK_ITEMS.batu.defaultVolumeL,
    LIQUIDS.air.density,
  );
  const kayu = calculateBuoyancy(
    TANK_ITEMS.kayu.defaultMassKg,
    TANK_ITEMS.kayu.defaultVolumeL,
    LIQUIDS.air.density,
  );

  const totalLevel = BASE_TANK_VOLUME_L + batu.displacedVolumeL + kayu.displacedVolumeL;
  assert.ok(Math.abs(totalLevel - 25.0) < 0.01);
});

test('custom object with equal mass and volume floats neutrally (melayang) in fresh water', () => {
  const neutral = calculateBuoyancy(4.0, 4.0, LIQUIDS.air.density);
  assert.equal(neutral.status, 'melayang');
  assert.equal(neutral.densityKgPerL, 1.0);
});

test('mission 1 passes when liquid switched to air_garam for 2 seconds', () => {
  const m1 = TANK_MISSIONS[0];
  const items: TankObjectInstance[] = [
    {
      id: 'es-1',
      type: 'es',
      label: 'Es Batu',
      massKg: 1.8,
      volumeL: 2.0,
      locked: true,
      submergedFraction: 0.75,
    },
  ];
  const fail = evaluateTankMission(m1, items, 'minyak', 22.0, 2200, 1);
  assert.equal(fail.completed, false);

  const pass = evaluateTankMission(m1, items, 'air_garam', 21.5, 2100, 1);
  assert.equal(pass.completed, true);
  assert.equal(pass.stars, 3);
});

test('plastisin ball sinks while reshaped hollow boat floats in fresh water', () => {
  const m4 = TANK_MISSIONS[3];
  const ball: TankObjectInstance[] = [
    {
      id: 'clay-1',
      type: 'plastisin',
      label: 'Plastisin',
      massKg: 3.2,
      volumeL: 2.0,
      locked: true,
      submergedFraction: 1,
    },
  ];
  assert.equal(evaluateTankMission(m4, ball, 'air', 22.0, 2000, 1).completed, false);

  const boat: TankObjectInstance[] = [{ ...ball[0], volumeL: 5.0, submergedFraction: 0.64 }];
  const res = evaluateTankMission(m4, boat, 'air', 23.2, 1900, 1);
  assert.equal(res.completed, true);
  assert.equal(res.stars, 3);
});
