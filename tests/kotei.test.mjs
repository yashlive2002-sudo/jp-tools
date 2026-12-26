import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kotei, taxOf, periods, landBase, newCut } from '../assets/js/lib/kotei.js';

test('西宮市の計算例と一致する', () => {
  const k = taxOf(2057610 + 4567890 + 1024385, 1.4, 10555 + 8793), t = taxOf(4115220 + 4567890, 0.3);
  assert.deepEqual([k, t, k + t], [87700, 26000, 113700]);
  assert.deepEqual(periods(113700), [29700, 28000, 28000, 28000]);
});
test('住宅用地の特例（300㎡なら200㎡まで6分の1、残り100㎡は3分の1）', () => {
  const [k, t] = landBase({ value: 30000000, area: 300 });
  assert.ok(Math.abs(k - (20000000 / 6 + 10000000 / 3)) < 1e-3); assert.ok(Math.abs(t - (20000000 / 3 + 20000000 / 3)) < 1e-3);
  assert.deepEqual(landBase({ value: 12000000, area: 100 }), [2000000, 4000000]);
  assert.ok(Math.abs(landBase({ value: 12000000, area: 1200, floor: 100 })[0] - 12000000 * (200 / 6 + 800 / 3 + 200 * 0.7) / 1200) < 1e-3);
});
test('手計算：土地1,200万円・100㎡、建物1,000万円・100㎡', () => {
  const r = kotei({ land: 12000000, area: 100, house: 10000000, floor: 100 });
  assert.deepEqual([r.kotei, r.toshi], [168000, 42000]);
  const n = kotei({ land: 12000000, area: 100, house: 10000000, floor: 100, fresh: true });
  assert.deepEqual([n.kotei, n.cut, n.after], [98000, 70000, 210000]);
});
test('新築の減額は120㎡まで', () => { assert.equal(newCut(10000000, 240), 35000); assert.equal(newCut(10000000, 120), 70000); });
test('免税点', () => {
  assert.equal(kotei({ house: 299999, floor: 50, year: 2027 }).total, 0); assert.ok(kotei({ house: 300000, floor: 50, year: 2027 }).total > 0);
  assert.equal(kotei({ house: 199999, floor: 50, year: 2026 }).total, 0); assert.ok(kotei({ house: 200000, floor: 50, year: 2026 }).total > 0);
  assert.equal(kotei({ land: 1799999, area: 100 }).total, 0); assert.ok(kotei({ land: 1800000, area: 100 }).total > 0);
});
test('住宅がなくなると土地の税金が増える', () => {
  const a = kotei({ land: 12000000, area: 100 }), b = kotei({ land: 12000000, area: 100, home: false });
  assert.deepEqual([a.kotei, b.kotei, a.toshi, b.toshi], [28000, 117600, 12000, 25200]);
});
test('入力の確認', () => { assert.throws(() => kotei({ land: 1e7 })); assert.throws(() => kotei({ house: 1e7, floor: 20, fresh: true })); assert.throws(() => kotei({ land: -1 })); });
