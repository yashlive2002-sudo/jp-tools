import test from 'node:test';
import assert from 'node:assert/strict';
import { tochu, fromMonthly, lastYear } from '../assets/js/lib/tochu.js';
import { nencho } from '../assets/js/lib/nencho.js';

test('途中退職の還付：手計算と、年末調整の計算との一致', () => {
  // 給料150万円、社会保険料22万円。所得は150万−74万＝76万円で、基礎控除104万円より少ないので税額0円＝全額戻る
  const a = tochu({ income: 1500000, withheld: 28560, shakai: 220000 }); assert.equal(a.tax, 0); assert.equal(a.refund, 28560);
  // 給料270万円、社会保険料40万円、国民年金など10万円。給与所得 270万×70%−8万＝181万円。181万−104万−50万＝27万円、5%＝13,500円、×1.021＝13,783→13,700円
  const b = tochu({ income: 2700000, withheld: 60000, shakai: 400000, jibun: 100000 }); assert.equal(b.kazei, 270000); assert.equal(b.tax, 13700); assert.equal(b.refund, 46300);
  assert.equal(b.byJibun, tochu({ income: 2700000, withheld: 60000, shakai: 400000 }).tax - 13700);
  assert.equal(b.tax, nencho({ income: 2700000, withheld: 60000, shakai: 500000 }).tax);
  const c = tochu({ income: 5000000, withheld: 0, shakai: 0 }); assert.equal(c.refund, 0); assert.ok(c.short > 0);
  for (const bad of [{ income: NaN }, { withheld: -1 }, { jibun: -1 }, { withheld: 3000000 }]) assert.throws(() => tochu({ income: 2700000, withheld: 60000, shakai: 0, ...bad }));
});
test('途中退職の還付：月給からの目安は、引かれた額を超えない。12か月働けば還付は小さい', () => {
  for (const pay of [200000, 250000, 300000, 400000, 500000]) for (let m = 1; m <= 12; m++) {
    const f = fromMonthly(pay, m), r = tochu(f); assert.ok(r.refund <= f.withheld && r.refund >= 0, `${pay} ${m}`); if (m <= 5) assert.equal(r.refund, f.withheld - r.tax);
  }
  assert.throws(() => fromMonthly(300000, 13)); assert.throws(() => fromMonthly(NaN, 3)); assert.equal(lastYear(2026), 2031); assert.equal(lastYear(2021), 2026);
});
test('途中退職の還付：説明文の例', () => { assert.equal(Math.round(tochu(fromMonthly(250000, 6)).refund / 1000), 29); });
