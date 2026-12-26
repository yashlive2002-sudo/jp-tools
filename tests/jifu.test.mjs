import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jifu, partial, salaryLimit, shotokuOf } from '../assets/js/lib/jifu.js';

test('市の表と一致：全部支給と、一部支給の上と下', () => {
  assert.deepEqual([1, 2, 3].map((k) => jifu({ kids: k }).month), [48050, 59400, 70750]);
  assert.deepEqual([1, 2, 3].map((k) => partial(0, k)), [48040, 59380, 70720]);
  assert.deepEqual([1, 2, 3].map((k) => partial(1390000 - 1, k)), [11340, 17020, 22700]);
});
test('限度額「以上」で切り替わる（扶養1人：107万円・246万円）', () => {
  const at = (s) => jifu({ kids: 1, other: s + 80000 }).kind;
  assert.deepEqual([1069999, 1070000, 2459999, 2460000].map(at), ['full', 'part', 'part', 'none']);
});
test('所得：給与の所得から10万円、一律8万円を引き、養育費の8割を足す', () => {
  assert.equal(shotokuOf({ salary: 2000000 }), 1320000 - 180000); assert.equal(shotokuOf({ salary: 2000000, support: 360000 }), 1140000 + 288000); assert.equal(shotokuOf({}), 0);
});
test('16〜22歳は限度額が15万円ふえる', () => { const r = jifu({ kids: 1, student: 1 }); assert.deepEqual([r.full, r.part], [1220000, 2610000]); });
test('同居の家族の所得で止まる', () => { assert.equal(jifu({ kids: 1, family: { salary: 3728000, people: 0 } }).kind, 'none'); assert.equal(jifu({ kids: 1, family: { salary: 3727999, people: 0 } }).kind, 'full'); });
test('年収の境目（子ども1人）', () => {
  assert.equal(salaryLimit(1, 'full'), 1899000); const p = salaryLimit(1, 'part'); assert.ok(p >= 3840000 && p < 3860000, `${p}`);
});
test('入力の確認', () => { assert.throws(() => jifu({ kids: 0 })); assert.throws(() => jifu({ kids: 1, student: 2 })); assert.throws(() => jifu({ kids: 1, salary: -1 })); });
