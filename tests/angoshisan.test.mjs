import { test } from 'node:test';
import assert from 'node:assert/strict';
import { angoshisan, shotokuOf } from '../assets/js/lib/angoshisan.js';

test('国税庁FAQの例：4BTCを400万円で買い、0.2BTCを21万円で売ると1万円', () => {
  assert.deepEqual(shotokuOf({ sold: 210000, soldQty: 0.2, cost: 4000000, qty: 4 }), { basis: 200000, gain: 10000 });
  assert.equal(shotokuOf({ sold: 403000, soldQty: 0.3, cost: 4000000, qty: 4 }).gain, 103000);
  assert.equal(shotokuOf({ sold: 40 * 30000, soldQty: 1, cost: 4000000, qty: 4 }).gain, 200000);
});

test('国税庁FAQ 2-4の総平均法：6.5BTCを4,037,800円で取得し5BTC売ると譲渡原価3,106,000円', () => {
  assert.equal(shotokuOf({ sold: 5295000, soldQty: 5, cost: 4037800, qty: 6.5 }).basis, 3106000);
});

test('買った値段がわからないときは売った金額の5%', () => {
  assert.deepEqual(shotokuOf({ sold: 5000000, unknown: true }), { basis: 250000, gain: 4750000 });
});

test('20万円の境目と、損失はほかの所得と通算しない', () => {
  const at = (sold) => angoshisan({ sold, soldQty: 1, cost: 100000, qty: 1, pay: 5000000 });
  assert.equal(at(300000).small, true); assert.equal(at(300001).small, false);
  const l = at(50000); assert.deepEqual([l.gain, l.loss, l.taxable, l.total, l.small], [-50000, 50000, 0, 0, false]);
  assert.equal(angoshisan({ sold: 400000, soldQty: 1, cost: 100000, qty: 1, other: -100000 }).taxable, 200000);
  assert.equal(angoshisan({ sold: 300000, soldQty: 1, cost: 100000, qty: 1 }).small, false); // 給与がなければ20万円の決まりはない
});

test('年収500万円で100万円の利益は、所得税と住民税が増える', () => {
  const r = angoshisan({ sold: 2000000, soldQty: 1, cost: 1000000, qty: 1, pay: 5000000 });
  assert.equal(r.total, r.shotokuzei + r.jumin); assert.ok(r.shotokuzei >= 50000 && r.shotokuzei <= 110000); assert.ok(Math.abs(r.jumin - 100000) <= 100);
});

test('おかしな入力', () => {
  const b = { sold: 1000, soldQty: 1, cost: 1000, qty: 1 };
  for (const o of [{ sold: -1 }, { sold: NaN }, { soldQty: 2 }, { soldQty: 0 }, { qty: 0 }, { cost: -1 }, { fee: -1 }, { other: NaN }, { pay: -1 }]) assert.throws(() => angoshisan({ ...b, ...o }));
});
