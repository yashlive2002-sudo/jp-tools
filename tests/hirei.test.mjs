import test from 'node:test';
import assert from 'node:assert/strict';
import { constant, formula, yAt, xAt, table, hyperbola, plot, check } from '../assets/js/lib/hirei.js';
import { parse, text } from '../assets/js/lib/renritsu.js';

const c = (kind, x, y) => constant(kind, parse(x), parse(y));

test('比例：1組から比例定数と式を出す', () => {
  assert.equal(formula('direct', c('direct', '2', '6').a), 'y ＝ 3x');
  assert.equal(formula('direct', c('direct', '4', '-2').a), 'y ＝ −(1/2)x');
  assert.equal(formula('direct', c('direct', '-3', '3').a), 'y ＝ −x');
  assert.equal(text(yAt('direct', parse('3'), parse('-5'))), '−15');
  assert.equal(text(xAt('direct', parse('3'), parse('12'))), '4');
});

test('反比例：比例定数は x と y の積', () => {
  assert.equal(formula('inverse', c('inverse', '2', '6').a), 'y ＝ 12/x');
  assert.equal(formula('inverse', c('inverse', '-4', '3').a), 'y ＝ −12/x');
  assert.equal(formula('inverse', c('inverse', '1/2', '3').a), 'y ＝ 3/(2x)');
  assert.equal(text(yAt('inverse', parse('12'), parse('8'))), '3/2');
  assert.equal(text(xAt('inverse', parse('12'), parse('-3'))), '−4');
  assert.equal(yAt('inverse', parse('12'), parse('0')), null);
  assert.equal(xAt('inverse', parse('12'), parse('0')), null);
});

test('0の組と比例定数0は式にならない', () => {
  assert.throws(() => c('direct', '0', '3'), /x が0/);
  assert.throws(() => c('inverse', '3', '0'), /y が0/);
  assert.throws(() => check(parse('0')), /0以外/);
});

test('表：反比例の x＝0 は値がない', () => {
  const t = table('inverse', parse('6'));
  assert.equal(t.length, 7);
  assert.equal(t[3][1], null);
  assert.equal(text(t[5][1]), '3');
});

test('曲線は範囲の中に収まり、原点について対称', () => {
  const [p, q] = hyperbola(-12, 10);
  for (const [x, y] of p) assert.ok(Math.abs(x) <= 10 + 1e-9 && Math.abs(y) <= 10 + 1e-9 && Math.abs(x * y + 12) < 1e-9);
  assert.deepEqual(q[0], [-p[0][0], -p[0][1]]);
  for (const a of ['1/1000', '12', '-9999999']) assert.ok(!/NaN|Infinity/.test(plot('inverse', parse(a), null)));
  assert.ok(!/NaN|Infinity/.test(plot('direct', parse('-1000'), null)));
});

test('renritsu：かっこを付けた数を読む', async () => {
  const { parse, text } = await import('../assets/js/lib/renritsu.js');
  assert.equal(text(parse('(−3)')), '−3');
  assert.equal(text(parse('（1/2）')), '1/2');
  assert.throws(() => parse('(2)(3)'), /読めません/);
});
