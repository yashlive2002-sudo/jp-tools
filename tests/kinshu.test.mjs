import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breakdown, kinshu, denomName } from '../assets/js/lib/kinshu.js';

test('1人分ずつ分けてから足す', () => {
  const r = kinshu([{ amount: 5000, count: 2 }]);
  assert.deepEqual(r.sheets, [[5000, 2]]);
  assert.equal(r.total, 10000);
});

test('硬貨まで分ける・2000円札と最大の金種', () => {
  assert.deepEqual(breakdown(3888), [[1000, 3], [500, 1], [100, 3], [50, 1], [10, 3], [5, 1], [1, 3]]);
  assert.deepEqual(breakdown(14000, { use2000: true }), [[10000, 1], [2000, 2]]);
  assert.deepEqual(breakdown(20000, { max: 1000 }), [[1000, 20]]);
  assert.deepEqual(breakdown(10000, { max: 5000, use2000: true }), [[5000, 2]]);
});

test('どの金額でも内訳の合計が合う', () => {
  for (let a = 1; a <= 30000; a += 7) {
    for (const opts of [{}, { use2000: true }, { max: 1000 }]) {
      assert.equal(breakdown(a, opts).reduce((s, [d, n]) => s + d * n, 0), a);
    }
  }
});

test('おかしな入力は止める', () => {
  assert.throws(() => kinshu([]));
  for (const amount of [0, -1, 1.5, NaN, 100_000_001]) assert.throws(() => breakdown(amount));
  for (const count of [0, 1.5, NaN, 10_001]) assert.throws(() => kinshu([{ amount: 100, count }]));
  assert.equal(denomName(10000), '10,000円札');
  assert.equal(denomName(500), '500円玉');
});
