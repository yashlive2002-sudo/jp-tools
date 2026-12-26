import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kyuyo, nenkin, jigyo } from '../assets/js/lib/shinkoku.js';
const M = 10000, w = (o) => { const r = kyuyo({ pay: 400 * M, ...o }); return [r.need, r.why]; };
test('給与の人：境目は「超える」', () => {
  assert.deepEqual(w({}), [false, 'small']); assert.deepEqual(w({ pay: 2000 * M }), [false, 'small']); assert.deepEqual(w({ pay: 2000 * M + 1 }), [true, 'pay']);
  assert.deepEqual(w({ other: 20 * M }), [false, 'small']); assert.deepEqual(w({ other: 20 * M + 1 }), [true, 'other']); assert.deepEqual(w({ special: true }), [true, 'special']);
});
test('かけもち：20万円と150万円の例外', () => {
  const t = (o) => w({ jobs: 2, ...o });
  assert.deepEqual(t({ unadj: 20 * M }), [false, 'small2']); assert.deepEqual(t({ unadj: 15 * M, other: 6 * M }), [true, 'two']); assert.deepEqual(t({ unadj: 60 * M }), [true, 'two']);
  assert.deepEqual(t({ pay: 150 * M, unadj: 60 * M }), [false, 'low']); assert.deepEqual(t({ pay: 180 * M, unadj: 60 * M, kojo: 30 * M }), [false, 'low']); assert.deepEqual(t({ pay: 180 * M + 1, unadj: 60 * M, kojo: 30 * M }), [true, 'two']);
  assert.deepEqual(t({ pay: 150 * M, unadj: 60 * M, other: 21 * M }), [true, 'two']); assert.throws(() => t({ pay: 50 * M, unadj: 60 * M }));
});
test('年金の人', () => {
  assert.equal(nenkin({ pension: 400 * M, other: 20 * M }).need, false);
  for (const o of [{ pension: 400 * M + 1 }, { pension: 100 * M, other: 20 * M + 1 }, { pension: 100 * M, foreign: true }]) assert.equal(nenkin(o).need, 'tax');
});
test('個人事業：税金が出るかで決まる（2026年分の基礎控除104万円）', () => {
  assert.equal(jigyo({ shotoku: 104 * M }).need, false); assert.equal(jigyo({ shotoku: 104 * M, kojo: 40 * M }).need, false);
  const r = jigyo({ shotoku: 200 * M, kojo: 40 * M }); assert.deepEqual([r.need, r.kazei, r.tax], [true, 560000, 28500]);
  for (const v of [-1, NaN, 1e13]) { assert.throws(() => jigyo({ shotoku: v })); assert.throws(() => kyuyo({ pay: v })); assert.throws(() => nenkin({ pension: v })); }
});
