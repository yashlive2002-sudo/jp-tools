import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kakemochi } from '../assets/js/lib/kakemochi.js';
import { nenkinTax } from '../assets/js/lib/shotokuzei.js';
const f = (pay, np, o = {}) => kakemochi({ slips: [{ pay, gensen: o.g ?? 0, shakai: o.s ?? 0 }], kojo: 1040000 + (o.s ?? 0), other: o.other ?? 0, adjusted: o.adjusted ?? true, pension: { pay: np, gensen: o.ng ?? 0, shakai: o.ns ?? 0, senior: o.senior ?? true } });

test('年金と給料：手計算の例', () => {
  const r = f(2400000, 2000000, { g: 11700, s: 330000, ns: 70000 });
  assert.deepEqual([r.kyuyo, r.chosei, r.zatsu, r.shotoku, r.kazei, r.tax, r.due, r.state], [1600000, 100000, 900000, 2400000, 960000, 49008, 37300, 'must']);
});
test('年金と給料：申告が必要になる線', () => {
  assert.equal(f(3000000, 1300000).line, false); assert.equal(f(3000000, 1300001).line, true); // 65歳以上は130万円
  assert.equal(f(3000000, 800000, { senior: false }).line, false); assert.equal(f(3000000, 800001, { senior: false }).line, true);
  assert.equal(f(3000000, 1200000, { other: 100000 }).line, false); assert.equal(f(3000000, 1200000, { other: 100001 }).line, true);
  assert.equal(f(940000, 4000000).why, 'nenkin'); assert.equal(f(940001, 4000000).line, true); assert.equal(f(940000, 4000001).line, true);
});
test('年金と給料：年金の税金の計算と同じ税額', () => {
  for (const pay of [600000, 1500000, 2400000, 5000000]) for (const np of [900000, 1800000, 3500000]) for (const senior of [true, false]) {
    const a = f(pay, np, { s: 100000, ns: 50000, senior }), b = nenkinTax({ income: np, salary: pay, senior, shakai: 150000 });
    assert.equal(Math.floor(a.tax / 100) * 100, b.tax, `${pay} ${np} ${senior}`);
  }
  assert.throws(() => f(1000000, 0), /年金の「支払金額」/);
});
