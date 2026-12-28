import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromColumns, fromRows, soukan, strength, lineText, scatter, show } from '../assets/js/lib/soukan.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('ページの例：r ≒ 0.775、y = 0.6x + 2.2', () => {
  const s = soukan(fromColumns('1 2 3 4 5', '2,4,5,4,5'));
  near(s.mx, 3); near(s.my, 4); near(s.cov, 1.2); near(s.vx, 2); near(s.vy, 1.2);
  near(s.r, 1.2 / Math.sqrt(2.4)); near(s.a, 0.6); near(s.b, 2.2);
  assert.equal(lineText(s), 'y ＝ 0.6x ＋ 2.2');
});

test('完全な相関は ±1、y = x² は 0', () => {
  near(soukan(fromColumns('1 2 3', '10 20 30')).r, 1);
  near(soukan(fromColumns('1 2 3', '30 20 10')).r, -1);
  near(soukan(fromColumns('-2 -1 0 1 2', '4 1 0 1 4')).r, 0);
  assert.equal(lineText(soukan(fromColumns('1 2 3', '-1 -2 -3'))), 'y ＝ −1x ＋ 0');
  assert.equal(lineText(soukan(fromColumns('1 2 3', '-3 -2 -1'))), 'y ＝ 1x − 4');
});

test('全部同じ値は r が決まらない', () => {
  const y = soukan(fromColumns('1 2 3', '5 5 5'));
  assert.equal(y.r, null); near(y.a, 0); near(y.b, 5);
  const x = soukan(fromColumns('0.1 0.1 0.1', '1 2 3'));
  assert.equal(x.r, null); assert.equal(x.a, null);
  assert.equal(strength(null), '相関係数は決まりません');
});

test('表の貼り付け（タブ・空白・カンマ・桁区切り・単位・全角）', () => {
  assert.deepEqual(fromRows('1\t2\n3 4\n5,6\n７　８'), { xs: [1, 3, 5, 7], ys: [2, 4, 6, 8] });
  assert.deepEqual(fromRows('170cm\t1,200\n180cm\t1,500'), { xs: [170, 180], ys: [1200, 1500] });
  assert.throws(() => fromRows('1,200\n2,300'), /空白かタブ/);
  assert.throws(() => fromRows('1 2 3\n4 5'), /1行目/);
  assert.throws(() => fromRows('1m50cm 2\n3 4'), /単位|読めない/);
  assert.throws(() => fromRows(''), /入れてください/);
});

test('個数の違い・少なすぎ・大きすぎはエラー', () => {
  assert.throws(() => fromColumns('1 2 3', '1 2'), /x は3個、y は2個/);
  assert.throws(() => fromColumns('1', '2'), /2組以上/);
  assert.throws(() => fromColumns('', ''), /入れてください/);
  assert.throws(() => fromColumns('1 2e12', '1 2'), /読めません|10億/);
});

test('強さの言い方の境目', () => {
  assert.equal(strength(0.7), '強い正の相関');
  assert.equal(strength(-0.69), '中くらいの負の相関');
  assert.equal(strength(0.4), '中くらいの正の相関');
  assert.equal(strength(0.2), '弱い正の相関');
  assert.equal(strength(-0.19), '相関はほとんどない');
});

test('散布図に NaN が出ない', () => {
  for (const [x, y] of [['5 5', '1 1'], ['-1000000000 1000000000', '0.000001 0.000002'], ['1 2 3', '1 2 100']]) {
    const d = fromColumns(x, y), svg = scatter(d, soukan(d));
    assert.ok(!/NaN|Infinity|undefined/.test(svg), svg);
  }
  assert.equal(show(1234567.8), '1,234,568');
});

test('見出しの行は読み飛ばし、桁区切りに読めて1個になる欄は区切り方を知らせる', () => {
  assert.deepEqual(fromRows('勉強時間\t点数\n1\t40\n2\t45'), { xs: [1, 2], ys: [40, 45] });
  assert.deepEqual(fromRows('x,y\n1,2\n3,4'), { xs: [1, 3], ys: [2, 4] });
  assert.throws(() => fromRows('x y\n1 2\n3'), /3行目/);
  assert.throws(() => fromColumns('100,200,300', '400,500,600'), /空白か改行/);
  assert.throws(() => fromColumns('100,200,300', '1 2 3'), /空白か改行/);
  assert.deepEqual(fromColumns('1,000 2,000', '1 2'), { xs: [1000, 2000], ys: [1, 2] });
});
