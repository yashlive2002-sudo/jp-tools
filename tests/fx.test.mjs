import test from 'node:test';
import assert from 'node:assert/strict';
import { fx, fxTax } from '../assets/js/lib/fx.js';

test('利益100万円は所得税15.315%と住民税5%', () => {
  const r = fx({ profit: 1_000_000 });
  assert.deepEqual([r.shotoku, r.jumin, r.total, r.keep], [153150, 50000, 203150, 796850]);
});
test('課税所得は1,000円未満を切り捨てる', () => {
  assert.equal(fxTax(1999).taxable, 1000);
  assert.equal(fxTax(999).total, 0);
});
test('必要経費と繰り越した損失を引く', () => {
  const r = fx({ profit: 800_000, expense: 50_000, carry: 1_000_000 });
  assert.deepEqual([r.used, r.rest, r.total, r.leftCarry], [750_000, 0, 0, 250_000]);
});
test('ページの例：100万円の損のあと、60万円、70万円の利益', () => {
  const a = fx({ profit: 600_000, carry: 1_000_000 });
  assert.deepEqual([a.total, a.leftCarry], [0, 400_000]);
  const b = fx({ profit: 700_000, carry: a.leftCarry });
  assert.deepEqual([b.rest, b.total], [300_000, 60_945]);
});
test('損の年は税金0円で、繰り越した損失は減らない', () => {
  const r = fx({ profit: -300_000, carry: 100_000 });
  assert.deepEqual([r.loss, r.total, r.leftCarry], [300_000, 0, 100_000]);
});
test('20万円以下の扱い', () => {
  assert.equal(fx({ profit: 200_000, pay: 5_000_000 }).small, true);
  assert.equal(fx({ profit: 200_001, pay: 5_000_000 }).small, false);
  assert.equal(fx({ profit: 200_000, pay: 0 }).small, false);
  assert.equal(fx({ profit: 200_000, pay: 25_000_000 }).small, false);
  assert.equal(fx({ profit: 100_000, carry: 50_000, pay: 5_000_000 }).small, false);
});
test('経費が利益より多いと損になる', () => {
  assert.equal(fx({ profit: 0, expense: 1000 }).loss, 1000);
});
test('おかしな入力はエラー', () => {
  assert.throws(() => fx({ profit: NaN }));
  assert.throws(() => fx({ profit: 1, carry: -1 }));
  assert.throws(() => fx({ profit: 1e13 }));
});
