import { test } from 'node:test';
import assert from 'node:assert/strict';
import { limits } from '../assets/js/lib/jutaku.js';
import { reform, shinchiku, KINDS } from '../assets/js/lib/reform.js';
const M = 10000, t = (o) => reform(o).total;

test('リフォーム減税：限度額いっぱいの10%と、超えた分・ほかの工事の5%', () => {
  assert.equal(t({ works: { barrier: 200 * M } }), 20 * M);
  assert.equal(t({ works: { energy: 250 * M } }), 25 * M);
  assert.equal(t({ works: { energy: 350 * M }, solar: true }), 35 * M);
  // 省エネ300万円：250万円×10% ＋ 50万円×5%
  assert.deepEqual((({ total, b, creditB }) => [total, b, creditB])(reform({ works: { energy: 300 * M } })), [275000, 50 * M, 25000]);
  // B は、対象の工事の標準的な費用まで。100万円の工事なら、ほかの工事が500万円でも100万円×5%まで
  assert.equal(t({ works: { energy: 100 * M }, other: 500 * M }), 10 * M + 5 * M);
  // A と B を合わせて1,000万円まで
  const full = reform({ works: { taishin: 250 * M, barrier: 200 * M, energy: 250 * M, child: 250 * M }, other: 900 * M });
  assert.deepEqual([full.a, full.b, full.total], [950 * M, 50 * M, 95 * M + 25000]);
});
test('リフォーム減税：50万円ちょうどは対象外（耐震は下限なし）。耐久性向上は耐震か省エネと一緒のときだけ', () => {
  assert.equal(t({ works: { barrier: 50 * M } }), 0); assert.equal(t({ works: { barrier: 50 * M + 1 } }), 50000);
  assert.equal(t({ works: { taishin: 30 * M } }), 30000);
  assert.equal(t({ works: { barrier: 50 * M }, other: 500 * M }), 0);
  assert.deepEqual(reform({ works: { barrier: 100 * M }, durable: 100 * M }).out, [{ name: '耐久性向上', why: 'alone' }]);
  const one = reform({ works: { taishin: 200 * M }, durable: 100 * M });
  assert.deepEqual([one.items.length, one.items[0].limit, one.a, one.b, one.total], [1, 250 * M, 250 * M, 50 * M, 275000]);
  assert.equal(reform({ works: { taishin: 300 * M, energy: 300 * M }, durable: 100 * M }).items[0].limit, 500 * M);
  assert.equal(reform({ works: { taishin: 300 * M, energy: 300 * M }, durable: 100 * M, solar: true }).items[0].limit, 600 * M);
});
test('リフォーム減税：別に書いた式と、いろいろな組み合わせで一致', () => {
  let s = 7; const rnd = (n) => (s = (s * 48271) % 2147483647) % n;
  for (let i = 0; i < 5000; i++) {
    const works = Object.fromEntries(Object.keys(KINDS).map((k) => [k, rnd(2) ? rnd(4000000) : 0])), other = rnd(2) ? rnd(9000000) : 0, solar = Boolean(rnd(2));
    const lim = { taishin: 250, barrier: 200, energy: solar ? 350 : 250, family: 250, child: 250 };
    let a = 0, c = 0, credit = 0;
    for (const [k, v] of Object.entries(works)) if (v > (k === 'taishin' ? 0 : 500000)) { const x = Math.min(v, lim[k] * M); a += x; c += v; credit += Math.floor(x / 1000) * 100; }
    const b = c ? Math.min(c - a + other, c, 1000 * M - a) : 0;
    assert.equal(reform({ works, other, solar }).total, credit + Math.floor(Math.max(0, b) / 2000) * 100);
  }
});
test('リフォーム減税：引けるのはその年の所得税まで。入力のエラー', () => {
  assert.equal(reform({ works: { energy: 250 * M }, tax: 100000 }).used, 100000);
  assert.throws(() => reform({ works: { energy: -1 } }), /省エネ/); assert.throws(() => reform({ works: {}, other: NaN }), /ほかの工事/);
});
test('認定住宅の新築（ローンなし）：1㎡45,300円×10%、65万円まで。残りは次の年', () => {
  assert.deepEqual(shinchiku({ area: 100 }), { cost: 4530000, a: 4530000, total: 453000, used: null, next: null });
  assert.equal(shinchiku({ area: 105.6 }).cost, 4783680); assert.equal(shinchiku({ area: 105.6 }).total, 478300);
  assert.equal(shinchiku({ area: 143.4 }).total, 649600); assert.equal(shinchiku({ area: 143.49 }).total, 650000); assert.equal(shinchiku({ area: 300 }).total, 650000);
  assert.deepEqual((({ used, next }) => [used, next])(shinchiku({ area: 100, tax: 300000 })), [300000, 153000]);
  assert.throws(() => shinchiku({ area: 49.99 }), /50㎡未満/);
});
test('住宅ローン控除：買取再販と増改築（No.1211-2・1211-4 の控除限度額の表）', () => {
  const cap = (o) => { const r = limits(o); return [r.limit * 7 / 1000, r.years]; };
  const want = [[2022, [35, 31.5, 28, 21]], [2023, [35, 31.5, 28, 21]], [2024, [31.5, 24.5, 21, 14]], [2025, [31.5, 24.5, 21, 14]], ...[2026, 2027, 2028, 2029, 2030].map((y) => [y, [31.5, 24.5, 14, 14]])];
  for (const [year, row] of want) ['nintei', 'zeh', 'shoene', 'other'].forEach((kind, i) => assert.deepEqual(cap({ house: 'kaitori', kind, year }), [row[i] * M, kind === 'other' && year >= 2024 ? 10 : 13]));
  for (const [year, row] of [[2024, [35, 31.5, 28]], [2026, [35, 31.5, 21]], [2030, [35, 31.5, 21]]]) ['nintei', 'zeh', 'shoene'].forEach((kind, i) => assert.equal(cap({ house: 'kaitori', kind, year, young: true })[0], row[i] * M));
  assert.deepEqual(cap({ house: 'kaitori', kind: 'zeh', year: 2026, young: true, small: true }), [24.5 * M, 13]);
  for (const year of [2022, 2026, 2030]) assert.deepEqual(cap({ house: 'zokai', kind: 'nintei', year, young: true }), [14 * M, 10]);
});
