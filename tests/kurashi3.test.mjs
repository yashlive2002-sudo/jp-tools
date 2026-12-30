import test from 'node:test';
import assert from 'node:assert/strict';
import { limits, credit, jutaku } from '../assets/js/lib/jutaku.js';
import { zaishoku, izoku, shogai, hirei } from '../assets/js/lib/nenkin3.js';
import { gakureki, entryYear } from '../assets/js/lib/gakureki.js';
import { grams, total, mlFor } from '../assets/js/lib/alcohol.js';
import { speed, time, distance, seconds, hms } from '../assets/js/lib/hayasa.js';

test('住宅ローン控除：各年の控除限度額（国税庁 No.1211-1、1211-3 の表）', () => {
  const max = (o) => { const l = limits(o); return [credit(Infinity, l.limit), l.years]; };
  const N = { house: 'new' }, U = { house: 'used' };
  for (const [y, k, e, young] of [
    [2023, 'nintei', [350000, 13]], [2023, 'zeh', [315000, 13]], [2023, 'shoene', [280000, 13]], [2023, 'other', [210000, 13]],
    [2026, 'nintei', [315000, 13], [350000, 13]], [2026, 'zeh', [245000, 13], [315000, 13]], [2025, 'shoene', [210000, 13], [280000, 13]], [2027, 'shoene', [140000, 13], [210000, 13]],
    [2028, 'shoene', [0, 0], [0, 0]], [2026, 'other', [0, 0]],
  ]) { assert.deepEqual(max({ ...N, year: y, kind: k }), e, `${y}${k}`); if (young) assert.deepEqual(max({ ...N, year: y, kind: k, young: true }), young, `${y}${k} young`); }
  assert.deepEqual(max({ ...N, year: 2028, kind: 'shoene', early: true }), [140000, 10]);
  for (const [y, k, e, young] of [[2025, 'nintei', [210000, 10], [210000, 10]], [2026, 'nintei', [245000, 13], [315000, 13]], [2030, 'zeh', [245000, 13], [315000, 13]], [2026, 'shoene', [140000, 13], [210000, 13]], [2026, 'other', [140000, 10], [140000, 10]]]) {
    assert.deepEqual(max({ ...U, year: y, kind: k }), e); assert.deepEqual(max({ ...U, year: y, kind: k, young: true }), young);
  }
  assert.equal(limits({ ...N, year: 2026, kind: 'nintei', young: true, small: true }).limit, 45000000);
  assert.throws(() => limits({ ...N, year: 2031, kind: 'zeh' }));
});
test('住宅ローン控除：年ごとの額', () => {
  const o = { principal: 40000000, rate: 1, years: 35, month: 12, house: 'new', kind: 'zeh', year: 2026 };
  const r = jutaku(o); assert.equal(r.rows.length, 13); assert.equal(r.rows[0].balance, 40000000); assert.equal(r.rows[0].credit, 245000);
  const g = 1 + 0.01 / 12, exact = (40000000 * (g ** 420 - g ** 144)) / (g ** 420 - 1); // 144回返した後の残高
  assert.ok(Math.abs(r.rows[12].balance - exact) < 500); assert.equal(r.rows[12].credit, Math.floor(r.rows[12].balance * 0.007 / 100) * 100);
  const t = jutaku({ ...o, tax: 100000 }); assert.equal(t.used, 1300000);
  assert.equal(jutaku({ ...o, price: 20000000 }).rows[0].credit, 140000);
  assert.equal(jutaku({ ...o, rate: 0, years: 40, month: 1 }).rows[0].balance, 40000000 - 11 * 83333);
  assert.throws(() => jutaku({ ...o, years: 9 }), /10年未満/);
});

