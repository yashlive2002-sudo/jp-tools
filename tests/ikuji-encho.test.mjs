import test from 'node:test';
import assert from 'node:assert/strict';
import { ikujiPlan, endDate } from '../assets/js/lib/ikuji.js';

const d = (y, m, day) => Date.UTC(y, m - 1, day);

test('育休の延長：最後の日は「達する日の前日」（厚労省の年齢基準の表）', () => {
  const birth = d(2025, 10, 1);
  assert.equal(endDate(birth, 'father', 'y1'), d(2026, 9, 29));
  assert.equal(endDate(birth, 'father', 'y15'), d(2027, 3, 30));
  assert.equal(endDate(birth, 'father', 'y2'), d(2027, 9, 29));
  // 8月31日生まれは、2月28日が1歳6か月に達する日
  assert.equal(endDate(d(2025, 8, 31), 'father', 'y15'), d(2027, 2, 27));
});

test('育休の延長：181日目からは50%のまま増える', () => {
  const o = { monthly: 250000, birth: d(2027, 1, 15), who: 'mother' };
  const [a, b, c] = ['y1', 'y15', 'y2'].map((length) => ikujiPlan({ ...o, length }));
  assert.deepEqual([b.end, c.end], [d(2028, 7, 13), d(2029, 1, 13)]);
  assert.deepEqual([a, b, c].map((r) => Math.round(r.total / 10000)), [154, 229, 304]);
  assert.equal(c.periods.at(-1).high, 0);
  assert.equal(b.total - a.total, a.month50 * 6);
});
