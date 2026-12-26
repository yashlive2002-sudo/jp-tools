// 同じ年に2か所から受け取る退職金（国税庁 No.2735）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { taishokuPlan, combinedYears } from '../assets/js/lib/taishoku.js';

const p = (start, end) => ({ start, end });
const same = { start: '2017-04-01', end: '2026-03-31', other: { amount: 1800000, start: '2019-04-01', end: '2026-07-31' } };

test('No.2735 の具体例と一致する', () => {
  const r = taishokuPlan({ amount: 4000000, same });
  assert.deepEqual([r.amount, r.n, r.kojo, r.kazei, r.shotokuzei, r.near], [5800000, 10, 4000000, 900000, 45945, false]);
});

test('重なる期間は1回だけ、離れた期間は足して、1年未満は切り上げ', () => {
  assert.deepEqual(combinedYears([p('2000-04-01', '2010-03-31'), p('2002-04-01', '2008-03-31')]), { n: 10, near: false });
  assert.deepEqual(combinedYears([p('2000-04-01', '2006-03-31'), p('2006-04-01', '2012-03-31')]), { n: 12, near: false });
  assert.deepEqual(combinedYears([p('2000-04-01', '2010-03-31'), p('2015-04-01', '2020-09-30')]), { n: 16, near: false });
  assert.deepEqual(combinedYears([p('2000-01-31', '2006-02-28'), p('2000-01-31', '2001-01-01')]), { n: 7, near: false });
  // 6年6か月15日 ＋ 5年5か月15日 ＝ 11年11か月と30日：31日を1か月とすると12年、数え方で13年になりうる
  assert.deepEqual(combinedYears([p('2000-01-01', '2006-07-15'), p('2010-01-01', '2015-06-15')]), { n: 12, near: true });
});

test('計算できない組み合わせは断る', () => {
  // 5年以下どうしで、合わせると5年を超える
  assert.throws(() => taishokuPlan({ amount: 4000000, same: { start: '2015-04-01', end: '2019-03-31', other: { amount: 1000000, start: '2021-04-01', end: '2025-03-31' } } }), /5年以下の同じ区分/);
  assert.throws(() => taishokuPlan({ amount: 4000000, past: {}, same }), /両方/);
  assert.throws(() => taishokuPlan({ amount: 4000000, same: { ...same, other: { ...same.other, amount: NaN } } }), /もう1か所の額/);
  assert.throws(() => taishokuPlan({ amount: 4000000, same: { ...same, start: '' } }), /1か所目の期間/);
});

const two = (amount, a, other, more = {}) => taishokuPlan({ amount, same: { start: a[0], end: a[1], other }, ...more });
const o = (amount, start, end, officer = false) => ({ amount, start, end, officer });

test('No.2741 の例（特定役員と短期）と一致する', () => {
  const r = two(15000000, ['2022-05-01', '2026-05-31'], o(5000000, '2022-08-01', '2026-05-31'), { officer: true });
  assert.deepEqual([r.n, r.kojo, r.type, r.kazei], [5, 2000000, 'mixed', 16500000]);
  assert.deepEqual(r.mixed.parts.map((p) => p.kojo), [1200000, 800000]);
  // 順番を入れ替えても同じ
  assert.equal(two(5000000, ['2022-08-01', '2026-05-31'], o(15000000, '2022-05-01', '2026-05-31', true)).kazei, 16500000);
});

test('源泉徴収のあらましの控除額の例と一致する', () => {
  const short = two(3000000, ['2021-04-01', '2026-03-31'], o(5000000, '2016-04-01', '2026-01-31'));
  assert.deepEqual([short.kojo, ...short.mixed.parts.map((p) => p.kojo)], [4000000, 1000000, 3000000]);
  assert.equal(short.kazei, 2000000); // (300−100)÷2＋(500−300)÷2
  const officer = two(5000000, ['2022-07-01', '2026-05-31'], o(8000000, '2011-04-01', '2024-07-31'), { officer: true });
  assert.deepEqual([officer.kojo, ...officer.mixed.parts.map((p) => p.kojo)], [6400000, 1000000, 5400000]);
  assert.equal(officer.kazei, 5300000); // (500−100)＋(800−540)÷2
});

test('控除が余ったら、もう一方の残りから引く', () => {
  // 短期の控除100万円に対して受取50万円。一般の残り 200万円 − 50万円
  const r = two(500000, ['2021-04-01', '2026-03-31'], o(5000000, '2016-04-01', '2026-01-31'));
  assert.equal(r.kazei, 750000);
  // 一般の控除300万円に対して受取100万円。短期の残り 500万円 − 200万円 ＝ 300万円は2分の1
  assert.equal(two(6000000, ['2021-04-01', '2026-03-31'], o(1000000, '2016-04-01', '2026-01-31')).kazei, 1500000);
  assert.equal(two(500000, ['2021-04-01', '2026-03-31'], o(1000000, '2016-04-01', '2026-01-31')).kazei, 0);
});

test('5年以下の同じ区分どうしは、合わせて5年以内なら1つとして計算する', () => {
  const s = two(4000000, ['2022-04-01', '2025-03-31'], o(2000000, '2023-04-01', '2026-03-31'));
  assert.deepEqual([s.n, s.type, s.kazei], [4, 'short', 1500000 + 1400000]);
  const off = two(4000000, ['2022-04-01', '2025-03-31'], o(2000000, '2023-04-01', '2026-03-31', true), { officer: true });
  assert.deepEqual([off.type, off.kazei], ['officer', 4400000]);
});

test('勤続5年超なら、役員のチェックがあっても合算は変わらない', () => {
  assert.equal(taishokuPlan({ amount: 4000000, officer: true, same }).shotokuzei, 45945);
});
