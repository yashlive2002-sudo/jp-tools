// 前に受け取った退職金との重複期間の調整（国税庁 No.2732）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { taishokuPlan, choufuku, lookbackYears, yearsOfPeriod } from '../assets/js/lib/taishoku.js';

const dc = { kind: 'dc', year: 2027, start: '2010-04-01', end: '2027-03-31', amount: 5000000 };
const now = { kind: 'company', year: 2030, start: '1995-04-01', end: '2030-03-31' };
const plan = (amount, past, extra = {}) => taishokuPlan({ amount, years: 0, past, ...extra });

test('期間から数える勤続年数は1年未満を切り上げ、うるう年でも応当日の前日で区切る', () => {
  assert.equal(yearsOfPeriod('2010-04-01', '2027-03-31'), 17);
  assert.equal(yearsOfPeriod('2010-04-01', '2027-04-01'), 18);
  assert.equal(yearsOfPeriod('2010-04-01', '2010-04-01'), 1);
  assert.equal(yearsOfPeriod('2024-02-29', '2025-02-28'), 1);
  assert.equal(yearsOfPeriod('2024-02-29', '2025-03-01'), 2);
  assert.throws(() => yearsOfPeriod('2025-02-29', '2026-01-01'), /開始日と終了日/);
  assert.throws(() => yearsOfPeriod('2027-04-01', '2027-03-31'), /前になっています/);
});

test('調整の対象になる年数は、受け取るものの組み合わせで変わる', () => {
  assert.equal(lookbackYears('company', 'company', 2027), 4);
  assert.equal(lookbackYears('company', 'dc', 2025), 4);
  assert.equal(lookbackYears('company', 'dc', 2026), 9);
  assert.equal(lookbackYears('dc', 'company', 2027), 19);
  assert.equal(lookbackYears('dc', 'dc', 2027), 19);
  // 前年以前9年内は、今回が2036年まで。2037年は対象外
  assert.equal(choufuku({ ...now, year: 2036, prev: dc }).applies, true);
  assert.equal(choufuku({ ...now, year: 2037, prev: dc }).applies, false);
  const company = { ...dc, kind: 'company' };
  assert.equal(choufuku({ ...now, year: 2031, prev: company }).applies, true);
  assert.equal(choufuku({ ...now, year: 2032, prev: company }).applies, false);
});

test('ページの例：iDeCo500万円の後に退職金2,000万円', () => {
  const r = plan(20000000, { ...now, prev: dc });
  assert.deepEqual(r.adjust, { within: 9, applies: true, years: 12, deduct: 4800000, deemed: 12 });
  assert.equal(r.kojo, 13700000);
  assert.equal(r.tedori, 19462933);
  assert.equal(taishokuPlan({ amount: 20000000, years: 35 }).tedori - r.tedori, 423780);
});

test('前の額が控除額以上なら、重なる期間をそのまま数える（1年未満は切り捨て）', () => {
  const r = plan(20000000, { ...now, prev: { ...dc, amount: 6800000 } });
  assert.equal(r.adjust.deemed, null);
  assert.equal(r.adjust.years, 17);
  assert.equal(r.kojo, 18500000 - 6800000);
  // 重なりが11か月なら調整は0円
  const s = plan(20000000, { ...now, prev: { ...dc, start: '2010-04-01', end: '2011-02-28' } });
  assert.equal(s.adjust.years, 0);
  assert.equal(s.kojo, 18500000);
  // 期間が重ならない
  assert.equal(plan(20000000, { ...now, prev: { ...dc, start: '1980-04-01', end: '1995-03-31' } }).adjust.deduct, 0);
});

test('会社の退職金の後に一時金：19年内は対象', () => {
  const r = plan(5000000, { kind: 'dc', year: 2035, start: '2010-04-01', end: '2035-03-31', prev: { kind: 'company', year: 2030, start: '1995-04-01', end: '2030-03-31', amount: 20000000 } });
  assert.equal(r.n, 25);
  assert.equal(r.adjust.years, 20);
  assert.equal(r.kojo, 11500000 - 8000000);
});

test('引いた結果の下限は80万円、障害の100万円はその後に足す', () => {
  const past = { kind: 'company', year: 2030, start: '2000-04-01', end: '2030-03-31', prev: { kind: 'company', year: 2027, start: '2000-04-01', end: '2027-03-31', amount: 30000000 } };
  assert.equal(plan(5000000, past).kojo, 15000000 - 8000000 - 4900000);
  const same = { ...past, start: '2000-04-01', end: '2027-03-31' };
  assert.equal(plan(5000000, same).kojo, 800000);
  assert.equal(plan(5000000, same, { disability: true }).kojo, 1800000);
});

test('入力の誤りは日本語で知らせる', () => {
  assert.throws(() => choufuku({ ...now, prev: { ...dc, year: 2030 } }), /同じ年/);
  assert.throws(() => choufuku({ ...now, prev: { ...dc, year: 2031 } }), /後になっています/);
  assert.throws(() => choufuku({ ...now, prev: { ...dc, amount: NaN } }), /前に受け取った額/);
  assert.throws(() => choufuku({ ...now, year: NaN, prev: dc }), /西暦/);
  assert.throws(() => choufuku({ ...now, start: '', prev: dc }), /今回の期間/);
});

