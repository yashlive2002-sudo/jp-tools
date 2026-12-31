import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sakanobori, YEARS } from '../assets/js/lib/sakanobori.js';

test('過去の年の還付申告：手計算', () => {
  // 3,560,000−1,430,000＝2,130,000 → 115,500円。医療費控除15万円で1,980,000 → 100,500円＋2,110円
  const r = sakanobori({ year: 2025, ato: 3560000, kojo: 1430000, gensen: 117900, paid: 250000 });
  assert.deepEqual([r.med, r.before.kazei, r.after.kazei, r.after.tax, r.refund, r.slipDiff, r.until], [150000, 2130000, 1980000, 102610, 15290, 0, 2030]);
  assert.deepEqual([2022, 2023, 2024].map((year) => sakanobori({ year, ato: 3560000, kojo: 1430000, gensen: 117900, paid: 250000 }).until), [2027, 2028, 2029]);
});
test('過去の年の還付申告：2024年分は定額減税を2.1%の前に引く', () => {
  // 115,500−30,000＝85,500円 → 87,295円（票は87,200円）。控除後は 100,500−30,000＝70,500円 → 71,980円
  const o = { year: 2024, ato: 3560000, kojo: 1430000, gensen: 87200, teigaku: 30000, paid: 250000 }, r = sakanobori(o);
  assert.deepEqual([r.slipDiff, r.after.tax, r.refund], [0, 71980, 15220]);
  // 家族を1人足すと、38万円の控除と3万円の定額減税が増える
  const f = sakanobori({ ...o, paid: 0, general: 1 }); // 1,750,000 → 87,500−60,000＝27,500 → 28,077
  assert.deepEqual([f.family, f.after.tax, f.refund], [30000, 28077, 59123]);
  assert.equal(sakanobori({ ...o, year: 2023, gensen: 117900 }).family, 0);
});
test('過去の年の還付申告：戻るのは引かれた額まで、まちがい', () => {
  assert.equal(sakanobori({ year: 2023, ato: 2000000, kojo: 1000000, gensen: 51000, credit: 300000 }).refund, 51000);
  assert.equal(sakanobori({ year: 2023, ato: 2000000, kojo: 1000000, gensen: 0, loan: 60000, paid: 500000 }).refund, 0);
  assert.throws(() => sakanobori({ year: 2020, ato: 1, kojo: 1, gensen: 0 }), /何年分/); assert.throws(() => sakanobori({ year: 2023, ato: 0, kojo: 1, gensen: 0 }), /入れて/);
  assert.deepEqual(YEARS[2025], [58, 123]);
});
test('過去の年の還付申告：70歳以上の扶養', () => {
  const o = { year: 2023, ato: 3560000, kojo: 1430000, gensen: 117900 };
  assert.equal(sakanobori({ ...o, elder: 1 }).add, 480000);
  assert.equal(sakanobori({ ...o, spouse: true, spouseElder: true }).add, 480000);
  assert.equal(sakanobori({ ...o, elderHome: 1 }).add, 580000);
  assert.equal(sakanobori({ ...o, year: 2024, elder: 1, elderHome: 1 }).family, 60000);
});
