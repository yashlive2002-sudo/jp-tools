import test from 'node:test';
import assert from 'node:assert/strict';
import { kunren } from '../assets/js/lib/kunren.js';

test('職業訓練受講給付金：収入の境目（本人8万・世帯30万、通所手当だけは12万・34万）', () => {
  const k = (self, family) => kunren({ self, family, fare: 10000 }).kind;
  assert.equal(k(80000, 220000), 'full'); assert.equal(k(80001, 0), 'fare'); assert.equal(k(80000, 220001), 'fare');
  assert.equal(k(120000, 220000), 'fare'); assert.equal(k(120001, 0), 'none'); assert.equal(k(0, 340000), 'fare'); assert.equal(k(0, 340001), 'none');
});
test('職業訓練受講給付金：額と、ほかの条件', () => {
  const r = kunren({ self: 0, fare: 12000, lodging: true, months: 4 }); assert.equal(r.monthly, 100000 + 12000 + 10700); assert.equal(r.total, r.monthly * 4);
  const c = kunren({ self: 0, fare: 50000 }); assert.equal(c.tsusho, 42500); assert.equal(c.cut, true);
  const f = kunren({ self: 100000, fare: 12000, lodging: true }); assert.equal(f.monthly, 12000); assert.deepEqual(f.ng, ['self']);
  assert.equal(kunren({ self: 0, assets: 3000000 }).kind, 'full');
  for (const [p, ng] of [[{ assets: 3000001 }, 'assets'], [{ koyo: true }, 'koyo'], [{ estate: true }, 'estate'], [{ dup: true }, 'dup'], [{ before: true }, 'before']]) { const x = kunren({ self: 0, fare: 5000, ...p }); assert.equal(x.kind, 'none'); assert.equal(x.total, 0); assert.deepEqual(x.ng, [ng]); }
  for (const bad of [{ self: NaN }, { self: -1 }, { family: -1 }, { months: 0 }, { months: 2.5 }]) assert.throws(() => kunren({ self: 0, ...bad }));
});
