import test from 'node:test';
import assert from 'node:assert/strict';
import { parseISODate, formatISO, relativeDates, yearDay } from '../assets/js/lib/dates.js';

test('年が0〜99の日付は、1900年代に読み替えずに受け付けない', () => {
  assert.equal(parseISODate('0026-01-01'), null);
  assert.equal(parseISODate('0002-12-31'), null);
  assert.notEqual(parseISODate('1926-01-01'), null);
});

test('今日から○日後・○日前の早見表（年またぎ・月末・うるう年）', () => {
  const pick = (today, label) => {
    const r = relativeDates(parseISODate(today)).find((x) => x.label === label);
    return [formatISO(r.after), formatISO(r.before)];
  };
  assert.deepEqual(pick('2026-12-27', '100日'), ['2027-04-06', '2026-09-18']);
  assert.deepEqual(pick('2027-08-31', '6か月'), ['2028-02-29', '2027-02-28']);
  assert.deepEqual(pick('2028-02-29', '1年'), ['2029-02-28', '2027-02-28']);
  assert.deepEqual(pick('2027-03-31', '1か月'), ['2027-04-30', '2027-02-28']);
});

test('年の何日目と残り日数（元日・大みそか・うるう年）', () => {
  const f = (s) => { const r = yearDay(parseISODate(s)); return [r.n, r.left, r.total]; };
  assert.deepEqual(f('2027-01-01'), [1, 364, 365]);
  assert.deepEqual(f('2027-03-15'), [74, 291, 365]);
  assert.deepEqual(f('2027-12-31'), [365, 0, 365]);
  assert.deepEqual(f('2028-03-01'), [61, 305, 366]);
});
