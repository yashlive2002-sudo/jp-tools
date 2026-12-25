import test from 'node:test';
import assert from 'node:assert/strict';
import { sozokuPlan, rateTax, basicDeduction } from '../assets/js/lib/sozoku.js';
import { rekinen, seisan, GENERAL, SPECIAL } from '../assets/js/lib/zoyo.js';
import { inshi, DOCS } from '../assets/js/lib/inshi.js';

test('相続税：国税庁 No.4155 の例（妻と子2人、課税遺産総額1億5,200万円 → 総額2,700万円）', () => {
  const r = sozokuPlan({ estate: 200000000, spouse: true, kind: 'child', count: 2 });
  assert.equal(r.basic, 48000000); assert.equal(r.taxable, 152000000); assert.equal(r.sum, 27000000);
  // 配偶者が法定相続分どおりなら、配偶者は0円、子は675万円ずつ
  assert.equal(r.spouseTax, 0); assert.equal(r.eachTax, 6750000); assert.equal(r.payable, 13500000);
});
test('相続税：速算表の境目で税額がつながる', () => {
  for (const t of [1e7, 3e7, 5e7, 1e8, 2e8, 3e8, 6e8]) assert.ok(rateTax(t + 1000) - rateTax(t) <= 550 && rateTax(t + 1000) > rateTax(t), String(t));
});
test('相続税：配偶者の軽減・2割加算・保険金・基礎控除以下', () => {
  assert.equal(basicDeduction(3), 48000000);
  assert.equal(sozokuPlan({ estate: 48000000, spouse: true, kind: 'child', count: 2 }).payable, 0);
  // 配偶者が全部受け取っても1億6千万円までは0円
  assert.equal(sozokuPlan({ estate: 160000000, spouse: true, kind: 'child', count: 1, spouseRate: 100 }).payable, 0);
  // 3億円を全部受け取ると、1億6千万円を超える分に税金がかかる
  const all = sozokuPlan({ estate: 300000000, spouse: true, kind: 'child', count: 1, spouseRate: 100 });
  assert.equal(all.sum, 69200000); assert.equal(all.spouseTax, Math.floor((69200000 * 140) / 300 / 100) * 100);
  // 兄弟姉妹は2割加算
  const sib = sozokuPlan({ estate: 100000000, spouse: false, kind: 'sibling', count: 2 });
  assert.equal(sib.sum, 7700000); assert.equal(sib.eachTax, 4620000);
  // 死亡保険金は500万円×法定相続人の数まで非課税
  const ins = sozokuPlan({ estate: 40000000, insurance: 20000000, spouse: true, kind: 'child', count: 2 });
  assert.equal(ins.exempt, 15000000); assert.equal(ins.total, 45000000);
  // 相続人が配偶者だけ
  assert.equal(sozokuPlan({ estate: 1e9, spouse: true, kind: 'child', count: 0 }).payable, 0);
  assert.throws(() => sozokuPlan({ estate: 1e8, spouse: false, kind: 'child', count: 0 }), /1人以上/);
});

test('贈与税：国税庁 No.4408 の例3つ', () => {
  assert.equal(rekinen({ general: 5000000 }).tax, 530000);
  assert.equal(rekinen({ special: 5000000 }).tax, 485000);
  assert.equal(rekinen({ general: 1000000, special: 4000000 }).tax, 494000);
});
test('贈与税：110万円の境目と速算表のつながり', () => {
  assert.equal(rekinen({ special: 1100000 }).tax, 0); assert.equal(rekinen({ special: 1101000 }).tax, 100); assert.equal(rekinen({ special: 1100999 }).tax, 0);
  for (const t of [GENERAL, SPECIAL]) for (let i = 0; i < t.length - 1; i++) { const [x, r, c] = t[i], [, r2, c2] = t[i + 1]; assert.equal((x * r) / 100 - c, (x * r2) / 100 - c2); }
});
test('贈与税：相続時精算課税（基礎控除110万円→特別控除2,500万円→20%）', () => {
  assert.deepEqual(seisan({ amount: 1100000 }), { after: 0, deduct: 0, remaining: 25000000, base: 0, tax: 0 });
  // No.4103 の例：1年目1,610万円、2年目1,890万円 → 2年目の残り1,000万円を超える780万円に20%
  const a = seisan({ amount: 16100000 }); assert.equal(a.tax, 0); assert.equal(a.remaining, 10000000);
  assert.equal(seisan({ amount: 18900000, used: a.deduct }).tax, 1560000);
});

test('印紙税：No.7140・7141・7108 の金額', () => {
  const t = (doc, amount, date = '2026-12-25') => inshi({ doc, amount, date }).tax;
  assert.deepEqual([9999, 10000, 100000, 100001, 500001, 1000001, 5000001, 10000001, 50000001, 100000001, 500000001, 1000000001, 5000000001].map((a) => t('loan', a)),
    [0, 200, 200, 400, 1000, 2000, 10000, 20000, 60000, 100000, 200000, 400000, 600000]);
  assert.deepEqual([100000, 500000, 1000000, 5000000, 1e7, 5e7, 1e8, 5e8, 1e9, 5e9, 5e9 + 1].map((a) => t('land', a)),
    [200, 200, 500, 1000, 5000, 10000, 30000, 60000, 160000, 320000, 480000]);
  assert.deepEqual([1e6, 2e6, 3e6, 5e6, 1e7].map((a) => t('ukeoi', a)), [200, 400, 1000, 2000, 10000]);
  assert.deepEqual([1e6, 2e6, 3e6, 5e6, 1e7].map((a) => t('build', a)), [200, 200, 500, 1000, 5000]);
  assert.deepEqual([49999, 50000, 1e6, 2e6, 3e6, 5e6, 1e7, 2e7, 3e7, 5e7, 1e8, 2e8, 3e8, 5e8, 1e9, 1e9 + 1].map((a) => t('receipt', a)),
    [0, 200, 200, 400, 600, 1000, 2000, 4000, 6000, 10000, 20000, 40000, 60000, 100000, 150000, 200000]);
  assert.equal(t('receipt2', 1e9), 200);
  // 軽減は2027年3月31日まで
  assert.equal(t('land', 3e7, '2027-03-31'), 10000); assert.equal(t('land', 3e7, '2027-04-01'), 20000);
  assert.equal(inshi({ doc: 'land', amount: null }).tax, 200);
  for (const d of Object.values(DOCS)) for (const tb of [d.table, d.reduced ?? []]) for (let i = 1; i < tb.length; i++) assert.ok(tb[i][0] > tb[i - 1][0] && tb[i][1] >= tb[i - 1][1]);
});
