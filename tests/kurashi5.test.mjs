import test from 'node:test';
import assert from 'node:assert/strict';
import { kakyu, month65, ymOf } from '../assets/js/lib/kakyu.js';
import { over75, byAge, pay } from '../assets/js/lib/madoguchi.js';
import { nencho, jishinKojo } from '../assets/js/lib/nencho.js';
import { calcNenshu } from '../assets/js/lib/nenshu.js';
import { fromPrice, priceFor, costFor, discountTimes } from '../assets/js/lib/rieki.js';
import { password } from '../assets/js/lib/password.js';
import { tidy } from '../assets/js/lib/seiri.js';
import { parse, hex, toHsl, fromHsl, toCmyk, contrast, grade } from '../assets/js/lib/iro.js';

test('加給年金：日本年金機構の額と、受け取る期間', () => {
  const r = kakyu({ self: '1961-06-10', spouse: '1964-06-10' });
  assert.equal(r.spouse, 423700); assert.deepEqual(ymOf(r.start), { year: 2026, month: 7 }); assert.deepEqual(ymOf(r.end), { year: 2029, month: 6 }); assert.equal(r.months, 36); assert.equal(r.total, 1271100);
  for (const [b, v] of [['1943-04-02', 423700], ['1943-04-01', 387700], ['1942-04-01', 351800], ['1941-04-01', 315700], ['1940-04-01', 279800]]) assert.equal(kakyu({ self: b, spouse: '1950-01-01' }).spouse, v, b);
  assert.equal(kakyu({ self: '1961-06-10', kids: 3 }).child, 568900); assert.equal(kakyu({ self: '1961-06-10', spouse: '1961-01-01' }).spouse, 0); assert.equal(kakyu({ self: '1961-06-10', spouse: '1964-06-10', spouseLong: true }).months, 0); assert.equal(kakyu({ self: '1961-06-10', spouse: '1964-06-10', long: false, kids: 1 }).child, 0);
  assert.deepEqual(ymOf(month65('1962-01-01')), { year: 2026, month: 12 }); assert.deepEqual(ymOf(month65('1961-12-31')), { year: 2026, month: 12 });
});
test('窓口負担：厚生労働省の基準と計算事例', () => {
  const f = (kazei, nenkin, shunyu, people = 1) => over75({ kazei, nenkin, shunyu, people }).rate;
  assert.equal(f(270000, 3000000, 3000000), 1); assert.equal(f(280000, 2000000, 2000000), 2); assert.equal(f(280000, 1999999, 2000000), 1); assert.equal(f(280000, 3199999, 3200000, 2), 1); assert.equal(f(280000, 3200000, 3200000, 2), 2);
  assert.equal(f(1450000, 3000000, 3830000), 3); assert.equal(f(1450000, 3000000, 3829999), 2); assert.equal(f(1450000, 4000000, 5200000, 2), 3);
  assert.equal(pay(20000, 2), 4000); assert.equal(pay(200000, 2), 40000); assert.equal(pay(12345, 3), 3700); assert.equal(byAge('child'), 2);
});
test('年末調整：年収ツールの税額と一致、住宅ローン控除、対象外', () => {
  for (const [income, spouse, student] of [[3000000, false, 0], [5000000, true, 1], [7000000, true, 0], [12000000, false, 1]]) {
    const n = calcNenshu({ income, pref: '東京都', age: 'under40', spouse, student });
    assert.equal(nencho({ income, withheld: 0, shakai: n.shakai, spouse, student }).refund, -n.tax, String(income));
  }
  // 給与500万円、社会保険料75万円：所得356万円−104万円−75万円＝177万円 → 88,500円×102.1%＝90,358円 → 90,300円
  const a = nencho({ income: 5000000, withheld: 100000, shakai: 750000 }); assert.equal(a.shotoku, 3560000); assert.equal(a.kazei, 1770000); assert.equal(a.tax, 90300); assert.equal(a.refund, 9700);
  const b = nencho({ income: 5000000, withheld: 90300, shakai: 750000, loan: 200000 }); assert.equal(b.tax, 0); assert.equal(b.loanUsed, 88500); assert.equal(b.refund, 90300);
  assert.throws(() => nencho({ income: 20000001, withheld: 0 }), /2,000万円/); assert.throws(() => nencho({ income: NaN, withheld: 0 }), /年収/);
  assert.deepEqual([jishinKojo(30000), jishinKojo(60000), jishinKojo(0, 15000), jishinKojo(45000, 30000)], [30000, 50000, 12500, 50000]);
});
test('利益率', () => {
  const r = fromPrice(700, 1000); assert.equal(r.profit, 300); assert.equal(Math.round(r.margin), 30); assert.equal(Math.round(r.costRate), 70); assert.ok(Math.abs(r.markup - 42.857) < 0.01);
  assert.ok(Math.abs(priceFor(700, 30) - 1000) < 1e-9); assert.equal(costFor(1000, 30), 700); assert.equal(discountTimes(700, 1000, 10), 1.5); assert.equal(discountTimes(700, 1000, 30), null); assert.throws(() => priceFor(700, 100));
  assert.equal(fromPrice(1200, 1000).profit, -200);
});
test('パスワード作成：種類がすべて入る', () => {
  for (let i = 0; i < 300; i++) { const p = password({ length: 8, use: ['lower', 'upper', 'digit'], symbols: '!#', easy: true }).text; assert.equal(p.length, 8); assert.match(p, /[a-z]/); assert.match(p, /[A-Z]/); assert.match(p, /[0-9]/); assert.match(p, /[!#]/); assert.doesNotMatch(p, /[Il1O0o|]/); }
  assert.equal(password({ length: 16, use: ['lower', 'upper', 'digit'] }).bits, 95); assert.throws(() => password({ length: 16, use: [] })); assert.throws(() => password({ length: 16, use: ['lower'], symbols: 'あ' })); assert.throws(() => password({ length: 3, use: ['lower'] }));
});
test('テキスト整理', () => {
  assert.equal(tidy('b\r\na\n\nb', { blank: true, dedupe: true, sort: 'asc' }).text, 'a\nb'); assert.equal(tidy('あ\nい', { join: '' }).text, 'あい'); assert.equal(tidy('a10\na2', { sort: 'asc' }).text, 'a2\na10');
  assert.equal(tidy('  x \n　y', { trim: true }).text, 'x\ny'); assert.equal(tidy('a  b　　c', { space: true }).text, 'a b　c'); assert.equal(tidy('a\nb', { number: true, prefix: '「', suffix: '」' }).text, '1. 「a」\n2. 「b」');
  assert.deepEqual(tidy('a\na\na', { dedupe: true }), { text: 'a', before: 3, after: 1, removed: 2 }); assert.equal(tidy('').after, 0); assert.equal(tidy('1\n2\n3', { sort: 'reverse', join: ',' }).text, '3,2,1');
});
test('カラーコード', () => {
  for (const s of ['#1A73E8', '1a73e8', 'rgb(26, 115, 232)', '26,115,232', '＃１Ａ７３Ｅ８']) assert.equal(hex(parse(s)), '#1A73E8', s);
  assert.equal(hex(parse('#abc')), '#AABBCC'); assert.deepEqual(toHsl([255, 0, 0]).map(Math.round), [0, 100, 50]); assert.deepEqual(fromHsl(120, 100, 25), [0, 128, 0]); assert.deepEqual(parse('hsl(240, 100%, 50%)'), [0, 0, 255]);
  for (let i = 0; i < 4096; i += 37) { const c = [i % 256, (i * 7) % 256, (i * 13) % 256]; assert.deepEqual(fromHsl(...toHsl(c)), c); }
  assert.deepEqual(toCmyk([255, 0, 0]).map(Math.round), [0, 100, 100, 0]); assert.deepEqual(toCmyk([0, 0, 0]), [0, 0, 0, 100]);
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21); assert.ok(Math.abs(contrast([119, 119, 119], [255, 255, 255]) - 4.48) < 0.01); assert.equal(grade(4.5), '読みやすい（AA）'); assert.throws(() => parse('256,0,0')); assert.throws(() => parse('あか'));
});
