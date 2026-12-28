import test from 'node:test';
import assert from 'node:assert/strict';
import { parseValue, density, pressure, work } from '../assets/js/lib/mitsudo.js';

const near = (a, b) => assert.ok(Math.abs(a - b) <= Math.abs(b) * 1e-9, `${a} != ${b}`);

test('mitsudo：密度はどの2つからでも残りが出る', () => {
  near(density({ m: 54, v: 20 }).d, 2.7);
  near(density({ d: 2.7, v: 20 }).m, 54);
  near(density({ m: 54, d: 2.7 }).v, 20);
  assert.throws(() => density({ m: 54 }), /2つを入れて/);
  assert.throws(() => density({ m: 1, v: 1, d: 1 }), /2つだけ/);
});

test('mitsudo：圧力（600g・4cm×5cm は 3000Pa）', () => {
  const F = parseValue('600g', 'force', 'N'), a = parseValue('4×5', 'area', 'cm2');
  near(F, 6); near(a, 0.002);
  near(pressure({ F, a }).p, 3000);
  near(pressure({ p: 3000, a }).F, 6);
  near(pressure({ F, p: 1500 }).a, 0.004);
});

test('mitsudo：単位と書き方', () => {
  near(parseValue('1.5kg', 'mass', 'g'), 1500);
  near(parseValue('１，５００', 'mass', 'g'), 1500);
  near(parseValue('20cm³', 'volume', 'm3'), 20);
  near(parseValue('2mL', 'volume', 'cm3'), 2);
  near(parseValue('1.5L', 'volume', 'cm3'), 1500);
  near(parseValue('2700kg/m3', 'density', 'g/cm3'), 2.7);
  near(parseValue('2×3×4', 'volume', 'cm3'), 24);
  near(parseValue('1x2x3', 'volume', 'm3'), 6e6);
  near(parseValue('4cm×50mm', 'area', 'm2'), 0.002);
  near(parseValue('4×5cm', 'area', 'm2'), 0.002);
  near(parseValue('2×3', 'area', 'm2'), 6);
  near(parseValue('10m^2', 'area', 'cm2'), 10);
  near(parseValue('3kg', 'force', 'N', 9.8), 29.4);
  near(parseValue('3', 'force', 'kg'), 30);
  near(parseValue('1013.25hPa', 'pressure', 'Pa'), 101325);
  near(parseValue('1分', 'time', 's'), 60);
  near(parseValue('50cm', 'distance', 'm'), 0.5);
  assert.equal(parseValue(' ', 'mass', 'g'), null);
});

test('mitsudo：読めない入力は理由を出す', () => {
  for (const [t, k] of [['abc', 'mass'], ['-5', 'mass'], ['5m', 'mass'], ['1.2.3', 'density'], ['1,00', 'mass'], ['5constructor', 'mass']]) assert.throws(() => parseValue(t, k, 'g'), /読めません/, t);
  assert.throws(() => parseValue('0', 'mass', 'g'), /0より大きい/);
  assert.throws(() => parseValue('9'.repeat(20), 'mass', 'g'), /大きすぎる/);
  assert.throws(() => parseValue('4×5×6', 'area', 'cm2'), /2つの長さ/);
  assert.throws(() => parseValue('4×5', 'volume', 'cm3'), /3つの長さ/);
  assert.throws(() => parseValue('1m×5cm×2', 'volume', 'cm3'), /単位が混ざって/);
});

test('mitsudo：仕事と仕事率', () => {
  assert.deepEqual(work(30, 2, 5), { J: 60, W: 12 });
  assert.deepEqual(work(30, 2), { J: 60, W: null });
});
