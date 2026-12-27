import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOOD, ROOM, shisetsu, stage } from '../assets/js/lib/shisetsu.js';

test('段階：年金などの収入の境目（厚労省 Vol.1506）', () => {
  const s = (income, savings = 0, o = {}) => stage({ home: 'hikazei', income, savings, ...o }).stage;
  assert.deepEqual([826500, 826501, 1200000, 1200001].map((v) => s(v)), [2, 3, 3, 4]);
  assert.equal(stage({ home: 'seiho' }).stage, 1); assert.equal(stage({ home: 'kazei', income: 0 }).stage, 0);
});

test('段階：預貯金の上限（1人・夫婦・65歳未満）', () => {
  const s = (income, savings, o = {}) => stage({ home: 'hikazei', income, savings, ...o }).stage;
  assert.deepEqual([s(8e5, 6500000), s(8e5, 6500001), s(1e6, 5500000), s(1e6, 5500001), s(15e5, 5000000), s(15e5, 5000001)], [2, 0, 3, 0, 4, 0]);
  assert.deepEqual([s(8e5, 16500000, { couple: true }), s(15e5, 15000001, { couple: true })], [2, 0]);
  assert.deepEqual([s(15e5, 1e7, { senior: false }), s(15e5, 20000001, { senior: false, couple: true })], [4, 0]);
});

test('特養・ユニット型個室・第3段階①・要介護3の30日分', () => {
  const r = shisetsu({ kind: 'tokuyo', room: 'unit', home: 'hikazei', income: 1000000, savings: 0 });
  assert.deepEqual([r.food, r.rent, r.sum], [20400, 41100, 61500]);
  assert.equal(r.full, (1545 + 2066) * 30); assert.equal(r.service.pay, 24450); assert.equal(r.total, 85950); assert.equal(r.plan, null);
});

test('厚労省の表の月額（万円・四捨五入）と合う', () => {
  const man = (d) => Math.round((d * 30.4) / 1000) / 10;
  assert.deepEqual(FOOD.stay.map(man), [4.7, 0.9, 1.2, 2.1, 4.3]);
  assert.deepEqual(ROOM.tokuyo.tasho.map(man), [2.8, 0, 1.3, 1.3, 1.6]);
  assert.deepEqual(ROOM.tokuyo.koshitsu.map(man), [3.7, 1.2, 1.5, 2.7, 3]);
  assert.deepEqual(ROOM.roken.tashoPay.map(man), [2.1, 0, 1.3, 1.3, 1.6]);
  assert.deepEqual(ROOM.roken.koshitsu.map(man), [5.3, 1.7, 1.7, 4.2, 4.5]);
});

test('ショートステイは食費の額が違い、サービスの分は出さない', () => {
  const o = { use: 'short', kind: 'tokuyo', room: 'tasho', days: 3, home: 'hikazei', savings: 0 };
  assert.equal(shisetsu({ ...o, income: 8e5 }).sum, (600 + 430) * 3); assert.equal(shisetsu({ ...o, income: 15e5 }).food, 1360 * 3); assert.equal(shisetsu({ ...o, income: 8e5 }).service, null);
});

test('月の上限と、2027年8月の案', () => {
  const b = { kind: 'tokuyo', room: 'unit', home: 'hikazei', savings: 0 };
  assert.equal(shisetsu({ ...b, income: 8e5 }).service.pay, 15000);
  assert.equal(shisetsu({ ...b, home: 'kazei', rate: 3 }).service.pay, 44400);
  assert.equal(shisetsu({ ...b, income: 8e5, rate: 3 }).service.raw, 24450); // 非課税の世帯は1割
  assert.deepEqual(shisetsu({ ...b, income: 1000001 }).plan, { what: '食費', up: 12000 });
  assert.equal(shisetsu({ ...b, income: 1400000 }).plan, null);
  assert.deepEqual(shisetsu({ ...b, income: 1400001 }).plan, { what: '部屋代', up: 7000 });
  assert.equal(shisetsu({ ...b, kind: 'roken', room: 'tashoPay', income: 15e5 }).plan.up, 5000);
});

test('預貯金が上限をこえても、サービスの割合と月の上限は住民税で決まる', () => {
  const b = { kind: 'tokuyo', room: 'unit', home: 'hikazei', savings: 3e7, rate: 3 };
  const a = shisetsu({ ...b, income: 8e5 }); assert.deepEqual([a.stage, a.service.raw, a.service.pay, a.service.cap], [0, 24450, 15000, 15000]);
  const c = shisetsu({ ...b, income: 15e5, level: 5 }); assert.deepEqual([c.stage, c.service.raw, c.service.pay, c.service.cap], [0, 28650, 24600, 24600]);
});

test('おかしな入力', () => {
  const b = { kind: 'tokuyo', room: 'unit', home: 'hikazei', income: 1e6, savings: 0 };
  for (const o of [{ kind: 'x' }, { room: 'tashoPay' }, { room: 'toString' }, { days: 0 }, { days: 32 }, { income: NaN }, { savings: -1 }, { home: '' }, { level: 6 }, { use: 'x' }]) assert.throws(() => shisetsu({ ...b, ...o }));
});
