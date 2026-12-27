import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseDaily, perDay, rosai, days3, MIN_BASE } from '../assets/js/lib/rosai.js';
import { bukka, keep, yearly, half } from '../assets/js/lib/bukka.js';
import { need, reach, last, real } from '../assets/js/lib/fire.js';
import { drawdown } from '../assets/js/lib/tsumitate.js';
const D = (s) => Date.parse(s);

test('労災の休業補償：厚労省の例（月20万円・10月の事故）', () => {
  assert.equal(days3(D('2026-10-05')), 92);
  const r = rosai({ total: 600000, start: D('2026-10-05'), end: D('2026-10-24') });
  assert.deepEqual([r.avg, r.base, r.main, r.extra, r.sum, r.all, r.paid, r.total], [6521.73, 6522, 3913, 1304, 5217, 20, 17, 5217 * 17]);
});
test('労災の休業補償：厚労省の例（日額1万円・一部だけ働いた日）', () => {
  const d = perDay(10000); assert.deepEqual([d.main * 17, d.extra * 17], [102000, 34000]);
  assert.deepEqual(perDay(15000, 4500), { main: 6300, extra: 2100, sum: 8400 }); assert.equal(perDay(5000, 6000).sum, 0);
});
test('労災の休業補償：最低保障・日給の60%・3日まで', () => {
  assert.deepEqual([days3(D('2027-03-10')), days3(D('2027-05-31')), days3(D('2028-05-01')), days3(D('2027-01-04'))], [90, 89, 90, 92]);
  const low = baseDaily({ total: 240000, days: 92 }); assert.equal(low.base, MIN_BASE); assert.ok(low.raised);
  const p = baseDaily({ total: 360000, days: 92, worked: 36 }); assert.deepEqual([p.avg, p.base, p.byWork], [6000, 6000, true]);
  assert.equal(baseDaily({ total: 600000, days: 92, worked: 60 }).byWork, false);
  const three = rosai({ total: 600000, start: D('2026-10-05'), end: D('2026-10-07') }); assert.deepEqual([three.paid, three.total, three.wait], [0, 0, Math.ceil(6521.73 * 1.8)]);
  assert.equal(rosai({ total: 600000, start: D('2026-10-05'), end: D('2026-10-24'), commute: true }).wait, 0); assert.throws(() => rosai({ total: 1, start: D('2026-10-05'), end: D('2026-10-04') }));
});
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ${b}`);
test('物価：値段と価値は逆の関係、2つの値段からの逆算', () => {
  const r = bukka(1000000, 2, 20); near(r.price, 1485947.396, 0.01); near(r.price * r.worth, 1e12, 1); near(yearly(100, r.price / 10000, 20), 2);
  near(bukka(100, half(3) && 3, half(3)).worth, 50); assert.equal(bukka(500, 0, 30).price, 500); assert.ok(bukka(100, -1, 5).price < 100); assert.throws(() => bukka(1, 60, 1));
});
test('物価：金利が物価と同じなら価値は変わらない（税なし）', () => {
  near(keep({ amount: 100, interest: 2, rate: 2, years: 15, tax: false }).real, 100); assert.ok(keep({ amount: 100, interest: 2, rate: 2, years: 15 }).real < 100); near(keep({ amount: 100, interest: 1, rate: 0, years: 1 }).face, 100.79685);
});
test('FIRE：必要な資産・届くまで・もつ期間', () => {
  assert.equal(need({ cost: 3000000, rate: 4 }), 75000000); assert.equal(need({ cost: 3000000, income: 1200000, rate: 4 }), 45000000); assert.equal(need({ cost: 100, income: 200, rate: 4 }), 0);
  assert.equal(reach({ asset: 0, save: 100000, goal: 12000000, realRate: 0 }), 120); assert.equal(reach({ asset: 5, save: 0, goal: 5, realRate: 0 }), 0); assert.equal(reach({ asset: 1, save: 0, goal: 5, realRate: 0 }), null);
  assert.equal(last({ asset: 1200, take: 10, realRate: 0 }), 120); assert.equal(last({ asset: 75000000, take: 250000, realRate: 5 }), Infinity); near(real(5, 2), 2.9411764705882);
  // 物価0%なら積立ツールの取り崩しと、ほぼ同じ月数（月の利率の決め方と、引く順番の差だけ）
  const a = last({ asset: 20000000, take: 100000, realRate: 3 }), b = drawdown({ principal: 20000000, monthly: 100000, rate: 3 }).months; assert.ok(Math.abs(a - b) <= 6, `${a} ${b}`);
});

test('物価：年数が極端に短いと Infinity になるのを防ぐ', () => {
  assert.throws(() => yearly(100, 130, 0.000001), /0\.1/); assert.throws(() => yearly(1, 1e13, 0.1), /大きすぎ/); near(yearly(100, 121, 2), 10);
});
