import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNum, spring, naturalLength, buoyancyByScale, buoyancyByVolume } from '../assets/js/lib/bane.js';

test('bane：伸びは力に比例', () => {
  assert.equal(spring({ f0: 0.5, x0: 2, f: 1.5 }).x, 6);
  assert.equal(spring({ f0: 50, x0: 2, x: 7 }).f, 175);
  assert.equal(spring({ f0: 3, x0: 1, f: 0 }).x, 0);
  assert.throws(() => spring({ f0: 1, x0: null, f: 1 }), /基準/);
  assert.throws(() => spring({ f0: 0, x0: 1, f: 1 }), /0より大きい/);
  assert.throws(() => spring({ f0: 1, x0: 1 }), /片方だけ/);
  assert.throws(() => spring({ f0: 1, x0: 1, f: 1, x: 1 }), /片方だけ/);
});

test('bane：自然の長さ', () => {
  const r = naturalLength({ f1: 20, l1: 12, f2: 50, l2: 15 });
  assert.equal(r.per, 0.1);
  assert.equal(r.natural, 10);
  assert.equal(naturalLength({ f1: 20, l1: 12, f2: 50, l2: 15, f: 80 }).length, 18);
  assert.equal(naturalLength({ f1: 50, l1: 15, f2: 20, l2: 12, length: 16 }).f, 60);
  assert.throws(() => naturalLength({ f1: 1, l1: 1, f2: 1, l2: 2 }), /ちがう値/);
  assert.throws(() => naturalLength({ f1: 1, l1: 5, f2: 2, l2: 4 }), /長くなるように/);
  assert.throws(() => naturalLength({ f1: 10, l1: 1, f2: 20, l2: 5 }), /マイナス/);
  assert.throws(() => naturalLength({ f1: 20, l1: 12, f2: 50, l2: 15, length: 9 }), /自然の長さ/);
  assert.throws(() => naturalLength({ f1: 20, l1: 12, f2: 50, l2: 15, f: 1, length: 11 }), /片方だけ/);
});

test('bane：浮力', () => {
  assert.equal(buoyancyByScale({ air: 1.5, water: 1.1 }).force, 0.4);
  assert.equal(buoyancyByVolume({ v: 100 }).force, 1);
  assert.deepEqual(buoyancyByVolume({ v: 40, density: 1, air: 1.5 }), { force: 0.4, floats: false, water: 1.1 });
  assert.equal(buoyancyByVolume({ v: 200, air: 1.5 }).floats, true);
  assert.equal(buoyancyByVolume({ v: 150, air: 1.5 }).water, 0);
  assert.throws(() => buoyancyByScale({ air: 1, water: 2 }), /以下/);
  assert.throws(() => buoyancyByVolume({ v: 1, density: 0 }), /密度/);
  assert.equal(parseNum('１．５Ｎ', 'x', ['n']), 1.5);
  assert.equal(parseNum('40cm³', 'x', ['cm3']), 40);
  assert.equal(parseNum('１２㎝', 'x', ['cm']), 12);
  assert.equal(parseNum('300', 'x', ['n']), 300);
  assert.throws(() => parseNum('300g', '力', ['n']), /単位が違います（「g」/);
  assert.throws(() => parseNum('1.5N', '力', ['g']), /gの数にして/);
  assert.throws(() => parseNum('12N', '伸び', ['cm']), /cmの数にして/);
  assert.throws(() => parseNum('20mm', '伸び', ['cm']), /読めません/);
  assert.equal(parseNum('', 'x'), null);
  assert.throws(() => parseNum('-1', 'x'), /読めません/);
});
