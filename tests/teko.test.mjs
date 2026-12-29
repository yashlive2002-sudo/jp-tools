import test from 'node:test';
import assert from 'node:assert/strict';
import { lever, leverWork, pulley, slope } from '../assets/js/lib/teko.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} と ${b}`);

test('てこ：つり合いの4つのうち1つを出す', () => {
  const base = { f1: 2, a1: 0.3, f2: 3, a2: 0.2 };
  for (const k of Object.keys(base)) {
    const r = lever({ ...base, [k]: null });
    assert.equal(r.found, k); near(r[k], base[k]); near(r.moment, 0.6);
  }
  assert.throws(() => lever(base), /空欄/); assert.throws(() => lever({ f1: 1, a1: 1 }), /空欄/);
});
test('てこ：仕事の原理（力点がする仕事は、作用点の重さ×高さ）', () => {
  const r = leverWork({ f1: 10, a1: 0.6, a2: 0.2 }, 0.1);
  near(r.d, 0.3); near(r.J, 30 * 0.1);
});
test('滑車：動滑車1個は力が半分、引く長さが2倍', () => {
  const a = pulley({ weight: 30, ropes: 2, h: 2 }); near(a.force, 15); near(a.pull, 4); near(a.J, 60); near(a.load, 60);
  const b = pulley({ weight: 30, ropes: 2, pulley: 2, h: 2 }); near(b.force, 16); near(b.J, 64); near(b.load, 60);
  const c = pulley({ weight: 30, ropes: 1, h: 2 }); near(c.force, 30); near(c.pull, 2);
  assert.throws(() => pulley({ weight: 30, ropes: 1, pulley: 1, h: 1 }), /定滑車/);
  assert.throws(() => pulley({ weight: 30, ropes: 0, h: 1 }));
});
test('斜面：力は重さ×高さ÷長さ', () => {
  const r = slope({ weight: 50, h: 0.6, length: 1 }); near(r.force, 30); near(r.J, 30); near(r.force * r.pull, r.J);
  near(slope({ weight: 50, h: 1, length: 1 }).force, 50);
  assert.equal(slope({ weight: 50, h: 0.1 + 0.2, length: 0.3 }).force, 50);
  assert.throws(() => slope({ weight: 50, h: 2, length: 1 }), /長く/);
});
