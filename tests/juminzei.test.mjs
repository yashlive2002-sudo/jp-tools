import test from 'node:test';
import assert from 'node:assert/strict';
import { tokubetsu, futsu, hikazeiLimit } from '../assets/js/lib/juminzei.js';
import { calcNenshu, kyuyoShotoku } from '../assets/js/lib/nenshu.js';

const base = { pref: '東京都', age: 'under40' };

test('住民税：年収400万円の内訳', () => {
  const j = calcNenshu({ ...base, income: 4_000_000 }).jumin;
  assert.deepEqual([j.kazei, j.chosei, j.city, j.prefecture, j.total], [1_731_000, 2500, 102_300, 68_200, 175_500]);
});

test('住民税：特別徴収は100円未満の端数を6月に', () => {
  assert.deepEqual(tokubetsu(175_500), { june: 14_900, month: 14_600 });
  assert.deepEqual(tokubetsu(5000), { june: 600, month: 400 });
  assert.deepEqual(tokubetsu(1100), { june: 1100, month: 0 });
  for (let t = 0; t <= 500_000; t += 700) { const r = tokubetsu(t); assert.equal(r.june + r.month * 11, t); }
});

test('住民税：普通徴収は1,000円未満の端数を第1期に', () => {
  assert.deepEqual(futsu(175_500), [46_500, 43_000, 43_000, 43_000]);
  assert.deepEqual(futsu(3900), [3900, 0, 0, 0]);
  assert.throws(() => futsu(150));
});

test('住民税：非課税になる年収の上限', () => {
  assert.equal(hikazeiLimit(0), 1_190_000); // 合計所得45万円＋給与所得控除74万円
  assert.equal(hikazeiLimit(1), 1_750_000); // 合計所得101万円
  for (let k = 0; k <= 4; k++) assert.ok(kyuyoShotoku(hikazeiLimit(k)) <= (k ? 350_000 * (k + 1) + 310_000 : 450_000));
});

test('住民税：社会保険料を入力した場合', () => {
  const r = calcNenshu({ ...base, income: 4_000_000, shakaiPaid: 700_000 });
  assert.equal(r.shakai, 700_000);
  assert.equal(r.jumin.kazei, 1_630_000);
  assert.throws(() => calcNenshu({ ...base, income: 4_000_000, shakaiPaid: -1 }));
  assert.throws(() => calcNenshu({ ...base, income: 4_000_000, shakaiPaid: NaN }));
});
