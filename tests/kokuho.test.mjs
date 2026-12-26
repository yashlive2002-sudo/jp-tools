import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kokuho, kyuyoR7, income1, CITIES } from '../assets/js/lib/kokuho.js';
const { nakano, nishinomiya } = CITIES, one = (p, rates = nakano, o = {}) => kokuho({ people: [p], rates, ...o });
const kin = (r, k) => r.parts.find((x) => x.key === k).kinto;

test('給与所得（令和7年分）', () => {
  assert.deepEqual([650000, 650001, 1899999, 1900000, 3000000, 3500000, 5000000, 6600000, 8500000, 10000000].map(kyuyoR7),
    [0, 1, 1249999, 1250000, 2020000, 2370000, 3560000, 4840000, 6550000, 8050000]);
});
test('中野区：所得200万円・39歳以下を手計算と合わせる', () => {
  const r = one({ age: 'adult', other: 2000000 }), b = 1570000;
  assert.equal(r.off, 0);
  assert.deepEqual(r.parts.map((p) => p.total), [Math.floor(b * 0.0803) + 47100, Math.floor(b * 0.0294) + 17400, 0, Math.floor(b * 0.0027) + 1873]);
});
test('軽減後の均等割は、条例に書かれた減額と一致する', () => {
  const amounts = { 7: [32970, 12180, 12390, 1260 + 52], 5: [23550, 8700, 8850, 900 + 37], 2: [9420, 3480, 3540, 360 + 15] };
  for (const [off, other] of [[7, 430000], [5, 740000], [2, 1000000]]) {
    const r = one({ age: 'mid', other }); assert.equal(r.off, off);
    ['iryo', 'shien', 'kaigo', 'kodomo'].forEach((k, i) => assert.equal(kin(r, k), [47100, 17400, 17700, 1873][i] - amounts[off][i], `${off}割 ${k}`));
  }
  assert.equal(one({ age: 'mid', other: 430001 }).off, 5); assert.equal(one({ age: 'mid', other: 740001 }).off, 2); assert.equal(one({ age: 'mid', other: 1000001 }).off, 0);
});
test('子ども：未就学は半額、18歳までは子ども分の均等割なし', () => {
  const p = (age) => kokuho({ people: [{ age: 'adult', other: 5000000 }, { age }], rates: nakano });
  assert.equal(kin(p('pre'), 'iryo'), 47100 + 23550); assert.equal(kin(p('pre'), 'shien'), 17400 + 8700);
  assert.equal(kin(p('child'), 'iryo'), 94200); assert.equal(kin(p('child'), 'kodomo'), 1873);
});
test('西宮市は平等割が1世帯に1回。介護分は40〜64歳がいるときだけ', () => {
  const r = kokuho({ people: [{ age: 'adult', other: 3000000 }, { age: 'adult' }], rates: nishinomiya });
  assert.equal(r.parts[0].byodo, 20640); assert.equal(r.parts[2].total, 0);
  assert.equal(one({ age: 'mid', other: 3000000 }, nishinomiya).parts[2].total, Math.floor(2570000 * 0.0266) + 13080 + 6720);
});
test('上限は合計113万円', () => {
  assert.equal(one({ age: 'mid', other: 30000000 }).year, 1130000);
});
test('失業の届け出は給与所得を30%に。年金の人の軽減判定は15万円を引く', () => {
  assert.equal(income1({ age: 'adult', salary: 3000000, lost: true }).total, 606000);
  assert.equal(income1({ age: 'senior', pension: 1680000 }).judge, 430000);
  assert.equal(income1({ age: 'senior', pension: 1680000 }).base, 150000);
  assert.equal(one({ age: 'senior', pension: 1680000 }).off, 7);
});
test('世帯主が国保でないときは、軽減の判定にだけ入る', () => {
  const people = [{ age: 'mid' }];
  assert.equal(kokuho({ people, rates: nakano }).off, 7);
  const r = kokuho({ people, rates: nakano, head: { age: 'adult', salary: 5000000 } });
  assert.equal(r.off, 0); assert.equal(r.parts[0].shotoku, 0);
});
test('月割りと入力の確認', () => {
  const r = one({ age: 'adult', other: 2000000 }, nakano, { months: 6 }); assert.equal(r.total, Math.floor(r.year / 2));
  assert.throws(() => one({ age: 'adult', other: -1 })); assert.throws(() => kokuho({ people: [], rates: nakano }));
});
