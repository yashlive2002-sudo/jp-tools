import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compose, slopeSplit, strings, figure, parseAngle, fmt } from '../assets/js/lib/chikara.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} と ${b}`);
const page = readFileSync(new URL('../pages/chikara.html', import.meta.url), 'utf8');
const cells = (name) => [...page.match(new RegExp(`<tr><th>${name}</th>(.*?)</tr>`))[1].matchAll(/<td>([^<]*)<\/td>/g)].map((m) => m[1]);

test('合力：一直線・直角・120度と、早見表', () => {
  near(compose(3, 4, 0).force, 7); near(compose(3, 4, 180).force, 1); near(compose(3, 4, 90).force, 5);
  near(compose(10, 10, 120).force, 10); near(compose(3, 4, 180).direction, 180); near(compose(4, 3, 180).direction, 0);
  assert.equal(compose(5, 5, 180).force, 0); assert.equal(compose(5, 5, 180).direction, null);
  assert.deepEqual(cells('合力'), [0, 60, 90, 120, 180].map((a) => `${fmt(compose(10, 10, a).force)}N`));
  assert.throws(() => compose(1, 1, 181), /180度/); assert.throws(() => compose(1, 1, -1));
});
test('斜面の分解：3:4:5 と角度、早見表', () => {
  for (const s of [{ height: 3, length: 5 }, { height: 3, base: 4 }]) { const r = slopeSplit(10, s); near(r.along, 6); near(r.normal, 8); }
  const t = [30, 45, 60].map((angle) => slopeSplit(10, { angle }));
  assert.deepEqual(cells('平行な分力'), t.map((r) => `${fmt(r.along)}N`));
  assert.deepEqual(cells('垂直な分力'), t.map((r) => `${fmt(r.normal)}N`));
  assert.throws(() => slopeSplit(10, { height: 5, length: 5 }), /長く/);
  assert.throws(() => slopeSplit(10, { angle: 90 }), /90度/);
});
test('2本の糸：分力の合計が重力と一致する', () => {
  for (const [a, b] of [[60, 60], [30, 60], [90, 45], [10, 80], [89, 89]]) {
    const r = strings(12, a, b), R = Math.PI / 180;
    near(r.left * Math.sin(a * R), r.right * Math.sin(b * R));
    near(r.left * Math.cos(a * R) + r.right * Math.cos(b * R), 12);
  }
  near(strings(10, 60, 60).left, 10); near(strings(10, 90, 45).left, 10);
  assert.deepEqual(cells('1本が引く力'), [30, 45, 60, 75].map((a) => `${fmt(strings(10, a, a).left)}N`));
  assert.throws(() => strings(10, 90, 90), /水平/); assert.throws(() => strings(10, 0, 30)); assert.throws(() => strings(10, 91, 30));
});
test('角度の読み取りと、図に壊れた数が出ないこと', () => {
  assert.equal(parseAngle('１２０度'), 120); assert.equal(parseAngle(' 30° '), 30); assert.equal(parseAngle(''), null);
  assert.throws(() => parseAngle('-30'), /読めません/); assert.throws(() => parseAngle('abc'));
  for (const to of [[1e9, 0], [1e-9, 1e-9], [0, 0]]) {
    assert.doesNotMatch(figure({ title: 't', arrows: [{ from: [0, 0], to, color: '#000', label: 'F' }] }), /NaN|Infinity/);
  }
});
