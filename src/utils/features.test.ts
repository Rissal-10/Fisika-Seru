import test from 'node:test';
import assert from 'node:assert/strict';
import { comparePrediction, MODULE_PREDICTIONS } from '../data/predictions';
import { getUnlockedStickers } from '../data/stickers';
import { findIndonesianVoice, hasIndonesianVoice } from './speech';
import { buildTeacherShareUrl, parseTeacherLinkParams } from './teacherMode';

test('hasIndonesianVoice hides Bacakan when only non-Indonesian voices exist', () => {
  assert.equal(hasIndonesianVoice([{ lang: 'en-US' }, { lang: 'ja-JP' }]), false);
  assert.equal(hasIndonesianVoice([]), false);
  assert.equal(hasIndonesianVoice([{ lang: 'en-US' }, { lang: 'id-ID' }]), true);
  assert.equal(findIndonesianVoice([{ lang: 'id' }])?.lang, 'id');
});

test('comparePrediction evaluates guess vs actual outcome cleanly', () => {
  assert.equal(comparePrediction(null, 'Terapung'), null);
  const ok = comparePrediction('Sampai Finis', 'Sampai Finis');
  assert.equal(ok?.matched, true);
  const miss = comparePrediction('Berhenti Sebelum Finis', 'Sampai Finis');
  assert.equal(miss?.matched, false);
  assert.match(miss?.message ?? '', /tidak mengurangi bintang/);
  assert.equal(Object.keys(MODULE_PREDICTIONS).length, 10);
});

test('teacher share links parse mission index, mission mode, and guru flag accurately', () => {
  const url = buildTeacherShareUrl('https://fisikaseru.example', 'tarik-tambang', 1);
  assert.equal(url, 'https://fisikaseru.example/?lab=tarik-tambang&mode=mission&mission=2&guru=1');
  const parsed = parseTeacherLinkParams('?lab=tarik-tambang&mode=mission&mission=2&guru=1');
  assert.deepEqual(parsed, {
    lab: 'tarik-tambang',
    mode: 'mission',
    missionIndex: 1,
    guruMode: true,
    ujianCode: null,
  });
  const parsedExam = parseTeacherLinkParams('?ujian=FS1-ABC123-1.2.3-1.2.3.4.5');
  assert.equal(parsedExam.ujianCode, 'FS1-ABC123-1.2.3-1.2.3.4.5');
});

test('getUnlockedStickers unlocks module sticker only when all missions have >= 1 star', () => {
  const partial = {
    'roller-coaster': { rc1: 3, rc2: 2 },
    'magnet-kutub': { m1: 3, m2: 2, m3: 1 },
  };
  assert.deepEqual(getUnlockedStickers(partial), ['magnet-kutub']);
});
