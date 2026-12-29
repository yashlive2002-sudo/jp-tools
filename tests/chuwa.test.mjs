import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVolume, neutralize } from '../assets/js/lib/chuwa.js';

const base = { a: 10, b: 8 };

test('中和: 塩酸が残ると酸性で、あと必要な量が出る', () => {
  const r = neutralize(base, 15, 8);
  assert.equal(r.nature, 'acid');
  assert.ok(Math.abs(r.moreAlkali - 4) < 1e-9);
  assert.ok(Math.abs(r.restAcid - 5) < 1e-9);
  assert.deepEqual(r.ions, { H: 0.5, Cl: 1.5, Na: 1, OH: 0 });
});

test('中和: ちょうど・アルカリ性・濃さ・塩の量', () => {
  assert.equal(neutralize(base, 25, 20).nature, 'neutral');
  assert.equal(neutralize(base, 0.3, 0.24).nature, 'neutral');
  const r = neutralize({ ...base, salt: 0.5 }, 10, 16);
  assert.equal(r.nature, 'alkali');
  assert.equal(r.moreAcid, 10);
  assert.equal(r.salt, 0.5);
  // 2倍の濃さの塩酸5cm³は、もとの塩酸10cm³と同じ
  assert.equal(neutralize(base, 5, 8, 2).nature, 'neutral');
  assert.equal(neutralize(base, 10, 16, null, 0.5).nature, 'neutral');
  assert.equal(neutralize(base, 0, 4).nature, 'alkali');
});

test('中和: 読み取りと入力の誤り', () => {
  assert.equal(parseVolume('１２．５cm³', 'x'), 12.5);
  assert.equal(parseVolume('10 mL', 'x'), 10);
  assert.equal(parseVolume('', 'x'), null);
  assert.equal(parseVolume('0.5g', 'x', 'gram'), 0.5);
  assert.equal(parseVolume('2倍', 'x', 'times'), 2);
  assert.throws(() => parseVolume('10g', 'x'), /読めません/);
  assert.throws(() => parseVolume('10cm³', 'x', 'gram'), /読めません/);
  assert.throws(() => parseVolume('-1', 'x'), /読めません/);
  assert.throws(() => neutralize({ a: 0, b: 8 }, 1, 1), /0より大きい/);
  assert.throws(() => neutralize(base, 0, 0), /両方0/);
  assert.throws(() => neutralize(base, null, 1), /体積を入れて/);
});

test('中和: カタカナの単位と、分数の濃さを読む', () => {
  assert.equal(parseVolume('10立方センチメートル', 'x'), 10);
  assert.equal(parseVolume('10ミリリットル', 'x'), 10);
  assert.equal(parseVolume('1.17グラム', 'x', 'gram'), 1.17);
  assert.equal(parseVolume('1/2倍', 'x', 'times'), 0.5);
  assert.throws(() => parseVolume('1/0', 'x', 'times'), /読めません/);
  assert.throws(() => parseVolume('1/2', 'x'), /読めません/);
});
