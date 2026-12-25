import test from 'node:test';
import assert from 'node:assert/strict';
import { kaigo, lastDay } from '../assets/js/lib/kaigo.js';
import { keizoku, rate, LIMITS } from '../assets/js/lib/koyokeizoku.js';
import { kyoiku } from '../assets/js/lib/kyoiku.js';
import { kurashiGenerators } from '../scripts/generators-kurashi.mjs';
import { parseISODate as d, formatISO } from '../assets/js/lib/dates.js';

const k = (o) => kaigo({ monthly: 300000, ...o, start: d(o.start), end: d(o.end) });
const span = (r) => r.periods.map((p) => [formatISO(p.from), formatISO(p.to), p.days]);
test('介護休業：厚労省のリーフレットの期間の例', () => {
  assert.deepEqual(span(k({ start: '2026-06-01', end: '2026-07-31' })), [['2026-06-01', '2026-06-30', 30], ['2026-07-01', '2026-07-31', 31]]);
  const b = k({ start: '2026-09-01', end: '2026-10-02', used: 61 }); assert.deepEqual(b.periods.map((p) => p.days), [30, 2]); assert.equal(b.left, 0);
  assert.deepEqual(span(k({ start: '2026-05-07', end: '2026-07-25' })).map((x) => x.slice(0, 2)), [['2026-05-07', '2026-06-06'], ['2026-06-07', '2026-07-06'], ['2026-07-07', '2026-07-25']]);
  assert.deepEqual(span(k({ start: '2026-05-31', end: '2026-08-30' })).map((x) => x.slice(0, 2)), [['2026-05-31', '2026-06-29'], ['2026-06-30', '2026-07-30'], ['2026-07-31', '2026-08-30']]);
  assert.deepEqual(span(k({ start: '2026-08-31', end: '2026-11-30' })).map((x) => x.slice(0, 2)), [['2026-08-31', '2026-09-29'], ['2026-09-30', '2026-10-30'], ['2026-10-31', '2026-11-30']]);
  assert.equal(formatISO(lastDay(d('2026-08-31'))), '2026-11-30'); assert.equal(formatISO(lastDay(d('2026-05-31'))), '2026-08-30');
  assert.throws(() => k({ start: '2026-05-31', end: '2026-08-31' }), /3か月/);
});
test('介護休業：額（Q&Aの例・上限・会社から賃金が出るとき）', () => {
  const one = (monthly, paid = 0) => kaigo({ monthly, paid, start: d('2026-06-01'), end: d('2026-06-30') }).total;
  assert.deepEqual([one(150000), one(200000), one(300000)], [100500, 133986, 201000]); // 約10万・13.4万・20.1万円
  assert.equal(one(546600), 366222); assert.equal(one(900000), 366222); assert.equal(one(50000), Math.floor(96090 * 0.67));
  assert.equal(one(300000, 39000), 201000); assert.equal(one(300000, 39001), 200999); assert.equal(one(300000, 239999), 1); assert.equal(one(300000, 240000), 0);
  assert.ok(k({ start: '2026-06-01', end: '2026-06-10', used: 93 }).over); assert.equal(k({ start: '2026-06-01', end: '2026-06-10', used: 90 }).days, 3);
});
test('高年齢雇用継続給付：早見表の全部と計算例', () => {
  const NEW = { 74.5: 0.39, 74: 0.79, 73.5: 1.19, 73: 1.59, 72.5: 2.01, 72: 2.42, 71.5: 2.85, 71: 3.28, 70.5: 3.71, 70: 4.16, 69.5: 4.6, 69: 5.06, 68.5: 5.52, 68: 5.99, 67.5: 6.46, 67: 6.95, 66.5: 7.44, 66: 7.93, 65.5: 8.44, 65: 8.95, 64.5: 9.47, 64: 10, 75: 0 };
  const OLD = { 74.5: 0.44, 74: 0.88, 73.5: 1.33, 73: 1.79, 72.5: 2.25, 72: 2.72, 71.5: 3.2, 71: 3.68, 70.5: 4.17, 70: 4.67, 69.5: 5.17, 69: 5.68, 68.5: 6.2, 68: 6.73, 67.5: 7.26, 67: 7.8, 66.5: 8.35, 66: 8.91, 65.5: 9.48, 65: 10.05, 64.5: 10.64, 64: 11.23, 63.5: 11.84, 63: 12.45, 62.5: 13.07, 62: 13.7, 61.5: 14.35, 61: 15, 75: 0 };
  for (const [x, y] of Object.entries(NEW)) assert.equal(rate(Number(x)), y, x);
  for (const [x, y] of Object.entries(OLD)) assert.equal(rate(Number(x), 'old'), y, x);
  const p = (now, before = 300000, kind = 'new') => keizoku({ before, now, kind });
  assert.deepEqual([p(260000).pay, p(200000).pay, p(180000).pay, p(8000).pay], [0, 14540, 18000, 0]); assert.equal(p(8000).why, 'min');
  assert.equal(p(LIMITS.limit, 522000).pay, 0); assert.equal(p(385000, 700000).base, 522000);
  const cut = p(380000, 522000); assert.ok(cut.total <= LIMITS.limit); assert.equal(p(390000, 522000).pay, 0);
  for (let now = 0; now < 420000; now += 700) { const r = p(now, 522000, 'old'); assert.ok(r.pay === 0 || (r.pay > LIMITS.min && r.total <= LIMITS.limit)); }
});
test('教育訓練給付金：案内の計算例と上限', () => {
  const s = kyoiku({ type: 'senmon', entrance: 100000, fee: 400000, years: 2 });
  assert.deepEqual(s.terms.map((x) => x.pay), [250000, 150000, 200000, 200000]); assert.deepEqual([s.cost, s.get, s.raise, s.total], [1700000, 320000, 160000, 1280000]);
  const t = kyoiku({ type: 'tokutei', entrance: 50000, fee: 250000 }); assert.deepEqual([t.main, t.get, t.total], [120000, 30000, 150000]);
  assert.equal(kyoiku({ type: 'tokutei', fee: 900000 }).total, 250000); assert.equal(kyoiku({ type: 'ippan', fee: 900000 }).total, 100000);
  assert.equal(kyoiku({ type: 'ippan', fee: 20000 }).total, 0); assert.equal(kyoiku({ type: 'ippan', fee: 20005 }).total, 4001);
  assert.equal(kyoiku({ type: 'senmon', fee: 2000000, years: 3 }).total, 1920000); // 10年間の限度 192万円と同じ
});

test('介護休業の早見表：93日は1日分×93日の67%', () => {
  const html = kurashiGenerators['kaigo-table']();
  for (const [m, x] of [['15万円', 5000], ['30万円', 10000], ['60万円', 18220]]) {
    const yen = Number(new RegExp(`${m}.*?</tr>`).exec(html)[0].match(/([\d,]+)円(?=<\/td><\/tr>)/)[1].replaceAll(',', ''));
    assert.ok(Math.abs(yen - x * 93 * 0.67) <= 3, `${m}: ${yen}`);
  }
});
