import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, digits, ambiguous, round, addSub, mulDiv, plain, plainIsClear, scientific, trim } from '../assets/js/lib/yukosuji.js';

const sci = (v) => { const s = scientific(v); return `${s.a}e${s.n}`; };

test('有効数字の桁数', () => {
  for (const [s, n] of [['12.3', 3], ['0.00120', 3], ['1.00', 3], ['100.0', 4], ['1200', 4], ['1.2×10^3', 2], ['0.5', 1], ['3', 1], ['0', 0], ['0.00', 0]]) {
    assert.equal(digits(parse(s)), n, s);
  }
  assert.ok(ambiguous('1200'));
  assert.ok(ambiguous('1,200'));
  assert.ok(!ambiguous('1200.0'));
  assert.ok(!ambiguous('1201'));
});

test('いろいろな書き方を読む', () => {
  for (const s of ['1.2×10^-3', '1.2×10⁻³', '１．２×１０＾－３', '1.2e-3', '1.2E−3', '1.2x10^(-3)', '1.2*10^-3', '1.2×10の-3乗', '0.0012', ' 0.0012 ', '.0012']) {
    assert.equal(sci(parse(s)), '1.2e-3', s);
  }
  assert.equal(sci(parse('6.02×10²³')), '6.02e23');
  assert.equal(sci(parse('10^5')), '1e5');
  assert.equal(sci(parse('10⁵')), '1e5');
  assert.equal(sci(parse('-1.5×10')), '−1.5e1');
  // 指数の ^ が貼り付けで消えた形は、読みまちがえずに止める
  for (const s of ['1.2×103', '', 'abc', '.', '1.2.3', '×10^3', '1e999', `1${'0'.repeat(31)}`]) assert.throws(() => parse(s), Error, s);
});

test('四捨五入で有効数字をそろえる', () => {
  const r = (s, k) => sci(round(parse(s), k));
  assert.equal(r('3.14159', 3), '3.14e0');
  assert.equal(r('2.675', 3), '2.68e0');
  assert.equal(r('9.996', 3), '1.00e1');
  assert.equal(r('0.000999', 1), '1e-3');
  assert.equal(r('-1.25', 2), '−1.3e0');
  assert.equal(r('2', 3), '2.00e0');
  assert.equal(r('123456', 2), '1.2e5');
  assert.throws(() => round(parse('1'), 0));
  assert.throws(() => round(parse('1'), 1.5));
});

test('足し算・引き算は末尾の位で合わせる', () => {
  const f = (a, op, b) => plain(addSub(parse(a), parse(b), op).result);
  assert.equal(f('12.3', '+', '4.56'), '16.9');
  assert.equal(f('100', '-', '0.4'), '100');
  assert.equal(f('5.00', '-', '5.00'), '0.00');
  assert.equal(f('1.2×10^3', '+', '34'), '1200');
  assert.equal(sci(addSub(parse('1.2×10^3'), parse('34'), '+').result), '1.2e3');
  assert.equal(f('1.0', '-', '2.55'), '−1.6');
});

test('かけ算・わり算は桁数の少ないほうに合わせる', () => {
  const f = (a, op, b) => sci(mulDiv(parse(a), parse(b), op).result);
  assert.equal(f('2.5', '*', '3.42'), '8.6e0'); // 8.55
  assert.equal(f('12.0', '*', '3.0'), '3.6e1');
  assert.equal(f('1.00', '/', '3.0'), '3.3e-1');
  assert.equal(f('2.0', '/', '3.00'), '6.7e-1');
  assert.equal(f('10.0', '/', '4.00'), '2.50e0');
  assert.equal(f('6.02×10^23', '*', '-2.0'), '−1.2e24');
  assert.equal(f('1', '/', '8'), '1e-1');
  const d = mulDiv(parse('1.00'), parse('3.00'), '/');
  assert.ok(d.cut);
  assert.equal(plain(trim(mulDiv(parse('10.0'), parse('4.00'), '/').exact)), '2.5');
  assert.throws(() => mulDiv(parse('1'), parse('0'), '/'), /0で割る/);
  assert.throws(() => mulDiv(parse('0'), parse('2'), '*'), /0は有効数字/);
});

test('わり算の四捨五入が分数の計算と一致する', () => {
  for (let a = 1; a <= 60; a++) {
    for (let b = 1; b <= 60; b++) {
      const r = mulDiv(parse(a.toPrecision(3)), parse(b.toPrecision(3)), '/').result;
      const q = a / b, e = Math.floor(Math.log10(q) + 1e-12) - 2; // 3けた
      const want = Math.floor((a * 10 ** -e) / b + 0.5 + 1e-9);
      assert.equal(Number(plain(r)), Number((want * 10 ** e).toPrecision(12)), `${a}/${b}`);
    }
  }
});

test('ふつうの書き方', () => {
  assert.equal(plain(parse('1.20×10^-4')), '0.000120');
  assert.equal(plain(parse('-12.5')), '−12.5');
  assert.equal(plain(parse('3×10^4')), '30000');
  assert.ok(!plainIsClear(parse('1200')));
  assert.ok(plainIsClear(parse('12.00')));
  assert.equal(scientific(parse('0')), null);
});
