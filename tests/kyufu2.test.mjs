import test from 'node:test';
import assert from 'node:assert/strict';
import { rourei, shogaiIzoku, fullMonths, under65, BASE } from '../assets/js/lib/shien.js';
import { dattai, kokumin, rate10, unit } from '../assets/js/lib/dattai.js';
import { KISO_FULL_R8 } from '../assets/js/lib/nenkin.js';

const o = { born: '1958-05-10', paid: 480, pension: 800000 };
test('年金生活者支援給付金：日本年金機構の計算例と基準', () => {
  const r = rourei({ ...o, paid: 240, exempt: 60 });
  assert.equal(r.paidPart, 2810); assert.equal(r.exemptPart, 1471); assert.equal(r.monthly, 4281); assert.equal(r.kind, 'rourei');
  assert.equal(rourei(o).monthly, BASE);
  // 免除の期間に掛ける額は、老齢基礎年金の満額（月額）の6分の1（公式の説明）
  assert.equal(rourei({ ...o, paid: 0, exempt: 480 }).monthly, Math.round(KISO_FULL_R8 / 12 / 6)); assert.equal(rourei({ ...o, paid: 0, quarter: 480 }).monthly, 5884);
  assert.equal(rourei({ ...o, born: '1956-04-01', paid: 0, exempt: 480 }).monthly, 11734);
  assert.equal(shogaiIzoku({ type: 'shogai', grade: 1, shotoku: 0 }).monthly, 7025); assert.equal(shogaiIzoku({ type: 'shogai', shotoku: 0 }).monthly, 5620);
  assert.equal(shogaiIzoku({ type: 'izoku', shotoku: 0 }).monthly, 5620); assert.equal(shogaiIzoku({ type: 'izoku', kids: 3, shotoku: 0 }).monthly, 1873);
});
test('年金生活者支援給付金：所得の境目', () => {
  const k = (pension, born = o.born) => { const r = rourei({ ...o, born, pension }); return [r.kind, r.monthly]; };
  assert.deepEqual(k(826500), ['rourei', 5620]); assert.deepEqual(k(876500), ['hosoku', 2810]); assert.deepEqual(k(926500), ['hosoku', 0]); assert.deepEqual(k(926501), ['none', 0]);
  assert.deepEqual(k(824100, '1956-04-01'), ['rourei', 5620]); assert.equal(k(824101, '1956-04-01')[0], 'hosoku'); assert.equal(k(826500, '1956-04-02')[0], 'rourei'); assert.equal(k(924101, '1956-04-01')[0], 'none');
  assert.equal(rourei({ ...o, pension: 700000, other: 126501 }).kind, 'hosoku'); assert.equal(rourei({ ...o, hikazei: false }).kind, 'none');
  // 補足的な給付には、免除の期間は入らない
  assert.equal(rourei({ ...o, paid: 240, exempt: 240, pension: 876500 }).monthly, 1405);
  assert.equal(shogaiIzoku({ type: 'shogai', shotoku: 4918000 }).ok, true); assert.equal(shogaiIzoku({ type: 'shogai', shotoku: 4918001 }).ok, false);
  assert.equal(shogaiIzoku({ type: 'izoku', shotoku: 0, general: 1, elder: 1, teen: 1 }).limit, 4918000 + 380000 + 480000 + 630000);
});
test('年金生活者支援給付金：生年月日と月数', () => {
  for (const [b, m] of [['1917-04-01', 180], ['1917-04-02', 192], ['1926-04-02', 300], ['1931-04-02', 360], ['1932-04-01', 360], ['1940-04-02', 468], ['1941-04-01', 468], ['1941-04-02', 480], ['1960-01-01', 480]]) assert.equal(fullMonths(b), m, b);
  assert.equal(rourei({ ...o, born: '1941-04-01', paid: 468 }).monthly, 5620); assert.throws(() => rourei({ ...o, born: '1941-04-01', paid: 480 }), /468/);
  assert.equal(under65('1961-12-29', '2026-12-28'), false); assert.equal(under65('1961-12-30', '2026-12-28'), true);
  for (const bad of [{ paid: 481 }, { paid: 400, exempt: 100 }, { pension: NaN }, { pension: -1 }, { born: '' }, { other: 1.5 }]) assert.throws(() => rourei({ ...o, ...bad }));
  assert.throws(() => shogaiIzoku({ type: 'izoku', kids: 0, shotoku: 0 })); assert.throws(() => shogaiIzoku({ type: 'x', shotoku: 0 }));
});
test('脱退一時金：日本年金機構の表（国民年金の額・厚生年金の支給率）', () => {
  const first = { 2026: 53760, 2025: 52530, 2024: 50940, 2023: 49560, 2022: 49770, 2021: 49830 }, last = { 2026: 537600, 2025: 525300, 2024: 509400, 2023: 495600, 2022: 497700, 2021: 498300 };
  for (const y of Object.keys(first)) { assert.equal(kokumin(6, y), first[y]); assert.equal(kokumin(11, y), first[y]); assert.equal(kokumin(35, y), first[y] * 5); assert.equal(kokumin(60, y), last[y]); assert.equal(kokumin(100, y), last[y]); }
  assert.deepEqual([6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 119].map(rate10), [5, 11, 16, 22, 27, 33, 38, 44, 49, 55, 55]);
  assert.equal(unit(5), 0); assert.equal(rate10(5), 0);
});
test('脱退一時金：税金と還付（国税庁の記載例 291,478円 → 59,519円が全額戻る）', () => {
  // 支給率1.1（12か月）で291,478円になる平均額から逆に計算
  const r = dattai({ koseiMonths: 12, pay: 264980 }); assert.equal(r.kosei, 291478); assert.equal(r.tax, 59519); assert.equal(r.deduction, 800000); assert.equal(r.refund, 59519);
  const a = dattai({ koseiMonths: 36, pay: 250000 }); assert.equal(a.kosei, 825000); assert.equal(a.tax, 168465); assert.equal(a.net, 656535); assert.equal(a.refund, 168465); assert.equal(a.deduction, 1200000);
  // 控除を超えると、一部だけ戻る
  const b = dattai({ koseiMonths: 60, pay: 650000, bonus: 3000000 }); assert.equal(b.average, 900000); assert.equal(b.kosei, 4950000); assert.ok(b.refund > 0 && b.refund < b.tax);
  // 国民年金の分には税金がかからない
  const c = dattai({ kokuMonths: 24, year: 2026 }); assert.equal(c.total, 215040); assert.equal(c.tax, 0); assert.equal(c.net, 215040);
  assert.equal(dattai({ koseiMonths: 36, pay: 250000, kokuMonths: 5 }).koku, 0); assert.equal(dattai({ koseiMonths: 70, pay: 250000 }).over60, 10);
  assert.equal(dattai({ koseiMonths: 100, pay: 250000, kokuMonths: 20 }).ok, false); assert.equal(dattai({ koseiMonths: 5, pay: 250000 }).ok, false); assert.equal(dattai({}).ok, false);
  for (const bad of [{ koseiMonths: -1 }, { koseiMonths: 1.5 }, { koseiMonths: 12, pay: NaN }, { kokuMonths: 12, year: 2019 }]) assert.throws(() => dattai(bad));
});