test('在職老齢年金：65万円をこえた分の半分', () => {
  assert.deepEqual(zaishoku({ kosei: 100000, pay: 400000, bonus: 1200000 }), { total: 500000, sum: 600000, stop: 0, pay: 100000, free: 450000 });
  assert.equal(zaishoku({ kosei: 150000, pay: 500000, bonus: 1200000 }).stop, 50000); assert.equal(zaishoku({ kosei: 100000, pay: 650000, bonus: 3000000 }).pay, 0);
});
test('遺族年金', () => {
  const w = { type: 'kosei', who: 'wife', years: 10, pay: 300000 };
  assert.equal(hirei(w), Math.round((300000 * 5.481 * 300) / 1000));
  const a = izoku({ ...w, age: 35, children: 2 }); assert.equal(a.kiso, 847300 + 487600); assert.equal(a.kosei, 369968); assert.equal(a.kafu, 0);
  assert.equal(izoku({ ...w, age: 35, children: 3 }).kiso, 847300 + 487600 + 81300);
  assert.equal(izoku({ ...w, age: 40 }).kafu, 635500); assert.equal(izoku({ ...w, age: 29 }).note, 'five'); assert.equal(izoku({ ...w, age: 39 }).kafu, 0);
  const h = { ...w, who: 'husband' }; assert.equal(izoku({ ...h, age: 54 }).total, 0); assert.equal(izoku({ ...h, age: 55 }).note, 'from60'); assert.equal(izoku({ ...h, age: 60 }).kafu, 0); assert.equal(izoku({ ...h, age: 40, children: 1 }).note, 'child');
  assert.equal(izoku({ type: 'kokunen', who: 'wife', age: 45 }).total, 0); assert.equal(izoku({ type: 'kokunen', who: 'husband', age: 45, children: 1 }).total, 1091100);
});
test('障害年金', () => {
  assert.equal(shogai({ type: 'kokunen', grade: 1 }).total, 1059125); assert.equal(shogai({ type: 'kokunen', grade: 2, children: 1, spouse: true }).total, 1091100); assert.equal(shogai({ type: 'kokunen', grade: 3 }).total, 0);
  const o = { type: 'kosei', years: 30, pay: 300000 }, h = Math.round((300000 * 5.481 * 360) / 1000);
  const r = shogai({ ...o, grade: 1, spouse: true }); assert.equal(r.kosei, Math.round(h * 1.25)); assert.equal(r.kakyu, 243800);
  assert.deepEqual([shogai({ ...o, grade: 3, spouse: true }).total, shogai({ ...o, grade: 3 }).floor], [635500, true]);
  assert.equal(shogai({ ...o, pay: 600000, grade: 3 }).kosei, Math.round((600000 * 5.481 * 360) / 1000));
});

test('入学・卒業年：早生まれと4月1日・2日', () => {
  assert.equal(entryYear(2000, 4, 1), 2006); assert.equal(entryYear(2000, 4, 2), 2007); assert.equal(entryYear(2000, 3, 31), 2006); assert.equal(entryYear(2000, 12, 31), 2007);
  const f = (o) => gakureki({ y: 2000, m: 5, d: 1, ...o }).rows.map((r) => `${r.year}/${r.month}`).slice(4);
  assert.deepEqual(f({}), ['2016/4', '2019/3', '2019/4', '2023/3']); assert.deepEqual(f({ wait: 1, repeat: 1, grad: 2 }), ['2016/4', '2019/3', '2020/4', '2025/3', '2025/4', '2027/3']);
  assert.deepEqual(f({ course: 'kosen' }), ['2016/4', '2021/3']); assert.deepEqual(f({ course: 'none' }), ['2016/4', '2019/3']);
  const w = gakureki({ y: 2000, m: 5, d: 1 }).rows; assert.equal(w[7].wareki, '令和5年'); assert.equal(w[5].wareki, '平成31年');
  assert.throws(() => gakureki({ y: 2000, m: 2, d: 30 }));
});
test('純アルコール量（厚労省の例：ビール500ml・5%で20g）', () => {
  assert.equal(grams(500, 5), 20); assert.ok(Math.abs(grams(180, 15) - 21.6) < 1e-9);
  assert.deepEqual(total([[500, 5, 2], [350, 5, 0]], 7), { day: 40, week: 280, average: 40 }); assert.equal(mlFor(20, 5), 500); assert.throws(() => grams(100, 101));
});
test('速さ・時間・距離', () => {
  assert.ok(Math.abs(speed(42195, seconds(4)).kmh - 10.54875) < 1e-9); assert.equal(hms(speed(42195, seconds(4)).pace), '5分41秒');
  assert.equal(hms(time(120000, 60 / 3.6)), '2時間'); assert.ok(Math.abs(distance(4 / 3.6, 1800) - 2000) < 1e-9); assert.equal(hms(3661), '1時間1分1秒'); assert.equal(hms(0), '0秒');
  assert.throws(() => speed(0, 10)); assert.throws(() => speed(10, 0));
});

test('遺族年金・障害年金：会社員の月給が空（0円）なら、0円で計算せずに入力を促す', () => {
  assert.throws(() => izoku({ type: 'kosei', who: 'wife', age: 40, years: 10 }), /月給/);
  assert.throws(() => shogai({ type: 'kosei', grade: 2, years: 10, pay: 0 }), /月給/);
  assert.equal(shogai({ type: 'kokunen', grade: 2 }).total, 847300);
});
