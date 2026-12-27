import { test } from 'node:test';
import assert from 'node:assert/strict';
import { points, right, sss, sas, asa, ssa, kind, figure, sin, cos, tan, heron } from '../assets/js/lib/sankaku.js';
import { fromSalt, fromPercent, mix, change, toTarget, blend, fmt } from '../assets/js/lib/shokuensui.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} ${b}`);

test('直角三角形', () => {
  const t = right({ a: 3, b: 4, c: null }); assert.deepEqual([t.c, t.exact, t.area, kind(t)], [5, '5', 6, '直角三角形']);
  assert.equal(right({ a: 1, b: 3, c: null }).exact, '√10'); assert.equal(right({ a: 1, b: null, c: 2 }).exact, '√3'); assert.equal(right({ a: null, b: 5, c: 13 }).a, 12); near(right({ a: 10, b: 100, c: null }).A, 5.71059, 1e-5); assert.equal(right({ a: 1.5, b: 2, c: null }).exact, null);
  for (const [a, b, c] of [[5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]]) assert.equal(right({ a, b, c: null }).exact, String(c));
  assert.throws(() => right({ a: 3, b: 4, c: 5 })); assert.throws(() => right({ a: 3, b: null, c: 3 })); assert.throws(() => right({ a: 0, b: 3, c: null }));
});
test('三角形: 3辺・2辺と角・1辺と2角', () => {
  near(sss(5, 6, 7).area, Math.sqrt(216)); assert.equal(kind(sss(2, 2, 2)), '正三角形'); assert.equal(sss(3, 4, 5).C, 90); assert.throws(() => sss(2, 3, 6)); assert.throws(() => sss(1, 2, 3)); assert.throws(() => sss(0.1, 0.2, 0.3));
  assert.equal(sas(5, 8, 60).a, 7); near(sas(1, 1, 90).a, Math.SQRT2); const t = asa(10, 45, 60); near(t.C, 75); near(t.a, 7.32051, 1e-5); assert.throws(() => asa(10, 90, 90));
});
test('三角形: 2辺と向かいの角（答えの数）', () => {
  assert.equal(ssa(6, 8, 40).length, 2); assert.equal(ssa(4, 8, 30).length, 1); assert.equal(ssa(4, 8, 30)[0].B, 90); assert.equal(ssa(3, 8, 30).length, 0); assert.equal(ssa(9, 8, 40).length, 1); assert.equal(ssa(8, 8, 40).length, 1); assert.equal(ssa(9, 8, 120).length, 1); assert.equal(ssa(8, 8, 120).length, 0); assert.equal(ssa(5, 8, 90).length, 0);
});
test('三角形: 作ってから、別の方法で同じ形に戻る', () => {
  let s = 3; const r = (a, b) => a + ((s = (s * 48271) % 2147483647) / 2147483647) * (b - a);
  for (let i = 0; i < 20000; i++) {
    const A = r(3, 170), t = asa(r(1, 100), A, r(2, 178 - A)), u = sss(t.a, t.b, t.c), w = sas(t.b, t.c, t.A); near(u.A, t.A, 1e-5); near(u.B, t.B, 1e-5); near(w.a, t.a); near(t.area, (t.b * t.c * Math.sin((t.A * Math.PI) / 180)) / 2, 1e-5);
    const l = ssa(t.a, t.b, t.A); assert.ok(l.some((x) => Math.abs(x.c - t.c) < 1e-4 * t.c + 1e-6), JSON.stringify(t)); for (const x of l) near(x.A + x.B + x.C, 180); assert.doesNotMatch(figure(t), /NaN|Infinity/);
  }
  near(heron(3, 4, 5), 6);
});
test('三角形: 座標の3点', () => { assert.equal(points([0, 0], [6, 1], [2, 5]).area, 14); assert.equal(points([-3, 0], [0, 4], [0, 0]).C, 90); assert.throws(() => points([0, 0], [1, 1], [2, 2])); assert.throws(() => points([1, 1], [1, 1], [2, 5])); assert.throws(() => points([0, 0], [NaN, 1], [2, 5])); });
test('三角比', () => { assert.deepEqual([sin(30), cos(60), tan(45), sin(180), cos(90), tan(90), tan(0), tan(135), cos(180), tan(270)], [0.5, 0.5, 1, 0, 0, null, 0, -1, -1, null]); near(tan(60), Math.sqrt(3)); near(sin(-30), -0.5); near(cos(300), 0.5); });
test('食塩水: 本文の例', () => {
  assert.equal(fromSalt(20, 180).percent, 10); assert.equal(mix(5, 200, 10, 300).percent, 8); assert.deepEqual(blend(5, 10, 8, 300), { g1: 120, g2: 180 });
  assert.equal(change(8, 300, 'water', 100).percent, 6); assert.equal(change(8, 300, 'dry', 100).percent, 12); near(change(8, 300, 'salt', 100).percent, 31); assert.equal(fmt((36 / 136) * 100), '26.47');
  const r = toTarget(8, 300, 12); assert.equal(r.dry, 100); near(change(8, 300, 'salt', r.salt).percent, 12); assert.equal(toTarget(8, 300, 6).water, 100); assert.deepEqual(toTarget(8, 300, 8), { water: 0 });
});
test('食塩水: 間違いと境目', () => {
  assert.throws(() => fromSalt(0, 0)); assert.throws(() => fromPercent(101, 5)); assert.throws(() => fromPercent(5, 0)); assert.throws(() => change(8, 300, 'dry', 277)); assert.equal(change(8, 300, 'dry', 276).percent, 100); assert.throws(() => change(0, 300, 'dry', 300)); assert.throws(() => toTarget(8, 300, 0)); assert.equal(toTarget(8, 300, 100).salt, null); near(toTarget(0, 90, 10).salt, 10);
  assert.throws(() => blend(5, 10, 11, 300)); assert.throws(() => blend(5, 5, 5, 300)); assert.equal(fmt(-0), '0'); assert.equal(fmt(1.005), '1.01');
});

test('食塩水：水に入れる塩の早見表は、入れたあとの濃度が指定どおり', async () => {
  const { toTarget, fromSalt } = await import('../assets/js/lib/shokuensui.js');
  const { generators } = await import('../scripts/generators.mjs');
  for (const w of [100, 200, 500, 1000]) for (const p of [1, 2, 3, 5, 10]) assert.ok(Math.abs(fromSalt(toTarget(0, w, p).salt, w).percent - p) < 1e-9);
  const html = generators['shokuensui-shio']();
  for (const v of ['1', '5.3', '30.9', '111.1']) assert.ok(html.includes(`>${v}<`), v);
});
