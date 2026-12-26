import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quartiles, classes, niceStep, boxPlot, histogram, fmt } from '../assets/js/lib/hakohige.js';
const five = (xs) => { const q = quartiles(xs); return [q.min, q.q1, q.q2, q.q3, q.max]; };
test('四分位数（学校の方法）', () => {
  assert.deepEqual(five([42, 55, 58, 61, 64, 67, 70, 73, 78, 91]), [42, 58, 65.5, 73, 91]);
  assert.deepEqual(five([9, 8, 7, 6, 5, 4, 3, 2, 1]), [1, 2.5, 5, 7.5, 9]);
  assert.deepEqual(five([1, 2, 3, 4]), [1, 1.5, 2.5, 3.5, 4]); assert.deepEqual(five([1, 2, 3, 4, 5, 6, 7]), [1, 2, 4, 6, 7]);
  assert.deepEqual(five([5, 5, 5, 5]), [5, 5, 5, 5, 5]); assert.throws(() => quartiles([1, 2, 3])); assert.throws(() => quartiles([1, 2, 3, 1e10]));
  assert.deepEqual(quartiles([1, 2, 3, 4, 5, 6, 7, 30]).out, [30]); assert.deepEqual(quartiles([1, 2, 3, 4]).out, []);
});
test('度数分布', () => {
  const c = classes([42, 55, 58, 61, 64, 67, 70, 73, 78, 91]); assert.deepEqual([c.width, c.rows.map((r) => r.count), c.rows[0].from, c.modes], [10, [1, 2, 3, 3, 0, 1], 40, [65, 75]]);
  assert.deepEqual(classes([0.1, 0.2, 0.3, 0.4], 0.1).rows.map((r) => r.count), [1, 1, 1, 1]); assert.deepEqual(classes([10, 20, 30], 10).rows.map((r) => r.count), [1, 1, 1]);
  assert.deepEqual(classes([-5, -1, 0, 4], 5).rows.map((r) => [r.from, r.count]), [[-5, 2], [0, 2]]); assert.equal(classes([7, 7, 7, 7]).rows.length, 1);
  for (const w of [0, -1, NaN]) assert.throws(() => classes([1, 2, 3], w)); assert.throws(() => classes([1, 1000], 1));
  for (let i = 0; i < 300; i++) { const xs = Array.from({ length: 4 + (i % 40) }, () => Math.round(Math.random() * 2000 - 1000) / 10), k = classes(xs); assert.equal(k.rows.reduce((s, r) => s + r.count, 0), xs.length); assert.ok(Math.abs(k.rows.at(-1).cum - 1) < 1e-12 && xs.every((x) => k.rows.some((r) => x >= r.from - 1e-6 && x < r.to + 1e-6))); }
});
test('目盛りと図', () => {
  assert.deepEqual([niceStep(49, 6), niceStep(6, 6), niceStep(0), niceStep(0.6, 6)].map((v) => Math.round(v * 1e6) / 1e6), [10, 1, 1, 0.1]);
  for (const xs of [[5, 5, 5, 5], [1e9, -1e9, 0, 1], [0.001, 0.002, 0.003, 0.004]]) assert.ok(!/NaN|undefined|Infinity/.test(boxPlot([['A', quartiles(xs)], ['B', quartiles([1, 2, 3, 4])]]) + histogram(classes(xs)))); assert.equal(fmt(-0.5), '−0.5');
});
