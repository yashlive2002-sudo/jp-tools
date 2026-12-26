import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hikazei, limit, salaryLimit, AREAS, areaClass, SPECIAL } from '../assets/js/lib/hikazei.js';
import { hikazeiLimit } from '../assets/js/lib/juminzei.js';
import { nenkinShotoku } from '../assets/js/lib/shotokuzei.js';
const one = (cls, m, year) => hikazei({ cls, members: [{ age: 'adult', ...m }], year }).state;

test('年金だけの単身者の限度額は、年金機構の表と一致する', () => {
  for (const [cls, young, old] of [[1, 1050000, 1550000], [2, 1015000, 1515000], [3, 980000, 1480000]]) {
    assert.equal(one(cls, { pension: young }), 'free'); assert.notEqual(one(cls, { pension: young + 10 }), 'free');
    assert.equal(one(cls, { age: 'senior', pension: old }), 'free'); assert.notEqual(one(cls, { age: 'senior', pension: old + 1 }), 'free');
  }
});
test('給与だけの単身者は、1級地で119万円まで（西宮市の案内）', () => {
  assert.equal(one(1, { salary: 1190000 }), 'free'); assert.equal(one(1, { salary: 1190001 }), 'tax');
  assert.equal(one(1, { salary: 1100000 }, 2026), 'free'); assert.equal(one(1, { salary: 1100001 }, 2026), 'tax');
});
test('1級地の限度は住民税の計算と同じ', () => { for (const k of [0, 1, 2, 3, 4]) assert.equal(salaryLimit(limit(1, k)), hikazeiLimit(k)); });
test('夫婦で夫が妻を扶養すると年金211万円まで', () => {
  assert.equal(nenkinShotoku(2110000, true), limit(1, 1)); assert.equal(one(1, { age: 'senior', pension: 2110000, people: 1 }), 'free');
  assert.equal(one(1, { age: 'senior', pension: 2110001, people: 1 }), 'kinto');
});
test('2・3級地には、均等割だけかかる範囲がある', () => {
  assert.equal(one(3, { salary: 1190000 }), 'kinto'); assert.equal(one(2, { salary: 1155000 }), 'free'); assert.equal(one(2, { salary: 1155001 }), 'kinto');
});
test('世帯は、1人でも課税なら課税', () => {
  const f = (a, b) => hikazei({ cls: 1, members: [{ age: 'adult', salary: a }, { age: 'senior', pension: b }] }).state;
  assert.equal(f(1000000, 1500000), 'free'); assert.equal(f(3000000, 1500000), 'tax');
});
test('障害者・ひとり親などは所得135万円まで', () => {
  assert.equal(one(3, { other: SPECIAL, special: true }), 'free'); assert.equal(one(3, { other: SPECIAL + 1, special: true }), 'tax');
});
test('級地の一覧', () => {
  assert.equal(Object.keys(AREAS).length, 47);
  assert.deepEqual([areaClass('東京都', '東京23区'), areaClass('兵庫県', '西宮市'), areaClass('北海道', '札幌市'), areaClass('静岡県', '浜松市'), areaClass('福岡県', '糟屋郡粕屋町'), areaClass('沖縄県', '')], [1, 1, 1, 2, 2, 3]);
  for (const p in AREAS) { const all = [...AREAS[p][1], ...AREAS[p][2]]; assert.equal(new Set(all).size, all.length); for (const c of all) assert.match(c, /(市|区|町|村)$/); }
});
