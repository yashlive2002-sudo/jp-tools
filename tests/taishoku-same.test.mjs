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
  assert.throws(() => taishokuPlan({ amount: 4000000, same: { ...same, start: '2021-04-01' } }), /5年以下/);
  assert.throws(() => taishokuPlan({ amount: 4000000, officer: true, same }), /役員/);
  assert.throws(() => taishokuPlan({ amount: 4000000, past: {}, same }), /両方/);
  assert.throws(() => taishokuPlan({ amount: 4000000, same: { ...same, other: { ...same.other, amount: NaN } } }), /もう1か所の額/);
  assert.throws(() => taishokuPlan({ amount: 4000000, same: { ...same, start: '' } }), /1か所目の期間/);
});
