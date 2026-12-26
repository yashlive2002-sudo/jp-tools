import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kaigohoken, kyuyoOld, CITIES, STANDARD, standardCity } from '../assets/js/lib/kaigohoken.js';
import { kyuyoR7 } from '../assets/js/lib/kokuho.js';
const { nakano, nishinomiya } = CITIES, st = (p) => kaigohoken({ city: nishinomiya, ...p }).stage;

test('段階の数と、上限の数が合っている', () => {
  assert.equal(nakano.amounts.length, 19); assert.equal(nishinomiya.amounts.length, 18); assert.equal(STANDARD.rates.length, 13);
  for (const c of [nakano, nishinomiya, { ...STANDARD, amounts: STANDARD.rates }]) assert.equal(c.amounts.length, c.tops.length + 6);
});
test('中野区の年額は、基準額75,282円×率の100円未満切り捨て', () => {
  const r = [0.285, 0.35, 0.65, 0.85, 1, 1.1, 1.2, 1.35, 1.5, 1.8, 2.1, 2.4, 2.7, 3.1, 3.6, 3.7, 3.9, 4.5, 5];
  assert.deepEqual(nakano.amounts, r.map((x) => Math.floor((75282 * Math.round(x * 1000)) / 100000) * 100));
});
test('西宮市の年額は、基準額76,800円×率とほぼ同じ', () => {
  const r = [0.285, 0.485, 0.685, 0.875, 1, 1.15, 1.225, 1.45, 1.6, 1.8, 2, 2.2, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9];
  nishinomiya.amounts.forEach((a, i) => assert.ok(Math.abs(a - 76800 * r[i]) < 100, `${i}`));
});
test('市区の例：給与105万円・110万円は第6段階、給与160万円・扶養1人も第6段階', () => {
  assert.equal(st({ salary: 1050000 }), 6); assert.equal(kaigohoken({ salary: 1100000, city: nakano }).stage, 6); assert.equal(st({ salary: 1600000, people: 1 }), 6);
});
test('年金だけの人の境目', () => {
  assert.deepEqual([826500, 826501, 1200000, 1200001, 1550000, 1550001].map((p) => st({ pension: p })), [1, 2, 2, 3, 3, 6]);
  assert.deepEqual([826500, 826501, 1550000].map((p) => st({ pension: p, familyTaxed: true })), [4, 5, 5]);
  assert.equal(st({ pension: 2110000, people: 1 }), 3); assert.equal(st({ pension: 2110001, people: 1 }), 6);
  assert.equal(st({ pension: 2450000, special: true }), 3); assert.equal(st({ pension: 2450001, special: true }), 7);
});
test('合計所得の境目は「未満」', () => {
  assert.equal(st({ other: 1199999 }), 6); assert.equal(st({ other: 1200000 }), 7); assert.equal(st({ other: 19999999 }), 17); assert.equal(st({ other: 20000000 }), 18);
  assert.equal(kaigohoken({ other: 50000000, city: nakano }).stage, 19);
});
test('給与所得は190万円以上で改正後と同じ、それより下は改正後以上（4,000円きざみの端数を除く）', () => {
  for (let x = 0; x < 9000000; x += 777) { const a = kyuyoOld(x), b = kyuyoR7(x); assert.ok(x >= 1900000 ? a === b : a > b - 2800, `${x}`); }
  assert.equal(kyuyoOld(1618999), 1068999); assert.equal(kyuyoOld(1628000), 1076800);
});
test('給与と年金の両方がある人：判定の給与所得から10万円を引く', () => {
  const r = kaigohoken({ pension: 700000, salary: 750000, city: nishinomiya }); assert.equal(r.low, 800000); assert.equal(r.stage, 1);
});
test('月割り・標準・入力', () => {
  assert.equal(kaigohoken({ other: 1000000, city: nishinomiya, months: 6 }).part, 44150);
  assert.equal(standardCity(6225).amounts[4], 74700); assert.equal(kaigohoken({ pension: 9e6, welfare: true, city: nakano }).stage, 1);
  assert.throws(() => standardCity(75000)); assert.throws(() => kaigohoken({ pension: -1, city: nakano })); assert.throws(() => kaigohoken({ months: 0, city: nakano }));
});
