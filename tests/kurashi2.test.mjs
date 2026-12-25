import test from 'node:test';
import assert from 'node:assert/strict';
import { burn, minutesForFat, ACTIVITIES, byKey } from '../assets/js/lib/undo.js';
import { parseNumbers, stats, weighted } from '../assets/js/lib/heikin.js';
import { convert, feetInches, toFeetInches, show, UNITS } from '../assets/js/lib/tani.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('消費カロリー：運動ガイド2023の例（3メッツ・30分・50kg → 75kcal）', () => {
  const r = burn({ mets: byKey('walk').mets, weight: 50, minutes: 30 });
  near(r.total, 75); near(r.extra, 50);
  assert.throws(() => burn({ mets: 3, weight: 5, minutes: 30 }), /体重/);
});
test('消費カロリー：体脂肪1kg＝7,000kcalから必要な時間', () => {
  const r = minutesForFat({ mets: 3, weight: 70, fat: 1, days: 50 });
  assert.equal(r.kcal, 7000); near(r.minutes, 60);
});
test('消費カロリー：活動のキーは重複しない', () => {
  const all = Object.values(ACTIVITIES).flat();
  assert.equal(new Set(all.map(([k]) => k)).size, all.length);
  assert.ok(all.every(([, , m]) => m > 1 && m <= 11));
});
test('平均：読み取り（桁区切り・全角・読点）', () => {
  assert.deepEqual(parseNumbers('1,200 ３４、5\n-6.5'), [1200, 34, 5, -6.5]);
  assert.deepEqual(parseNumbers('70,85,90'), [70, 85, 90]);
  assert.deepEqual(parseNumbers('1,2,3'), [1, 2, 3]);
  assert.throws(() => parseNumbers('12 abc'), /abc/); assert.throws(() => parseNumbers('  '), /数字/);
});
test('平均・中央値・最頻値・標準偏差', () => {
  const s = stats([2, 4, 4, 4, 5, 5, 7, 9]);
  assert.deepEqual([s.mean, s.median, s.sdP, s.modes, s.range], [5, 4.5, 2, [4], 7]);
  near(s.sdS, Math.sqrt(32 / 7));
  assert.deepEqual(stats([1, 2, 3]).modes, []); assert.deepEqual(stats([1, 1, 2, 2]).modes, [1, 2]);
  assert.equal(stats([0.1, 0.1, 0.1]).sdP, 0); assert.equal(stats([5]).sdS, null);
});
test('加重平均', () => {
  const r = weighted('500 100\n600 300'); assert.equal(r.mean, 575); assert.equal(r.simple, 550);
  assert.equal(weighted('1,200 × 2\n600 x 1').mean, 1000);
  assert.throws(() => weighted('500'), /1行目/); assert.throws(() => weighted('5 0'), /合計が0/);
});
test('単位換算：定義の値と往復', () => {
  near(convert('length', 1, 'in').cm, 2.54); near(convert('length', 1, 'mi').m, 1609.344); near(convert('weight', 1, 'lb').g, 453.59237);
  near(convert('volume', 1, 'gal').l, 3.785411784); near(convert('volume', 1, 'go').ml, 180.39068, 1e-4); near(convert('speed', 1, 'kn').kmh, 1.852);
  near(convert('temp', 212, 'f').c, 100); near(convert('temp', -40, 'c').f, -40); assert.throws(() => convert('temp', -300, 'c'), /絶対零度/);
  for (const [kind, k] of Object.entries(UNITS)) if (kind !== 'temp') for (const a of Object.keys(k.units)) for (const b of Object.keys(k.units)) near(convert(kind, convert(kind, 7, a)[b], b)[a], 7);
});
test('単位換算：フィートとインチ', () => {
  near(feetInches(5, 7), 170.18); assert.deepEqual(toFeetInches(170), { ft: 5, inch: 6.9 });
  assert.deepEqual(toFeetInches(182.87), { ft: 6, inch: 0 }); assert.equal(show(2.54), '2.54'); assert.equal(show(0), '0');
});
