import test from 'node:test';
import assert from 'node:assert/strict';
import { nextRenkyu, md } from '../assets/js/lib/calendar.js';

const d = (s) => Date.parse(`${s}T00:00:00Z`);
const span = (r) => `${md(r.from)}〜${md(r.to)} ${r.days} ${r.until}`;

test('元日は連休中で、次は成人の日の3連休', () => {
  const [a, b] = nextRenkyu(d('2027-01-01'), 2);
  assert.equal(span(a), '1月1日（金）〜1月3日（日） 3 0');
  assert.equal(span(b), '1月9日（土）〜1月11日（月） 3 8');
});

test('連休の最終日はまだ出し、翌日は次の連休にする', () => {
  assert.equal(nextRenkyu(d('2027-01-11'), 1)[0].until, 0);
  assert.equal(md(nextRenkyu(d('2027-01-12'), 1)[0].from), '3月20日（土）');
});

test('年をまたいで探し、データの終わりより後は空', () => {
  assert.equal(new Date(nextRenkyu(d('2026-12-20'), 1)[0].from).getUTCFullYear(), 2027);
  assert.deepEqual(nextRenkyu(d('2028-01-01')), []);
});
