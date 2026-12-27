import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kinrogakusei, PAY_LIMIT } from '../assets/js/lib/kinrogakusei.js';
const k = (pay, o = {}) => kinrogakusei({ pay, age: 20, ...o });

test('給与だけなら163万円まで使える（1円こえると使えない）', () => {
  assert.equal(PAY_LIMIT, 1630000);
  assert.equal(k(1630000).ok, true); assert.equal(k(1630000).shotoku, 890000); assert.equal(k(1630001).ok, false);
});
test('住民税は手計算と同じ', () => {
  // 163万円：課税20万円 → 所得割1万7,000円＋均等割5,000円。控除なしは課税46万円
  assert.deepEqual([k(1630000).with.jumin, k(1630000).without.jumin, k(1630000).saved], [22000, 48500, 26500]);
  assert.equal(k(1200000).with.jumin, 5000); assert.equal(k(1190000).without.jumin, 0); assert.equal(k(1190000).saved, 0);
  assert.equal(k(1630000).without.shotoku, 0);
});
test('ほかの所得・学校・年齢の条件', () => {
  assert.equal(k(1000000, { other: 100000 }).ok, true); assert.equal(k(1000000, { other: 100001 }).ok, false);
  assert.equal(k(0).ok, false); assert.equal(k(0, { job: 890000 }).ok, true); assert.equal(k(0, { job: 890001 }).ok, false);
  assert.equal(k(1000000, { school: false }).ok, false); assert.equal(k(1000000, { school: false }).saved, 0);
  assert.equal(k(1600000, { age: 17 }).without.jumin, 0); assert.ok(k(1600000, { age: 18 }).without.jumin > 0); assert.ok(k(2200000, { age: 17 }).without.jumin > 0);
});
test('親の控除', () => {
  assert.equal(k(1360000).parent.amount, 630000); assert.equal(k(1360001).parent.name, '特定親族特別控除'); assert.equal(k(1630000).parent.amount, 610000);
  assert.equal(k(1360000, { age: 17 }).parent.amount, 380000); assert.equal(k(1370000, { age: 17 }).parent.amount, 0);
  assert.equal(k(1000000, { job: 360000 }).parent.amount, 630000); assert.equal(k(1000000, { job: 360001 }).parent.name, '特定親族特別控除');
});
test('おかしな入力', () => {
  for (const v of [-1, NaN, 1e9]) assert.throws(() => k(v));
  assert.throws(() => k(0, { age: 14 })); assert.throws(() => k(0, { age: 20.5 }));
});
