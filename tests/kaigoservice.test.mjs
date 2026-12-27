import test from 'node:test';
import assert from 'node:assert/strict';
import { wariai, kaigoService, LIMITS } from '../assets/js/lib/kaigoservice.js';
const K = (o) => kaigoService({ level: 'k1', rate: 1, cap: 'kazei', ...o });

test('割合：年金だけの1人暮らしは280万円と、約344万円が境目（合計所得220万円の条件があるため）', () => {
  const r = (p) => wariai({ pension: p }).rate; assert.deepEqual([2799999, 2800000, 3400000, 3433333, 3433334, 3440000].map(r), [1, 2, 2, 2, 3, 3]); assert.equal(wariai({ pension: 1600000, other: 1800000 }).rate, 3); assert.equal(wariai({ pension: 1600000, other: 1799999 }).rate, 2);
});
test('280万円の年金は、10万円を引いた合計所得がちょうど160万円（原文の2つの条件が同じ点で重なる）', () => {
  assert.equal(wariai({ pension: 2800000 }).own, 1600000); assert.equal(wariai({ pension: 2799999 }).own, 1599999);
});
test('2人以上は346万円・463万円。本人の所得が160万円未満なら1割のまま', () => {
  const r = (pension, family) => wariai({ pension, family }).rate;
  assert.deepEqual([r(2800000, 659999), r(2800000, 660000), r(3600000, 1029999), r(3600000, 1030000), r(1500000, 9000000)], [1, 2, 2, 3, 1]);
  assert.equal(wariai({ pension: 5000000, senior: false }).rate, 1);
});
test('2027年8月の予定：240万円・320万円から', () => {
  const f = (pension, family = null) => wariai({ pension, family }).plan; assert.deepEqual([f(2399999), f(2400000), f(2799999), f(2800000), f(2400000, 799999), f(2400000, 800000)], [false, true, true, false, false, true]);
});
test('意見書の例：1割で22,200円の人は、2割で44,400円、増える分は最大22,200円。措置で29,200円', () => {
  const r = K({ level: 'k5', units: 22200 }); assert.deepEqual([r.pay, r.after, r.planPay.after], [22200, 22200, 29200]); assert.equal(K({ level: 'k5', units: 22200, rate: 2 }).after, 44400);
});
test('限度額いっぱい・こえた分・月の上限', () => {
  assert.deepEqual(LIMITS.map((x) => K({ level: x[0] }).pay), [5032, 10531, 16765, 19705, 27048, 30938, 36217]);
  const r = K({ units: 17765, rate: 2 }); assert.deepEqual([r.overUnits, r.over, r.cost, r.pay], [1000, 10000, 167650, 33530]);
  assert.deepEqual([K({ level: 'k5', rate: 3 }).pay, K({ level: 'k5', rate: 3 }).after, K({ level: 'k5', rate: 3 }).back], [108651, 44400, 64251]);
  assert.equal(K({ level: 'k5', rate: 3, cap: 'c690' }).back, 0); assert.equal(K({ cap: 'low' }).after, 15000); assert.equal(K({ cap: 'low', others: 15000 }).after, 24600); assert.equal(K({ level: 'k5', cap: 'hikazei' }).after, 24600);
});
test('端数：1円未満は切り捨て、保険の分も切り捨て（別の書き方の式と照合）', () => {
  let c = 0; for (const price of [1000, 1021, 1042, 1070, 1084, 1105, 1112, 1140]) for (let u = 1; u <= 36217; u += 97) for (const rate of [1, 2, 3]) {
    const cost = Number((BigInt(u) * BigInt(price)) / 100n), ins = Number((BigInt(cost) * BigInt(10 - rate)) / 10n); assert.equal(K({ level: 'k5', units: u, price: price / 100, rate, cap: 'c690' }).pay, cost - ins); c += 1;
  } assert.equal(c, 8976);
});
test('まちがった入力', () => { for (const x of [{ level: 'x' }, { rate: 4 }, { cap: 'x' }, { units: -1 }, { price: 9 }, { price: 12 }, { others: NaN }]) assert.throws(() => K(x)); assert.throws(() => wariai({ pension: -1 })); });
