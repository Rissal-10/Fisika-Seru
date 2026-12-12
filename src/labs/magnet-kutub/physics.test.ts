import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateCarMagnetForce, MAGNET_TEST_ITEMS } from './physics';

test('aluminium coin is classified non-magnetic while iron and steel are magnetic', () => {
  const coin = MAGNET_TEST_ITEMS.find((i) => i.id === 'koin');
  const clip = MAGNET_TEST_ITEMS.find((i) => i.id === 'klip');
  const nail = MAGNET_TEST_ITEMS.find((i) => i.id === 'paku');

  assert.equal(coin?.isMagnetic, false);
  assert.equal(clip?.isMagnetic, true);
  assert.equal(nail?.isMagnetic, true);
});

test('same poles repel forward and opposite poles attract backward', () => {
  const repel = evaluateCarMagnetForce('U', 'U', 0.5);
  const attract = evaluateCarMagnetForce('S', 'U', 0.5);

  assert.equal(repel.forceDirection, 'repel');
  assert.ok(repel.accelerationMps2 > 0);
  assert.equal(attract.forceDirection, 'attract');
  assert.ok(attract.accelerationMps2 < 0);
});
