import { test } from 'node:test';
import assert from 'node:assert/strict';
import { karikae } from '../assets/js/lib/karikae.js';
import { loan } from '../assets/js/lib/loan.js';
import { kei, heavyYear, CARS } from '../assets/js/lib/kei.js';
import { perm, comb, permRep, combRep, fact, circle, text } from '../assets/js/lib/junretsu.js';
import { once, exactly, atLeast, tries } from '../assets/js/lib/kakuritsu.js';

test('借り換え：総額の差から諸費用を引く', () => {
  const r = karikae({ balance: 25000000, rate: 1.5, months: 300, newRate: 0.8, cost: 700000 });
  const a = loan({ principal: 25000000, rate: 1.5, months: 300 }), b = loan({ principal: 25000000, rate: 0.8, months: 300 });
  assert.equal(r.save, a.total - b.total - 700000); assert.equal(r.monthly, a.monthly.first - b.monthly.first); assert.equal(r.back, Math.ceil(700000 / r.monthly));
});
test('借り換え：損をしない金利の上限は、0.001%上げると損になる', () => {
  const base = { balance: 20000000, rate: 1.2, months: 240, cost: 500000 }, { limit } = karikae({ ...base, newRate: 0.5 });
  assert.ok(karikae({ ...base, newRate: limit }).save >= 0); assert.ok(karikae({ ...base, newRate: Math.round(limit * 1000 + 1) / 1000 }).save < 0);
  assert.equal(karikae({ balance: 1000000, rate: 0.1, months: 12, newRate: 0, cost: 500000 }).limit, null); assert.equal(karikae({ ...base, newRate: 1.2 }).save, -500000);
});
test('軽自動車税：市の「重課の課税年度」の表と一致', () => {
  assert.equal(heavyYear(2013, 3), 2026); assert.equal(heavyYear(2013, 4), 2027); assert.equal(heavyYear(2014, 3), 2027); assert.equal(heavyYear(2020, 4), 2034); assert.equal(heavyYear(2027, 3), 2040);
});
test('軽自動車税：古い車・新しい車・13年を過ぎた車・電気', () => {
  const t = (y, m, year, fuel) => kei({ type: 'joyo', y, m, year, fuel }).tax;
  assert.deepEqual([t(2015, 3, 2026), t(2015, 4, 2026), t(2013, 3, 2026), t(2013, 4, 2026), t(2013, 3, 2026, 'hv')], [7200, 10800, 12900, 7200, 7200]);
  assert.deepEqual([t(2026, 5, 2027, 'ev'), t(2026, 5, 2028, 'ev'), t(2026, 5, 2026, 'ev'), t(2026, 5, 2027, 'hv'), t(2028, 4, 2029, 'ev')], [2700, 10800, 0, 10800, 10800]);
  for (const c of Object.values(CARS)) assert.ok(c[3] < c[0] && c[0] < c[1] && c[1] < c[2]);
});
test('順列・組合せ', () => {
  assert.deepEqual([perm(5, 2), comb(5, 2), permRep(10, 4), combRep(3, 5), fact(0), fact(10), circle(5), comb(3, 5)], [20n, 10n, 10000n, 21n, 1n, 3628800n, 24n, 0n]);
  assert.equal(comb(43, 6), 6096454n); assert.equal(comb(52, 5), 2598960n); assert.equal(fact(20).toString(), '2432902008176640000');
  for (let n = 1; n < 40; n++) for (let r = 1; r <= n; r++) { assert.equal(comb(n, r), comb(n - 1, r - 1) + comb(n - 1, r)); assert.equal(perm(n, r), comb(n, r) * fact(r)); }
  assert.equal(combRep(4, 3), comb(6, 3)); assert.equal(text(fact(25)), '約1.551 × 10^25'); assert.equal(text(fact(1000)), '約4.024 × 10^2567'); assert.equal(text(10n ** 25n - 1n), '約1.000 × 10^25'); assert.equal(text(10n ** 1200n), '約1.000 × 10^1200'); assert.throws(() => comb(1.5, 1));
});
test('くり返しの確率', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} ${b}`);
  near(once(0.01, 100), 1 - 0.99 ** 100); near(once(1 / 6, 1), 1 / 6); near(exactly(0.5, 10, 5), 252 / 1024); near(atLeast(0.5, 3, 2), 0.5); assert.equal(once(1, 5), 1);
  let s = 0; for (let k = 0; k <= 50; k++) s += exactly(0.03, 50, k); near(s, 1);
  for (const p of [0.001, 0.007, 0.01, 0.03, 1 / 6, 0.5]) for (const g of [0.5, 0.9, 0.95, 0.99]) { const n = tries(p, g); assert.ok(once(p, n) >= g - 1e-12 && (n === 1 || once(p, n - 1) < g)); }
  assert.equal(tries(0.01, 0.5), 69); assert.equal(tries(0.5, 0.5), 1); assert.throws(() => once(0, 1));
});

test('確率がとても小さくても必要な回数が出る（宝くじの1等など）', () => {
  assert.equal(tries(1 / 2e7, 0.5), 13862944);
  assert.equal(tries(1e-5, 0.5), 69315);
});
