import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readNenkinhyo, START } from '../assets/js/lib/nenkinhyo.js';
import { nenkinTax } from '../assets/js/lib/shotokuzei.js';

test('年金の源泉徴収票：引き算と、年金の税金の計算との一致', () => {
  const a = readNenkinhyo({ shiharai: 2200000, gensen: 0, shakai: 180000 });
  assert.deepEqual([a.nokori, a.tedori, a.shotoku, a.kazei, a.tax, a.below, a.free], [2020000, null, 1100000, 0, 0, false, true]);
  assert.equal(readNenkinhyo({ shiharai: 2600000, gensen: 13273, shakai: 200000, jumin: 60000 }).tedori, 2326727);
  for (const senior of [true, false]) for (const spouse of [false, true, 'old']) for (const shiharai of [1200000, 2050000, 3000000, 4500000]) {
    const r = readNenkinhyo({ shiharai, gensen: 0, shakai: 100000, senior, spouse }), t = nenkinTax({ income: shiharai, senior, shakai: 100000, spouse });
    assert.equal(r.shotoku, t.nenkin); assert.ok(Math.abs(r.tax - t.tax) < 100);
  }
});
test('年金の源泉徴収票：境目と、おかしな入力', () => {
  assert.equal(readNenkinhyo({ shiharai: START[2026][0] - 1, gensen: 0 }).below, true);
  assert.equal(readNenkinhyo({ shiharai: START[2026][0], gensen: 0 }).below, false);
  assert.equal(readNenkinhyo({ shiharai: START[2026][1], gensen: 0, senior: false }).below, false);
  assert.equal(readNenkinhyo({ shiharai: 4000000, gensen: 0 }).free, true);
  assert.equal(readNenkinhyo({ shiharai: 4000001, gensen: 0 }).free, false);
  assert.throws(() => readNenkinhyo({ shiharai: 0, gensen: 0 }), /支払金額/);
  assert.throws(() => readNenkinhyo({ shiharai: 1000000, gensen: 900000, shakai: 200000 }), /大きく/);
});
