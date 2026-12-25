import test from 'node:test';
import assert from 'node:assert/strict';
import { saishushoku, need, CAP, TOTAL_DAYS } from '../assets/js/lib/saishushoku.js';
import { A, B, ENVELOPES, fit, paper } from '../assets/js/lib/kami.js';
import { drill, masu, KINDS } from '../assets/js/lib/drill.js';
import { generators } from '../scripts/generators.mjs';
import { genzei } from '../assets/js/lib/iryohi.js';
import { kurashiGenerators } from '../scripts/generators-kurashi.mjs';

const s = (o) => saishushoku({ monthly: 250000, age: 35, total: 90, left: 60, ...o });
test('再就職手当：率の境目・上限・端数', () => {
  assert.deepEqual([s({}).daily, s({}).rate, s({}).pay], [5775, 70, 242550]);
  assert.deepEqual([s({ left: 59 }).rate, s({ left: 30 }).rate, s({ left: 29 }).rate, s({ left: 29 }).pay], [60, 60, 0, 0]);
  assert.equal(s({ monthly: 900000, left: 90 }).daily, CAP.under60); assert.equal(s({ monthly: 900000, age: 62, left: 90 }).daily, 5454);
  assert.equal(s({ monthly: 900000, left: 90 }).pay, Math.floor(6745 * 90 * 0.7)); assert.ok(s({ monthly: 900000 }).capped); assert.ok(!s({}).capped);
  for (const t of TOTAL_DAYS) { const { r60, r70 } = need(t); assert.deepEqual([r60 - 1, r60, r70 - 1, r70].map((left) => s({ total: t, left }).rate), [0, 60, 60, 70], String(t)); }
  assert.throws(() => s({ age: 65 }), /65歳/); assert.throws(() => s({ left: 91 }), /0〜90/); assert.throws(() => s({ total: 100 }));
});
test('就業促進定着手当：差額と20%の上限', () => {
  assert.equal(s({ next: 250000 }).settle.pay, 0); assert.equal(s({ next: 300000 }).settle.pay, 0);
  const a = s({ next: 245000 }).settle; assert.equal(a.drop, 8333 - 8166); assert.equal(a.pay, 167 * 182);
  const b = s({ next: 200000 }).settle; assert.equal(b.max, 5775 * 60 * 0.2); assert.equal(b.pay, b.max);
  assert.equal(s({ monthly: 900000, next: 800000 }).settle.pay, 0); // どちらも賃金日額の上限を超える
  assert.equal(s({ left: 10, next: 100000 }).settle.pay, 0);
});
test('紙：大きさ・倍率・封筒に入るか', () => {
  assert.deepEqual(A[4], ['A4', 210, 297]); assert.deepEqual(A[10], ['A10', 26, 37]); assert.deepEqual(B[5], ['B5', 182, 257]); assert.deepEqual(B[10], ['B10', 32, 45]);
  for (const [a, b, p] of [['A4', 'A3', 141], ['A3', 'A4', 70], ['B5', 'A4', 115], ['A4', 'B5', 86], ['A4', 'B4', 122], ['B4', 'A4', 81], ['A4', 'A4', 100]]) assert.equal(fit(a, b).percent, p, a + b);
  assert.equal(fit('A4', 'A3').cut, 2); assert.equal(fit('A6', 'A4').cut, 4); assert.equal(fit('A3', 'A4').cut, 0); assert.equal(fit('名刺', 'A4').cut, 10);
  const third = (x) => { const [, w, h] = paper(x); return [h / 3, w]; }, half = (x) => { const [, w, h] = paper(x); return [h / 2, w]; }, flat = (x) => paper(x).slice(1);
  const goes = { 長形3号: [third('A4')], 長形4号: [third('B5')], 角形2号: [flat('A4')], 角形3号: [flat('B5')], 角形6号: [flat('A5'), half('A4')] };
  for (const [name, w, h] of ENVELOPES) for (const [a, b] of goes[name]) assert.ok(a < w && b < h, name);
  assert.throws(() => paper('A99'));
});
test('計算プリント：答え・範囲・重なり・同じ番号なら同じ問題', () => {
  for (const kind of Object.keys(KINDS)) for (let seed = 1; seed <= 300; seed++) {
    const list = drill({ kind, count: 40, seed });
    assert.equal(list.length, 40);
    const unique = new Set(list.map((p) => `${p.a},${p.b}`)).size; assert.equal(unique, kind === 'addup' || kind === 'subdown' ? 36 : 40, kind);
    for (const { a, op, b, answer } of list) {
      const [v, rest = 0] = answer.split(' あまり ').map(Number);
      const ok = op === '+' ? a + b === v : op === '−' ? a - b === v && v >= 0 : op === '×' ? a * b === v : v * b + rest === a && rest < b;
      assert.ok(ok, `${a}${op}${b}=${answer}`);
      if (kind === 'addup') assert.ok(v >= 11 && a < 10 && b < 10); if (kind === 'subdown') assert.ok(a % 10 < b && v < 10);
      if (kind === 'div') assert.equal(rest, 0); if (kind === 'divr') assert.ok(rest > 0 && v <= 9);
    }
  }
  assert.deepEqual(drill({ kind: 'kuku', count: 20, seed: 7 }), drill({ kind: 'kuku', count: 20, seed: 7 }));
  assert.notDeepEqual(drill({ kind: 'kuku', count: 20, seed: 7 }), drill({ kind: 'kuku', count: 20, seed: 8 }));
  assert.throws(() => drill({ kind: 'kuku', count: 20, seed: 0 })); assert.throws(() => drill({ kind: 'toString', count: 20, seed: 1 }));
});
test('百ます計算：10×10で、ひき算はマイナスにならない', () => {
  for (let seed = 1; seed < 200; seed++) for (const op of ['+', '−', '×']) {
    const g = masu({ op, seed }); assert.equal(new Set(g.top).size, 10); assert.equal(new Set(g.side).size, 10);
    assert.ok(g.answers.flat().length === 100 && g.answers.flat().every((x) => x >= 0));
    assert.equal(g.answers[3][4], op === '+' ? g.top[4] + g.side[3] : op === '−' ? g.top[4] - g.side[3] : g.top[4] * g.side[3]);
  }
});
test('建ぺい率の早見表：上限を切り上げない', () => {
  assert.match(kurashiGenerators['kenpei-table'](), /<th>165㎡<\/th><td>82\.5／165<\/td>/);
});
test('間の早見表：910mmモジュールは半間が910mm、1間が1,820mm', () => {
  const html = generators['ken-table']();
  const rows = [...html.matchAll(/<tr><td>(半間|[\d.]+間)<\/td><td>.*?<\/td><td>([\d,.]+)cm<\/td><td>([\d,]+)mm<\/td>/g)];
  assert.equal(rows.length, 9);
  for (const [, ken, cm, mm] of rows) {
    const k = ken === '半間' ? 0.5 : parseFloat(ken), num = (x) => Number(x.replaceAll(',', ''));
    assert.equal(num(mm), k * 1820, ken); assert.ok(Math.abs(num(cm) * 10 / num(mm) - 1) < 0.002, ken);
  }
});
test('医療費控除：住民税の所得割が0円になるときは、調整控除の分を引いた額まで', () => {
  // 課税所得54万円の所得割は 54,000 − 2,500 ＝ 51,500円。これより多くは減らない
  assert.equal(genzei({ kazei: 0, juminKazei: 540000, deduction: 900000 }).jumin, 51500);
  assert.equal(genzei({ kazei: 0, juminKazei: 540000, deduction: 100000 }).jumin, 10000);
  assert.equal(genzei({ kazei: 0, juminKazei: 30000, deduction: 900000 }).jumin, 1500);
  assert.equal(genzei({ kazei: 0, juminKazei: 0, deduction: 900000 }).jumin, 0);
});
