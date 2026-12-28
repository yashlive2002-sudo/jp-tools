import test from 'node:test';
import assert from 'node:assert/strict';
import { polygon, area, fromAngle, parseAngles, missing } from '../assets/js/lib/takakukei.js';

test('内角の和・1つの角・対角線', () => {
  assert.deepEqual([3, 4, 5, 6, 10].map((n) => polygon(n).sum), [180, 360, 540, 720, 1440]);
  assert.deepEqual([polygon(5).inner, polygon(5).outer, polygon(5).diagonals], [108, 72, 5]);
  assert.deepEqual(polygon(7).innerFrac, [900, 7]);
  assert.equal(polygon(3).diagonals, 0);
  for (const n of [2, 3.5, 0, 1000001, NaN]) assert.throws(() => polygon(n));
});

test('正多角形の面積', () => {
  assert.ok(Math.abs(area(4, 3) - 9) < 1e-9);
  assert.ok(Math.abs(area(6, 1) - (3 * Math.sqrt(3)) / 2) < 1e-9);
  assert.throws(() => area(5, 0));
});

test('角度から何角形か', () => {
  assert.equal(fromAngle('inner', 140).n, 9);
  assert.equal(fromAngle('outer', 24).n, 15);
  assert.equal(fromAngle('sum', 1440).n, 10);
  assert.equal(fromAngle('inner', 60).n, 3);
  assert.equal(fromAngle('outer', 120).n, 3);
  assert.equal(fromAngle('inner', 128.57, 2).n, 7);
  assert.equal(fromAngle('inner', 179.9, 1).n, 3600);
  for (const [k, v] of [['inner', 100], ['inner', 180], ['inner', 59], ['outer', 0], ['outer', 7], ['outer', 121], ['sum', 500], ['sum', 0], ['inner', NaN]]) assert.throws(() => fromAngle(k, v));
});

test('残りの角', () => {
  assert.deepEqual(missing(parseAngles('100, 120, 95, 110')), { n: 5, sum: 540, known: 425, x: 115 });
  assert.equal(missing(parseAngles('８０度、９５°　７０')).x, 115);
  assert.equal(missing(parseAngles('30 30 30')).x, 270); // へこんだ四角形
  assert.equal(missing(parseAngles('60.1 60.2')).x, 59.7);
  for (const s of ['90', '300 300', '90 180', '90 90 あ', '']) assert.throws(() => missing(parseAngles(s)));
});

test('多角形：丸めた角度に当てはまる正多角形が複数あるときは、1つに決めない', () => {
  for (const [v, d] of [[178.3, 1], [179.97, 2]]) {
    const outer = 180 - v, fit = []; for (let n = 3; n < 20000; n++) if (Math.abs(360 / n - outer) <= 0.5 * 10 ** -d) fit.push(n);
    assert.ok(fit.length > 1);
  }
  assert.throws(() => fromAngle('inner', 178.3, 1), /1つに決まりません/);
  assert.equal(fromAngle('inner', 179.97, 2).n, 12000); // ちょうど割り切れる値
  assert.equal(fromAngle('inner', 128.57, 2).n, 7);
});
