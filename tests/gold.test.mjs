import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gain, extraTax, shakaiOf } from '../assets/js/lib/gold.js';
import { calcNenshu } from '../assets/js/lib/nenshu.js';
const M = 10000, one = (sell, buy, long, cost = 0) => gain([{ sell: sell * M, buy: buy === null ? null : buy * M, cost: cost * M, long }]).taxable / M;
test('50万円の控除と、5年超の2分の1', () => {
  assert.equal(one(300, 100, true), 75); assert.equal(one(300, 100, false), 150); assert.equal(one(150, 100, true), 0); assert.equal(one(150.0002, 100, false), 0.0002);
  assert.equal(one(300, null, false), 235); assert.equal(one(300, 100, false, 10), 140); assert.equal(one(80, 100, true), 0);
});
test('短期と長期の両方：控除は短期から、損は差し引き', () => {
  const g = (s, l) => gain([{ sell: 1000 * M, buy: (1000 - s) * M, long: false }, { sell: 1000 * M, buy: (1000 - l) * M, long: true }]);
  assert.deepEqual([g(30, 100).short, g(30, 100).long, g(30, 100).taxable], [0, 80 * M, 40 * M]); assert.deepEqual([g(100, 100).short, g(100, 100).long, g(100, 100).taxable], [50 * M, 100 * M, 100 * M]);
  assert.equal(g(-60, 200).taxable, 45 * M); assert.equal(g(200, -60).taxable, 90 * M); assert.equal(g(-100, 60).taxable, 0); assert.equal(g(20, 30).kojo, 50 * M);
});
test('増える税金：年収の計算と合う', () => {
  for (const pay of [150, 300, 500, 800, 1500]) { const n = calcNenshu({ income: pay * M, pref: '東京都', age: 'under40' }), t = extraTax({ pay: pay * M, taxable: 0 }); assert.equal(t.total, 0); assert.equal(t.kojo, n.shakai); }
  const t = extraTax({ pay: 500 * M, taxable: 75 * M, kojo: 75 * M }); // 所得356万 → 課税177万 → 252万
  assert.deepEqual([t.shotoku, t.jumin, t.rate], [67400, 75000, 10]); // 所得税 90,300円 → 157,700円
  let last = -1; for (let g = 0; g <= 3000; g += 7) { const x = extraTax({ pay: 500 * M, taxable: g * M }).total; assert.ok(x >= last); last = x; }
  assert.equal(shakaiOf(0), 0); assert.equal(extraTax({ taxable: 40 * M }).total, 0);
  for (const v of [-1, NaN, 1e11]) { assert.throws(() => gain([{ sell: v, buy: 0 }])); assert.throws(() => extraTax({ pay: v, taxable: 0 })); }
});
