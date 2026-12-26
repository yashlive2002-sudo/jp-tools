import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kouki, PREFS } from '../assets/js/lib/kouki.js';
import { calcNenshu, kyuyoShotoku } from '../assets/js/lib/nenshu.js';
const { tokyo, hyogo } = PREFS, one = (pension, rates = tokyo, o = {}) => kouki({ me: { pension }, rates, ...o });

test('軽減後の均等割は、西宮市の表と一致する', () => {
  for (const [other, off, iryo, kodomo] of [[430000, 7, 16359, 405], [740000, 5, 29213, 675], [1000000, 2, 46741, 1080], [1000001, 0, 58427, 1351]]) {
    const r = kouki({ me: { other }, rates: hyogo });
    assert.equal(r.off, off); assert.deepEqual(r.parts.map((p) => p.kinto), [iryo, kodomo]);
  }
});
test('2人世帯の判定の境目は、西宮市の表と一致する', () => {
  const two = (a, b) => kouki({ me: { other: a }, spouse: { other: b }, rates: hyogo }).off;
  assert.deepEqual([two(430000, 0), two(1050000, 0), two(1570000, 0), two(1570001, 0)], [7, 5, 2, 0]);
  // 年金の人が2人（年金200万円は所得90万円、判定では75万円）
  const p = (x, y) => kouki({ me: { pension: 1300000, other: x }, spouse: { pension: 1300000, other: y }, rates: hyogo }).off; // 年金130万円は判定では所得5万円
  assert.deepEqual([p(430000, 0), p(430001, 0), p(1050000, 0), p(1570000, 0), p(1570001, 0)], [7, 5, 5, 2, 0]);
});
test('扶養だった人は東京都で年27,200円', () => {
  assert.equal(one(3000000, tokyo, { dependent: true }).total, 27200);
  assert.equal(one(1000000, tokyo, { dependent: true }).off, 7);
});
test('年金200万円・東京都を手計算と合わせる', () => {
  // 所得90万円、所得割のもと47万円、判定75万円 → 2割軽減
  const r = one(2000000); assert.equal(r.off, 2); assert.equal(r.base, 470000);
  assert.deepEqual(r.parts.map((p) => p.total), [Math.floor((42640 + 46436) / 100) * 100, Math.floor((1040 + 1222) / 100) * 100]);
});
test('東京都の所得割の軽減と、年金168万円の7割軽減', () => {
  assert.deepEqual([one(1680000).off, one(1680001).off, one(1680000).shotokuOff, one(1730000).shotokuOff, one(1740000).shotokuOff], [7, 5, 50, 25, 0]);
  assert.equal(one(1680000, hyogo).shotokuOff, 0);
});
test('上限は87万1,000円', () => assert.equal(kouki({ me: { other: 30000000 }, rates: tokyo }).total, 871000));
test('世帯主の所得で軽減がなくなることがある', () => {
  assert.equal(kouki({ me: { pension: 800000 }, head: { age: 'adult', salary: 5000000 }, rates: tokyo }).off, 0);
});
test('令和9年度の給与所得と非課税の境目は、西宮市の案内と一致する', () => {
  assert.deepEqual([2190999, 2191000, 2192999, 2193000, 2195999, 2196000, 2199999].map(kyuyoShotoku), [1450999, 1451000, 1451000, 1453000, 1453000, 1456000, 1456000]);
  assert.equal(calcNenshu({ income: 1190000, pref: '東京都', age: 'under40' }).jumin.total, 0);
  assert.ok(calcNenshu({ income: 1190001, pref: '東京都', age: 'under40' }).jumin.total > 0);
});
test('世帯主が65歳以上の年金なら、判定の所得は65歳以上の計算になる', () => {
  const r = (age) => kouki({ me: { pension: 1500000 }, head: { pension: 2000000, age }, rates: tokyo });
  assert.deepEqual([r('senior').judge, r('senior').off], [1000000, 2]);
  assert.deepEqual([r('adult').judge, r('adult').off], [1475000, 0]);
});
