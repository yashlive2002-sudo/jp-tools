import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pair, average, level } from '../assets/js/lib/ketsuatsu.js';
import { parse, text } from '../assets/js/lib/renritsu.js';
import { fromPoints, fromSlope, cross, xCross, lineText, graph, range, toNum } from '../assets/js/lib/chokusen.js';
import { password } from '../assets/js/lib/password.js';

test('血圧: 平均と判定', () => {
  assert.deepEqual(average([[128, 82], null, [131, 85]]), { n: 2, up: 129.5, down: 83.5 }); assert.equal(average([null, null]), null);
  assert.equal(level({ up: 134.9, down: 84.9 }), 'mid'); assert.equal(level({ up: 135, down: 70 }), 'high'); assert.equal(level({ up: 110, down: 85 }), 'high');
  assert.equal(level({ up: 114.9, down: 74.9 }), 'normal'); assert.equal(level({ up: 114, down: 75 }), 'mid'); assert.equal(level({ up: 139, down: 89 }, 'clinic'), 'mid'); assert.equal(level({ up: 139, down: 90 }, 'clinic'), 'high'); assert.equal(level({ up: 119, down: 79 }, 'clinic'), 'normal');
});
test('血圧: 入力の間違い', () => {
  assert.equal(pair(null, null, 'a'), null); assert.deepEqual(pair(120, 80, 'a'), [120, 80]);
  for (const [u, d] of [[120, null], [null, 80], [80, 120], [12, 8], [400, 80], [NaN, 80], [100, 100]]) assert.throws(() => pair(u, d, 'a'));
});
const P = (x, y) => [parse(x), parse(y)];
test('直線: 本文の例', () => {
  const l = fromPoints(P('1', '3'), P('3', '7')); assert.equal(lineText(l), 'y ＝ 2x ＋ 1'); assert.equal(text(xCross(l)), '−1/2');
  assert.equal(lineText(fromSlope(parse('-1/2'), P('4', '1'))), 'y ＝ −(1/2)x ＋ 3');
  const r = cross({ a: parse('50'), b: parse('1000') }, { a: parse('20'), b: parse('2200') }); assert.deepEqual([text(r.x), text(r.y)], ['40', '3000']);
  assert.equal(cross({ a: parse('2'), b: parse('1') }, { a: parse('-1/2'), b: parse('1') }).vertical, true);
});
test('直線: 縦・横・平行・同じ', () => {
  assert.equal(lineText(fromPoints(P('3', '1'), P('3', '5'))), 'x ＝ 3'); const h = fromPoints(P('1', '4'), P('5', '4')); assert.equal(lineText(h), 'y ＝ 4'); assert.equal(xCross(h), null);
  assert.equal(xCross(fromPoints(P('1', '0'), P('5', '0'))), 'all'); assert.throws(() => fromPoints(P('1', '1'), P('1', '1')));
  const L = (a, b) => ({ a: parse(a), b: parse(b) }); assert.equal(cross(L('1', '1'), L('1', '2')).kind, 'none'); assert.equal(cross(L('0.5', '1'), L('1/2', '1')).kind, 'same'); assert.equal(lineText(L('-1', '-2')), 'y ＝ −x − 2');
});
test('直線: いろいろな点で、式に入れると成り立つ', () => {
  let s = 5; const rnd = () => String((s = (s * 48271) % 2147483647) % 41 - 20) + (s % 3 ? '' : '/7'), on = (l, x, y) => l.a.n * x.n * l.b.d * y.d + l.b.n * l.a.d * x.d * y.d === y.n * l.a.d * x.d * l.b.d; let n = 0;
  for (let i = 0; i < 10000; i++) {
    const p = P(rnd(), rnd()), q = P(rnd(), rnd()); if (text(p[0]) === text(q[0])) continue; const l = fromPoints(p, q); assert.ok(on(l, ...p) && on(l, ...q)); n += 1;
    const m = { a: parse(rnd()), b: parse(rnd()) }, c = cross(l, m); if (c.kind === 'one') assert.ok(on(l, c.x, c.y) && on(m, c.x, c.y));
    assert.doesNotMatch(graph([l, m], [[toNum(p[0]), toNum(p[1]), 'a']]), /NaN|Infinity|undefined/);
  }
  assert.ok(n > 9000);
});
test('グラフの範囲', () => { assert.deepEqual(range([[3, 7]]), { max: 10, step: 2 }); assert.deepEqual(range([[0, 0]]), { max: 5, step: 1 }); assert.equal(range([[40, 3000]]).max, 5000); });
test('パスワード: 記号なしは1〜2文字長くすると同じくらいの強さ', () => {
  const b = (length, symbols) => password({ length, use: ['lower', 'upper', 'digit'], symbols }).bits, all = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
  for (const n of [12, 16, 20]) { assert.ok(b(n + 1, '') >= b(n, '!#$%&*+-=?@_')); assert.ok(b(n + 2, '') >= b(n, all) - 1); }
});
