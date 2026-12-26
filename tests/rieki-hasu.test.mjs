import test from 'node:test';
import assert from 'node:assert/strict';
import { priceFor, costFor } from '../assets/js/lib/rieki.js';

test('利益率：割り切れる金額は、大きな額でも1円ずれない', () => {
  for (let m = 0; m < 100; m++) for (const n of [1, 7, 700, 3300000, 70000000]) {
    const price = n * 100, cost = n * (100 - m);
    assert.equal(Math.ceil(priceFor(cost, m)), price, `原価${cost}・${m}%`);
    assert.equal(Math.floor(costFor(price, m)), cost, `売値${price}・${m}%`);
  }
  assert.equal(Math.floor(costFor(1000, 99.9)), 1);
});
