import test from 'node:test';
import assert from 'node:assert/strict';
import { benefitStart } from '../assets/js/lib/shitsugyo.js';
import { parseISODate, formatISO } from '../assets/js/lib/dates.js';

const f = (applied, wait) => {
  const r = benefitStart(parseISODate(applied), wait);
  return [formatISO(r.taikiEnd), r.limitEnd && formatISO(r.limitEnd), formatISO(r.start)];
};

test('失業保険: 待期と給付制限の日付（ページの例）', () => {
  assert.deepEqual(f('2027-01-12', 0), ['2027-01-18', null, '2027-01-19']);
  assert.deepEqual(f('2027-01-12', 1), ['2027-01-18', '2027-02-18', '2027-02-19']);
  assert.deepEqual(f('2027-01-12', 3), ['2027-01-18', '2027-04-18', '2027-04-19']);
});

test('失業保険: 月末・うるう年・年またぎ', () => {
  assert.deepEqual(f('2027-01-24', 1), ['2027-01-30', '2027-02-28', '2027-03-01']); // 1/31起算は2月の末日で終わる
  assert.deepEqual(f('2027-01-22', 1), ['2027-01-28', '2027-02-28', '2027-03-01']); // 1/29起算（2月29日がない）
  assert.deepEqual(f('2028-01-22', 1), ['2028-01-28', '2028-02-28', '2028-02-29']); // うるう年
  assert.deepEqual(f('2027-02-22', 1), ['2027-02-28', '2027-03-31', '2027-04-01']); // 3/1起算
  assert.deepEqual(f('2026-12-28', 1), ['2027-01-03', '2027-02-03', '2027-02-04']);
  assert.throws(() => benefitStart(NaN, 1));
});
