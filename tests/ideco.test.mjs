import test from 'node:test';
import assert from 'node:assert/strict';
import { ideco, limit, taxCut } from '../assets/js/lib/ideco.js';

test('掛金の上限（2026年12月分から）', () => {
  assert.deepEqual([limit('kaisha'), limit('jiei'), limit('haigu')], [62000, 75000, 23000]);
  assert.deepEqual([limit('kaisha', 27500), limit('kaisha', 57000), limit('kaisha', 57001), limit('kaisha', 62000), limit('jiei', 400), limit('jiei', 68000)], [34000, 5000, 0, 0, 74000, 7000]);
});
test('年収500万円・月2万円は、年収ツールの本文と同じ36,200円', () => {
  assert.deepEqual(taxCut({ kind: 'kaisha', income: 5e6, paid: 240000 }), { tax: 12200, jumin: 24000, total: 36200 });
});
test('公式サイトの例：所得税10%・住民税10%、月1万円なら年2.4万円（復興特別所得税を足すと少し多い）', () => {
  const r = taxCut({ kind: 'kaisha', income: 6e6, paid: 120000 }); assert.ok(Math.abs(r.total - (12000 * 1.021 + 12000)) <= 200, r.total);
});
test('配偶者：収入がなければ0円、税金がかかる人だけ減る', () => {
  assert.equal(taxCut({ kind: 'haigu', income: 0, paid: 276000 }).total, 0);
  assert.equal(taxCut({ kind: 'haigu', income: 1290000, paid: 60000 }).tax, 0);
});
test('減る税金はマイナスにならず、掛金が増えるほど減らない', () => {
  let n = 0;
  for (const [kind, max] of [['kaisha', 62], ['jiei', 75], ['haigu', 23]]) for (let i = 0; i <= 200; i += 5) { let prev = 0; for (let m = 5; m <= max; m += 3) { const income = i * 1e5; if (kind === 'kaisha' && income < 1e6) continue; const c = taxCut({ kind, income, paid: m * 12000 }).total; assert.ok(c >= prev && c <= m * 12000 * 0.56, `${kind} ${i} ${m} ${c}`); prev = c; n += 1; } }
  assert.ok(n > 1500, n);
});
test('将来の額：1か月ずつ足した計算と一致', () => {
  for (const rate of [0, 1, 3, 5]) for (const years of [1, 10, 35]) { const r = ideco({ kind: 'kaisha', income: 5e6, monthly: 20000, years, rate }); let v = 0; for (let i = 0; i < years * 12; i += 1) v = v * (1 + rate / 1200) + 20000 - 120 - (i === 0 ? 2829 : 0); assert.ok(Math.abs(v - r.value) <= 1, `${v} ${r.value}`); }
  const r = ideco({ kind: 'kaisha', income: 5e6, monthly: 20000, years: 20 }); assert.equal(r.paid - r.fee, r.value); assert.equal(r.fee, 2829 + 28800);
});
test('入力の誤り', () => {
  const o = { kind: 'kaisha', income: 5e6, monthly: 20000, years: 20 };
  for (const x of [{ monthly: 4000 }, { monthly: 5500 }, { monthly: 63000 }, { kind: 'x' }, { years: 0 }, { income: NaN }, { others: 60000 }, { kind: 'haigu', monthly: 24000 }]) assert.throws(() => ideco({ ...o, ...x }));
});
