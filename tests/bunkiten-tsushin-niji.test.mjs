import { test } from 'node:test';
import assert from 'node:assert/strict';
import { byUnit, byRate, safety } from '../assets/js/lib/bunkiten.js';
import { seconds, speedFor, usage, hoursFor, timeText } from '../assets/js/lib/tsushin.js';
import { simplify, rootText, solve, parseCoef, parseEquation } from '../assets/js/lib/niji.js';
import { parse, text } from '../assets/js/lib/renritsu.js';

test('損益分岐点：1つの売値から', () => {
  const r = byUnit({ fixed: 300000, price: 1000, variable: 400, target: 120000 });
  assert.deepEqual([r.margin, r.count, r.sales, r.goal, r.goalSales], [600, 500, 500000, 700, 700000]);
  assert.equal(byUnit({ fixed: 300001, price: 1000, variable: 400 }).count, 501);
  assert.equal(byUnit({ fixed: 0.3, price: 0.3, variable: 0.2 }).count, 3); assert.equal(byUnit({ fixed: 0, price: 10, variable: 1 }).count, 0);
  assert.throws(() => byUnit({ fixed: 1, price: 100, variable: 100 }));
});
test('損益分岐点：必ず黒字か0になる最小の数', () => {
  for (let i = 0; i < 3000; i++) { const price = 1 + (i % 97) * 13, variable = Math.floor(price * ((i % 9) / 10)), fixed = i * 137; const r = byUnit({ fixed, price, variable }); assert.ok(r.count * r.margin >= fixed && (r.count === 0 || (r.count - 1) * r.margin < fixed)); }
});
test('損益分岐点：変動費率から', () => {
  assert.equal(byRate({ fixed: 700000, rate: 30 }).sales, 1000000); assert.equal(byRate({ fixed: 700000, rate: 30, target: 70000 }).goalSales, 1100000);
  assert.deepEqual(safety(1250000, 1000000, 70, 700000), { rate: 20, profit: 175000 }); assert.throws(() => byRate({ fixed: 1, rate: 100 }));
});
test('通信：1GBを100Mbpsで80秒、逆算も合う', () => {
  assert.equal(seconds(1, 'GB', 100), 80); assert.equal(speedFor(1, 'GB', 80), 100); assert.equal(usage(5, 1), 2.25); assert.equal(hoursFor(2.25, 5), 1);
  assert.deepEqual([0.5, 8, 80, 3599, 3600, 90000, 86399].map(timeText), ['1秒未満', '約8秒', '約1分20秒', '約1時間', '約1時間', '約1日1時間', '約1日'].map((x) => x));
  assert.throws(() => seconds(0, 'GB', 1));
});
test('√の簡単化', () => {
  assert.deepEqual([72, 12, 1, 0, 49, 97, 1000000].map((n) => rootText(simplify(n))), ['6√2', '2√3', '1', '0', '7', '√97', '1,000']);
  for (let n = 1; n < 3000; n++) { const { k, m } = simplify(n); assert.equal(k * k * m, n); for (let p = 2; p * p <= m; p++) assert.ok(m % (p * p)); }
  assert.throws(() => simplify(1.5));
});
test('二次方程式：いろいろな形', () => {
  const e = (a, b, c) => solve(a, b, c).exact.join(',');
  assert.equal(e(1, -5, 6), '2,3'); assert.equal(e(2, 3, -2), '−2,1/2'); assert.equal(e(1, -4, 4), '2'); assert.equal(e(1, 3, 1), '(−3 ± √5)/2'); assert.equal(e(1, -2, -1), '1 ± √2');
  assert.equal(e(1, 0, -8), '±2√2'); assert.equal(e(2, 0, -3), '±√6/2'); assert.equal(e(1, 0, 4), '±2i'); assert.equal(e(1, 1, 1), '(−1 ± √3 i)/2'); assert.equal(e(1, 2, 5), '−1 ± 2i');
  assert.equal(e(-1, 5, -6), '2,3'); assert.equal(e(0.5, -2.5, 3), '2,3'); assert.equal(e(1, 0, 0), '0'); assert.equal(e(1, -3, 0), '0,3'); assert.throws(() => solve(0, 1, 1));
});
test('二次方程式：数値の解を式に戻すと0になる。頂点', () => {
  for (let a = -6; a <= 6; a++) if (a) for (let b = -9; b <= 9; b++) for (let c = -9; c <= 9; c++) { const r = solve(a, b, c); for (const x of r.values) assert.ok(Math.abs(a * x * x + b * x + c) < 1e-9); assert.equal(r.values.length, b * b > 4 * a * c ? 2 : b * b === 4 * a * c ? 1 : 0); }
  assert.deepEqual(solve(1, -4, 3).vertex, ['2', -1]); assert.deepEqual(solve(-2, 4, 1).vertex, ['1', 3]);
  const x = solve(1, -100000, 1).values; assert.ok(Math.abs(x[0] - 0.0000100000000010) < 1e-15);
});

test('二次方程式：式をそのまま入れて、左辺に集めた係数にする', () => {
  const p = (t) => parseEquation(t).map(([n, d]) => (d === 1 ? `${n}` : `${n}/${d}`)).join(',');
  assert.equal(p('x²−5x+6=0'), '1,-5,6');
  assert.equal(p('2x^2 = 3x + 2'), '2,-3,-2');
  assert.equal(p('①ｘ²＋２ｘ－８＝０'), '1,2,-8');
  assert.equal(p('(2) x² = 9 を解きなさい。'), '1,0,-9');
  assert.equal(p('問3 -x^2+4x'), '-1,4,0');
  assert.equal(p('1/2x² - 0.5x = 3'), '1/2,-1/2,-3');
  assert.equal(p('x^2/2 + x/3 - 1 = 0'), '1/2,1/3,-1');
  assert.equal(p('x² + 3x + x = -2 - 1'), '1,4,3');
  assert.equal(p('3*x^2 - 12 = 0'), '3,0,-12');
  for (const bad of ['(x-1)(x-3)=0', 'x2-5x+6=0', 'x³+x²=0', 'x^2+x^3=0', '5x+6=0', 'x^2==1', 'x^2=', 'x^2 1 0', 'x² + 1 2x', 'x^2 x', 'x^2/0 = 1', 'y=x^2']) assert.throws(() => parseEquation(bad), Error, bad);
});

test('数の欄：違う値に読める形は、読まずに知らせる', () => {
  assert.deepEqual(parseCoef('１/２', 'a'), [1, 2]);
  assert.deepEqual(parseCoef('1,000', 'a'), [1000, 1]);
  assert.deepEqual(parseCoef('- 3', 'a'), [-3, 1]);
  assert.equal(text(parse('(−3)')), '−3');
  assert.equal(text(parse('1 / 2')), '1/2');
  for (const bad of ['1,3', '(1, 3)', '(2,300)', '1, 000', '1 1/2', '3²', '②5']) {
    assert.throws(() => parse(bad), /読めません/, bad);
    assert.throws(() => parseCoef(bad, 'a'), /読めません/, bad);
  }
});
