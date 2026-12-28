import test from 'node:test';
import assert from 'node:assert/strict';
import { invoice, withholding, feeForNet } from '../assets/js/lib/gensen.js';
import { schedule, usedLife, straightRate, DECLINING } from '../assets/js/lib/genka.js';
import { joto, elapsedYears } from '../assets/js/lib/joto.js';
import { pension } from '../assets/js/lib/nenkingaku.js';

test('源泉徴収：国税庁の例（150万円、税理士11万円、司法書士5万円）', () => {
  assert.equal(withholding(1500000), 204200); assert.equal(withholding(1000000), 102100); assert.equal(withholding(50000, 'shoshi'), 4084);
  assert.equal(invoice({ fee: 100000, separate: true }).withheld, 10210);
  assert.equal(invoice({ fee: 100000, separate: false }).withheld, 11231);
  assert.equal(invoice({ fee: 100000 }).net, 99790);
});
test('源泉徴収：受け取りたい額からの逆算は、その額以上になる最小の報酬', () => {
  for (const net of [1, 9999, 10000, 100000, 300000, 987654, 1000000, 5000000]) for (const taxRate of [0, 10]) for (const separate of [true, false]) for (const kind of ['normal', 'shoshi']) {
    const o = { taxRate, separate, kind }, r = feeForNet({ net, ...o });
    assert.ok(r.net >= net); if (r.fee > 1) assert.ok(invoice({ fee: r.fee - 1, ...o }).net < net);
  }
});

test('減価償却：国税庁 No.2106 の例（100万円・10年）', () => {
  const p = { cost: 1000000, life: 10, year: 2026, month: 1 };
  assert.deepEqual(schedule(p).map((r) => r.dep), [...Array(9).fill(100000), 99999]);
  assert.deepEqual(schedule({ ...p, method: 'declining' }).map((r) => r.dep), [200000, 160000, 128000, 102400, 81920, 65536, 65536, 65536, 65536, 65535]);
});
test('減価償却：表の値と、すべての耐用年数で最後に1円残ること', () => {
  assert.deepEqual([3, 6, 7, 9, 11, 13, 22, 26, 27, 37, 47, 50].map(straightRate), [334, 167, 143, 112, 91, 77, 46, 39, 38, 28, 22, 20]);
  assert.equal(DECLINING.length, 49);
  for (const [n, rate] of DECLINING) {
    assert.equal(rate, Math.round(2000 / n) / 1000);
    for (const method of ['straight', 'declining']) {
      const full = schedule({ cost: 10000000, life: n, year: 2026, month: 1, method });
      // 償却率の端数のため、耐用年数より早く終わる年数がある（定額法の37年は0.028×36年で終わる、定率法の2年は1年で終わる）
      assert.equal(full.length, method === 'straight' ? Math.ceil(1000 / straightRate(n)) : n === 2 ? 1 : n, `${method} ${n}年`); assert.equal(full.at(-1).book, 1);
      const mid = schedule({ cost: 1234567, life: n, year: 2026, month: 7, method, business: 70 });
      assert.equal(mid.at(-1).book, 1); assert.equal(mid.reduce((a, r) => a + r.dep, 0), 1234566); assert.equal(mid[0].months, 6);
    }
  }
});
test('減価償却：中古の耐用年数（No.5404 の例）', () => {
  assert.equal(usedLife(30, 120), 22); assert.equal(usedLife(6, 72), 2); assert.equal(usedLife(6, 48), 2); assert.equal(usedLife(6, 24), 4); assert.equal(usedLife(22, 300), 4);
});

test('不動産の売却：国税庁 No.3208・3211 の例', () => {
  const long = joto({ price: 145000000, land: 100000000, cost: 5000000, bought: { year: 1996, month: 4 }, sold: { year: 2026, month: 4 } });
  assert.equal(long.taxable, 40000000); assert.equal(long.national, 6126000); assert.equal(long.jumin, 2000000);
  const short = joto({ price: 20000000, land: 12000000, bought: { year: 2022, month: 4 }, sold: { year: 2026, month: 4 } });
  assert.equal(short.taxable, 8000000); assert.equal(short.national, 2450400); assert.equal(short.jumin, 720000);
});
test('不動産の売却：所有期間は売った年の1月1日で判定', () => {
  const f = (y) => joto({ price: 1e7, land: 5e6, bought: { year: y, month: 12 }, sold: { year: 2026, month: 12 } });
  assert.equal(f(2021).long, false); assert.equal(f(2020).long, true); assert.equal(f(2016).over10, false); assert.equal(f(2015).over10, true);
  assert.equal(elapsedYears({ year: 2020, month: 1 }, { year: 2026, month: 7 }), 7); assert.equal(elapsedYears({ year: 2020, month: 1 }, { year: 2026, month: 6 }), 6);
});
test('不動産の売却：建物の償却・5%・3,000万円控除・軽減税率・損失', () => {
  const p = { price: 50000000, land: 20000000, building: 20000000, bought: { year: 2006, month: 1 }, sold: { year: 2026, month: 1 } };
  const r = joto(p); assert.equal(r.years, 20); assert.equal(r.dep, 11160000); assert.equal(r.gain, 21160000);
  assert.equal(joto({ ...p, bought: { year: 1960, month: 1 } }).dep, 19000000);
  assert.equal(joto({ ...p, home: true }).tax, 0);
  const u = joto({ price: 30000000, unknown: true, bought: { year: 1980, month: 1 }, sold: { year: 2026, month: 1 } }); assert.equal(u.acquisition, 1500000);
  const big = joto({ price: 100000000 / 0.95, unknown: true, home: true, bought: { year: 1980, month: 1 }, sold: { year: 2026, month: 1 } });
  assert.ok(big.low && big.taxable <= 70000000 && big.taxable >= 69998000);
  // 6,000万円まで 10%・4%、超えた分は 15%・5%
  assert.ok(Math.abs(big.national - (6000000 + 1500000) * 1.021) < 1000 && Math.abs(big.jumin - 2900000) <= 100);
  const loss = joto({ ...p, price: 20000000 }); assert.ok(loss.gain < 0); assert.equal(loss.tax, 0);
});

test('年金：満額・報酬比例・免除・上限・10年', () => {
  assert.equal(pension({ paidYears: 40 }).annual, 847300);
  const r = pension({ paidYears: 40, koseiYears: 40, pay: 300000, bonus: 1200000 });
  assert.equal(r.average, 400000); assert.equal(r.kosei, Math.round(400000 * 5.481 * 480 / 1000)); assert.equal(r.kosei, 1052352); assert.equal(r.monthly, Math.round((847300 + 1052352) / 12));
  assert.equal(pension({ paidYears: 20, exemptYears: 20 }).kiso, Math.round(847300 * 0.75));
  assert.equal(pension({ paidYears: 40, koseiYears: 1, pay: 2000000 }).average, 650000);
  assert.equal(pension({ paidYears: 40, oldYears: 10, oldPay: 300000 }).kosei, 256500);
  assert.equal(pension({ paidYears: 9.9 }).eligible, false); assert.equal(pension({ paidYears: 5, exemptYears: 5 }).eligible, true);
  assert.throws(() => pension({ paidYears: 30, exemptYears: 20 }), /40年/);
});
test("減価償却：1円の資産は計算できないので、わかる言葉で断る", async () => {
  const { schedule } = await import("../assets/js/lib/genka.js");
  assert.throws(() => schedule({ cost: 1, life: 4, year: 2026, month: 12 }), /2円以上/);
  assert.equal(schedule({ cost: 2, life: 4, year: 2026, month: 12 })[0].expense, 1);
});
