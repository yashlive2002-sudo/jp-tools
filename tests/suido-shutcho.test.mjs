import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hotWater, bill, nishinomiya } from '../assets/js/lib/suido.js';
import { parseItems, settle } from '../assets/js/lib/shutcho.js';

test('西宮市の料金: 市のページの計算例（42m³・2か月）と一致', () => {
  assert.deepEqual(nishinomiya(42), { water: 6212, sewer: 3751, total: 9963 });
  assert.equal(nishinomiya(0).water, 2101);
});
test('お湯: 200Lを15℃から41℃、都市ガス・効率80%で約0.60m³', () => {
  const r = hotWater({ liters: 200, from: 15, to: 41, water: 270, gas: 'city', price: 180, eff: 80 });
  assert.equal(r.waterYen, 54); assert.equal(r.gasM3.toFixed(3), '0.605'); assert.equal(Math.round(r.total), 163);
  assert.equal(hotWater({ liters: 200, water: 270, gas: 'none' }).total, 54);
  assert.throws(() => hotWater({ liters: 200, from: 30, to: 20, water: 270, gas: 'city', price: 180 }));
});
test('お湯: 水が25℃から8℃になるとガスは約2倍（本文の説明）', () => {
  const g = (from) => hotWater({ liters: 100, from, to: 41, water: 0, gas: 'city', price: 1 }).gasM3;
  assert.equal((g(8) / g(25)).toFixed(1), '2.1');
});
test('請求書: 平均の単価と1人1日の量', () => {
  const r = bill({ yen: 9900, m3: 42, months: 2, people: 2, base: 1500 });
  assert.equal(r.unit, 200); assert.equal(r.month, 4950); assert.equal(Math.round(r.liters), 345);
  assert.throws(() => bill({ yen: 100, m3: 0, months: 1 })); assert.throws(() => bill({ yen: 100, m3: 1, months: 1, base: 200 }));
});
test('出張: 行の読み取り', () => {
  const y = (s) => parseItems(s).map((x) => [x.name, x.yen]);
  assert.deepEqual(y('新幹線 14,000×2\n\nタクシー　１，８００円'), [['新幹線', 28000], ['タクシー', 1800]]);
  assert.deepEqual(y('バス:¥500 x 3回\n700'), [['バス', 1500], ['（名前なし）', 700]]);
  assert.deepEqual(y('のぞみ12号 13,320円'), [['のぞみ12号', 13320]]);
  for (const s of ['新幹線', 'バス -500', 'バス 10.5', 'バス 1,00']) assert.throws(() => parseItems(s), s);
});
test('出張: 合計と仮払いの差額', () => {
  const r = settle({ days: 2, daily: 2000, nights: 1, hotel: 9000, items: parseItems('新幹線 14,000×2\nタクシー 1,800'), advance: 30000 });
  assert.equal(r.total, 42800); assert.equal(r.diff, 12800);
  assert.equal(settle({ days: 0.5, daily: 2000, advance: 5000 }).diff, -4000);
  assert.throws(() => settle({ days: 1.2, daily: 100 })); assert.throws(() => settle({ nights: 1.5 }));
});
