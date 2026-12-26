import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bill, lineAmount } from '../assets/js/lib/seikyusho.js';
import { parse, solve, check, text, decimal } from '../assets/js/lib/renritsu.js';
const L = (qty, price, food = false) => ({ name: 'a', qty, price, food });

test('請求書: 消費税は税率ごとに1回', () => {
  const r = bill({ lines: [L(1, 105), L(1, 105), L(1, 105)] }); assert.equal(r.tax, 31); assert.equal(r.pay, 346);
  const m = bill({ lines: [L(2, 1000), L(3, 333, true)] }); assert.deepEqual(m.groups.map((g) => [g.rate, g.excl, g.tax]), [[10, 2000, 200], [8, 999, 79]]);
  assert.equal(bill({ lines: [L(3, 333, true)], foodRate: 1 }).tax, 9);
});
test('請求書: 税込・消費税なし・値引き', () => {
  const r = bill({ lines: [L(1, 1100)], mode: 'incl' }); assert.deepEqual([r.excl, r.tax, r.pay], [1000, 100, 1100]);
  assert.equal(bill({ lines: [L(1, 1100, true)], mode: 'none' }).pay, 1100);
  assert.equal(bill({ lines: [L(1, 5000), L(1, -500)] }).pay, 4950);
  assert.throws(() => bill({ lines: [L(1, 100), L(1, -500)] })); assert.throws(() => bill({ lines: [] }));
});
test('請求書: 源泉徴収は税抜の額から', () => {
  const r = bill({ lines: [L(1, 50000), L(1.5, 4000)], withhold: true }); assert.deepEqual([r.excl, r.tax, r.withheld, r.pay], [56000, 5600, 5717, 55883]);
  assert.equal(bill({ lines: [L(1, 1500000)], withhold: true }).withheld, 204200);
});
test('請求書: 1行の金額', () => {
  assert.equal(lineAmount(1.5, 333), 499); assert.equal(lineAmount(1.1, 100), 110); assert.equal(lineAmount(0, 5), 0); assert.equal(lineAmount(1, -300), -300);
  assert.throws(() => lineAmount(-1, 5)); assert.throws(() => lineAmount(1.2345, 5)); assert.throws(() => lineAmount(1, 1.5)); assert.throws(() => lineAmount(NaN, 1));
});
const S = (...rows) => solve(rows.map((r) => r.map((v) => parse(v)))), ans = (r) => r.values.map(text);
test('連立方程式: 本文の例', () => {
  assert.deepEqual(ans(S(['2', '3', '12'], ['1', '-1', '1'])), ['3', '2']);
  assert.deepEqual(ans(S(['1', '1', '10'], ['120', '150', '1320'])), ['6', '4']);
  assert.deepEqual(ans(S(['1', '1', '300'], ['0.05', '0.1', '24'])), ['120', '180']);
  assert.deepEqual(ans(S(['1', '1', '15'], ['60', '150', '1350'])), ['10', '5']);
  assert.deepEqual(ans(S(['', '2', '3'], ['3', '', '1'])), ['1/3', '3/2']);
  assert.equal(S(['1', '1', '3'], ['1', '1', '5']).kind, 'none'); assert.equal(S(['1', '1', '3'], ['2', '2', '6']).kind, 'many'); assert.equal(S(['0', '0', '0'], ['0', '0', '1']).kind, 'none');
});
test('連立方程式: いろいろな数で、もとの式に入れると成り立つ', () => {
  let s = 11; const rnd = () => (s = (s * 48271) % 2147483647) % 19 - 9; const kinds = {};
  for (let i = 0; i < 20000; i++) for (const k of [2, 3]) {
    const rows = Array.from({ length: k }, () => Array.from({ length: k + 1 }, () => parse(`${rnd()}${i % 3 === 0 ? `/${Math.abs(rnd()) + 1}` : ''}`))), r = solve(rows);
    kinds[r.kind] = (kinds[r.kind] ?? 0) + 1; if (r.kind === 'one') { assert.ok(check(rows, r.values)); assert.ok(r.steps.every((t) => !/undefined|NaN/.test(t))); }
  }
  assert.ok(kinds.one > 30000 && kinds.none > 0);
});
test('連立方程式: 読み取りと小数', () => {
  assert.equal(text(parse('−１／２')), '−1/2'); assert.equal(decimal(parse('1/3')), '約0.333333'); assert.equal(decimal(parse('1/8')), '0.125'); assert.equal(decimal(parse('4')), null);
  for (const t of ['a', '1/0', '12345678', '1.2.3', '--1']) assert.throws(() => parse(t), t);
});
