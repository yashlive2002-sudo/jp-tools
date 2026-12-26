import test from 'node:test';
import assert from 'node:assert/strict';
import { discountWithTax } from '../assets/js/lib/percent.js';

test('税抜を割引しても税込を割引しても、端数がなければ同じ', () => {
  const r = discountWithTax(1000, 20, 10);
  assert.deepEqual([r.excl, r.incl, r.cutExcl, r.beforeTax, r.afterTax, r.gap], [1000, 1100, 800, 880, 880, 0]);
});

test('端数の処理で順番による差が出る（ページの例）', () => {
  const r = discountWithTax(101, 30, 8);
  assert.deepEqual([r.cutExcl, r.incl, r.beforeTax, r.afterTax, r.gap], [70, 109, 75, 76, -1]);
});

test('税込の値札は、税抜を逆算してから比べる', () => {
  const r = discountWithTax(1100, 10, 10, 'incl');
  assert.deepEqual([r.excl, r.beforeTax, r.afterTax], [1000, 990, 990]);
});

test('順番による差は2円まで（ページの説明）', () => {
  for (const mode of ['floor', 'round', 'ceil']) for (const rate of [10, 8, 1]) for (const basis of ['excl', 'incl']) {
    for (let price = 1; price <= 1500; price++) for (let pct = 0; pct <= 100; pct += 5) {
      const { gap } = discountWithTax(price, pct, rate, basis, mode);
      assert.ok(Math.abs(gap) <= 2, `${price} ${pct} ${rate} ${basis} ${mode}`);
    }
  }
});

test('入力の誤りはエラー', () => {
  assert.throws(() => discountWithTax(-1, 10, 10));
  assert.throws(() => discountWithTax(100, 101, 10));
  assert.throws(() => discountWithTax(100, 10, 10, 'x'));
});

test('値引きがないときは、税込の値札がそのまま出る（端数の往復でずれない）', () => {
  for (const rate of [10, 8, 1]) for (const mode of ['floor', 'round', 'ceil']) for (let p = 0; p <= 2000; p++) {
    const w = discountWithTax(p, 0, rate, 'incl', mode);
    assert.equal(w.beforeTax, p);
    assert.equal(w.afterTax, p);
  }
});
