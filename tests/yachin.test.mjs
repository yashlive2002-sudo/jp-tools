import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { yachin, shokyaku, HOUSES } from '../assets/js/lib/yachin.js';
import { fukugyo } from '../assets/js/lib/fukugyo.js';
import { calcNenshu } from '../assets/js/lib/nenshu.js';

const base = { pay: 5000000, rent: 1200000 };
test('家賃収入：黒字は、同じ額のもうけの副業と同じだけ税金が増える', () => {
  for (const pay of [3000000, 5000000, 9000000, 15000000]) for (const g of [200000, 500000, 1500000]) {
    const r = yachin({ pay, rent: g + 300000, costs: 300000, spouse: true }), f = fukugyo({ pay, sales: g, spouse: true });
    assert.equal(r.shotoku, g); assert.equal(r.tax, f.tax); assert.equal(r.jumin, f.jumin);
  }
  assert.equal(yachin({ ...base, costs: 1000000 }).need, false);
  assert.equal(yachin({ ...base, costs: 999999 }).need, true);
});
test('家賃収入：赤字は給与から引ける。土地の利息の分は引けない（収支内訳書の書き方の例：△100、利息90 → △10）', () => {
  const r = yachin({ ...base, rent: 1000000, costs: 200000, interest: 900000, landInterest: 900000 });
  assert.equal(r.raw, -100000); assert.equal(r.lost, 100000); assert.equal(r.shotoku, 0); assert.equal(r.total, 0);
  const s = yachin({ ...base, rent: 1000000, costs: 1010000, interest: 90000, landInterest: 90000 });
  assert.equal(s.raw, -100000); assert.equal(s.lost, 90000); assert.equal(s.shotoku, -10000);
  const t = yachin({ ...base, rent: 0, costs: 500000 }), o = { pref: '東京都', age: 'under40', income: 5000000 }, n = calcNenshu(o), m = calcNenshu({ ...o, other: 500000 });
  assert.equal(t.shotoku, -500000);
  assert.ok(Math.abs(t.tax - (m.tax - n.tax)) <= 100 && Math.abs(t.jumin - (m.jumin.total - n.jumin.total)) <= 200 && t.total < -70000); // 所得を50万円減らすのは、控除が50万円増えるのとほぼ同じ
  assert.ok(yachin({ ...base, pay: 1200000, rent: 0, costs: 9000000 }).total <= 0); // 給与より大きい赤字でも壊れない
});
test('家賃収入：青色申告特別控除は黒字の額まで、元本は経費にならない', () => {
  assert.equal(yachin({ ...base, costs: 1150000, aoiro: 100000 }).shotoku, 0);
  assert.equal(yachin({ ...base, costs: 200000, aoiro: 100000 }).shotoku, 900000);
  assert.equal(yachin({ ...base, costs: 1300000, aoiro: 650000 }).shotoku, -100000);
  const a = yachin({ ...base, costs: 200000 }), b = yachin({ ...base, costs: 200000, principal: 400000 });
  assert.equal(a.total, b.total); assert.equal(a.left - b.left, 400000);
  for (const bad of [{ pay: 0 }, { rent: NaN }, { costs: -1 }, { interest: 1, landInterest: 2 }, { aoiro: 750000 }]) assert.throws(() => yachin({ ...base, ...bad }));
});
test('家賃収入：建物の減価償却費', () => {
  assert.deepEqual(shokyaku({ price: 10000000, house: 'rc', age: 0 }), { life: 47, rate: 0.022, amount: 220000 });
  assert.deepEqual(shokyaku({ price: 10000000, house: 'rc', age: 20 }), { life: 31, rate: 0.033, amount: 330000 }); // 27＋4年
  assert.deepEqual(shokyaku({ price: 3000000, house: 'wood', age: 30, months: 6 }), { life: 4, rate: 0.25, amount: 375000 }); // 22年の20%＝4.4年
  assert.throws(() => shokyaku({ price: 1, house: 'x', age: 0 }));
});
test('家賃収入：本文の表と例', () => {
  const html = readFileSync(new URL('../pages/yachin.html', import.meta.url), 'utf8'), n = (s) => Number(s.replace(/,/g, ''));
  const life = [...html.matchAll(/<tr><th>([^<]+)<\/th><td>(\d+)年<\/td><td>(\d+)年<\/td><td>(\d+)年<\/td><\/tr>/g)];
  assert.equal(life.length, 5);
  Object.entries(HOUSES).forEach(([k, [name]], i) => { assert.equal(life[i][1], name); assert.deepEqual(life[i].slice(2).map(Number), [0, 10, 25].map((age) => shokyaku({ price: 1, house: k, age }).life)); });
  const tax = [...html.matchAll(/<tr><th>(\d+)万円<\/th><td>([\d,]+)円<\/td><td>([\d,]+)円<\/td><td>([\d,]+)円<\/td><\/tr>/g)];
  assert.equal(tax.length, 4);
  for (const [, pay, ...v] of tax) assert.deepEqual(v.map(n), [30, 50, 100].map((g) => Math.round(yachin({ pay: pay * 10000, rent: g * 10000 }).total / 1000) * 1000));
});

test('大きすぎる額は「単位を確かめて」と知らせる', () => {
  assert.throws(() => yachin({ pay: 5000000, rent: 1e11 }), /大きすぎます/);
  assert.throws(() => yachin({ pay: 5000000, rent: -1 }), /0円以上/);
});
