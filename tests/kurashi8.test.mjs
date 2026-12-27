import test from 'node:test';
import assert from 'node:assert/strict';
import { nenkinTax, choseiBoth, rojinHaigusha } from '../assets/js/lib/shotokuzei.js';
import { kakei } from '../assets/js/lib/kakei.js';
import { toRoman, fromRoman } from '../assets/js/lib/roman.js';
import { parse, calc, text, mixed, decimal, common } from '../assets/js/lib/bunsu.js';

test('年金と給料の両方：所得金額調整控除と、70歳以上の配偶者', () => {
  // No.1411：{10万円まで＋10万円まで}−10万円
  assert.equal(choseiBoth(500000, 900000), 100000); assert.equal(choseiBoth(60000, 900000), 60000);
  assert.equal(choseiBoth(40000, 50000), 0); assert.equal(choseiBoth(0, 900000), 0); assert.equal(choseiBoth(900000, 0), 0);
  // 年金200万円（所得90万円）＋給料150万円（所得76万円−10万円）
  const r = nenkinTax({ income: 2000000, salary: 1500000 });
  assert.equal(r.nenkin, 900000); assert.equal(r.kyuyo, 660000); assert.equal(r.shotoku, 1560000);
  assert.equal(r.kazei, 520000); assert.equal(r.net, 3500000 - r.tax - r.jumin);
  assert.throws(() => nenkinTax({ income: 1000000, salary: 13000000 }), /対応していません/);
  // No.1191 の表
  assert.deepEqual([9000000, 9500000, 10000000, 10000001].map((s) => rojinHaigusha(s)[0]), [480000, 320000, 160000, 0]);
  const a = nenkinTax({ income: 3000000, spouse: true }), b = nenkinTax({ income: 3000000, spouse: 'old' });
  assert.equal(a.haigusha, 380000); assert.equal(b.haigusha, 480000); assert.ok(b.tax + b.jumin < a.tax + a.jumin);
});

test('家計：貯蓄率、目標との差、たまるまでの月数', () => {
  const r = kakei({ income: 300000, costs: { home: 90000, food: 60000, etc: 105000 }, bonus: 120000, goal: 20, saved: 130000 });
  assert.equal(r.spend, 255000); assert.equal(r.rest, 45000); assert.equal(r.rate, 15);
  assert.equal(r.year, 660000); assert.equal(r.target, 60000); assert.equal(r.cut, 15000);
  assert.equal(r.list[0].key, 'etc'); assert.equal(r.fund, 1530000);
  assert.equal(r.months, 26); // (153万−13万)÷5.5万＝25.45…
  assert.equal(kakei({ income: 200000, costs: { a: 210000 } }).months, null);
  assert.equal(kakei({ income: 200000, costs: { a: 100000 }, saved: 600000 }).months, 0);
  assert.throws(() => kakei({ income: 0, costs: {} })); assert.throws(() => kakei({ income: 1, costs: { a: NaN } }));
});

test('ローマ数字：1〜3999の往復と、決まりに合わない書き方', () => {
  for (let i = 1; i <= 3999; i += 1) assert.equal(fromRoman(toRoman(i)), i);
  assert.equal(toRoman(2027), 'MMXXVII'); assert.equal(toRoman(1994), 'MCMXCIV'); assert.equal(fromRoman('Ⅻ'), 12); assert.equal(fromRoman(' xiv '), 14);
  for (const s of ['', 'IIII', 'IC', 'VX', 'ABC', 'MMMM', 'IIV']) assert.throws(() => fromRoman(s));
  for (const x of [0, 4000, 1.5, NaN]) assert.throws(() => toRoman(x));
});

test('分数：四則、帯分数、小数、循環小数', () => {
  const f = (a, op, b) => text(calc(parse(a), op, parse(b)));
  assert.equal(f('1/2', '+', '1/3'), '5/6'); assert.equal(f('1 2/3', '-', '3/4'), '11/12'); assert.equal(f('2/3', '*', '3/4'), '1/2');
  assert.equal(f('1/2', '/', '1/4'), '2'); assert.equal(f('0.75', '+', '１／４'), '1'); assert.equal(f('1/4', '-', '1/2'), '-1/4');
  assert.throws(() => f('1/2', '/', '0')); assert.throws(() => parse('1/0')); assert.throws(() => parse('a')); assert.throws(() => parse('')); assert.throws(() => parse('.'));
  assert.equal(mixed(parse('-7/3')), '-2 1/3'); assert.equal(mixed(parse('2/3')), null); assert.equal(mixed(parse('4/2')), null);
  assert.deepEqual(decimal(parse('1/6')), { exact: false, head: '0.1', loop: '6' });
  assert.deepEqual(decimal(parse('1/7')), { exact: false, head: '0.', loop: '142857' });
  assert.deepEqual(decimal(parse('-3/8')), { exact: true, head: '-0.375', loop: '' });
  assert.equal(decimal(parse('1/97')).loop, null);
  assert.deepEqual(common(parse('1/6'), parse('3/4')), { d: 12n, a: 2n, b: 9n });
});

test('家計：手取りを万円のつもりで入れたら、円で入れるよう案内する', () => {
  assert.throws(() => kakei({ income: 28, costs: {} }), /円で入れて/); assert.equal(kakei({ income: 1000, costs: {} }).rest, 1000);
});
