import { test } from 'node:test';
import assert from 'node:assert/strict';
import { payDate, payment, nextPayments, covered } from '../assets/js/lib/nenkinbi.js';
import { formatISO } from '../assets/js/lib/dates.js';

const iso = (y, m) => formatISO(payDate(y, m));
const d = (s) => Date.parse(s);

test('支給日：2026年度は日本年金機構の年間予定表と同じ', () => {
  assert.deepEqual([[2026, 4], [2026, 6], [2026, 8], [2026, 10], [2026, 12], [2027, 2]].map(([y, m]) => iso(y, m)),
    ['2026-04-15', '2026-06-15', '2026-08-14', '2026-10-15', '2026-12-15', '2027-02-15']);
});

test('支給日：2027年と2028年2月（土日は直前の平日）', () => {
  assert.deepEqual([2, 4, 6, 8, 10, 12].map((m) => iso(2027, m)),
    ['2027-02-15', '2027-04-15', '2027-06-15', '2027-08-13', '2027-10-15', '2027-12-15']);
  assert.equal(iso(2028, 2), '2028-02-15');
  assert.equal(payment(2027, 8).moved, true);
  assert.equal(payment(2027, 2).moved, false);
});

test('支払われる2か月', () => {
  assert.deepEqual(covered(2), [12, 1]);
  assert.deepEqual(covered(4), [2, 3]);
  assert.throws(() => payDate(2027, 3));
});

test('次の支給日：当日は当日、翌日は次の回、範囲の外は止める', () => {
  const first = (s) => formatISO(nextPayments(d(s))[0].date);
  assert.equal(first('2027-01-02'), '2027-02-15');
  assert.equal(first('2027-02-15'), '2027-02-15');
  assert.equal(first('2027-02-16'), '2027-04-15');
  assert.equal(first('2027-08-14'), '2027-10-15');
  assert.equal(first('2027-12-16'), '2028-02-15');
  assert.equal(nextPayments(d('2027-12-16')).length, 1);
  assert.throws(() => nextPayments(d('2028-02-16')));
  assert.throws(() => nextPayments(NaN));
});
