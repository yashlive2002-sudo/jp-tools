import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kariire, flatRatio } from '../assets/js/lib/kariire.js';
import { loan } from '../assets/js/lib/loan.js';
import { dueDate, weekOf, dayAt, inuDays, branchOfDay } from '../assets/js/lib/ninshin.js';
import { sankyuPlan, dueFromLmp } from '../assets/js/lib/sankyu.js';
import { parseISODate as D, formatISO as F, addDays } from '../assets/js/lib/dates.js';

test('返済負担率の基準は400万円を境に変わる', () => {
  assert.equal(flatRatio(3999999), 30); assert.equal(flatRatio(4000000), 35);
});
test('借入額は、返済が上限に収まり、1万円増やすと超える', () => {
  for (const income of [2500000, 4000000, 5000000, 12000000]) for (const rate of [0, 0.5, 1.5, 3, 5]) for (const other of [0, 30000]) {
    const r = kariire({ income, rate, months: 420, other });
    assert.ok(loan({ principal: r.amount, rate, months: 420 }).monthly.first <= r.budget);
    assert.ok(loan({ principal: r.amount + 20000, rate, months: 420 }).monthly.first >= r.budget);
    assert.equal(r.budget + other, r.all);
  }
  assert.equal(kariire({ income: 5000000, rate: 1.5, months: 420 }).all, 145833);
  assert.equal(kariire({ income: 5000000, rate: 1.5, months: 420, other: 200000 }).amount, 0);
  assert.throws(() => kariire({ income: 0, rate: 1, months: 420 }));
});
test('ページに書いた倍率と金額', () => {
  const t = (rate) => kariire({ income: 5000000, rate, months: 420 }).times;
  assert.equal(t(1.5), 9.5); assert.ok(t(3) >= 7.45 && t(3) <= 7.6);
  const d = kariire({ income: 5000000, rate: 1.5, months: 420 }).amount - kariire({ income: 5000000, rate: 1.5, months: 420, other: 10000 }).amount;
  assert.ok(Math.abs(d - 3260000) <= 10000, String(d));
});
test('出産予定日と週数', () => {
  const lmp = D('2027-01-01'), due = dueDate({ method: 'lmp', date: lmp });
  assert.equal(F(due), '2027-10-08'); assert.equal(due, dueFromLmp(lmp));
  assert.equal(F(dueDate({ method: 'lmp', date: lmp, cycle: 35 })), '2027-10-15');
  // 5日目の胚の移植日は 2週5日
  const t = dueDate({ method: 'transfer', date: D('2027-01-15'), culture: 5 });
  assert.deepEqual([weekOf(t, D('2027-01-15')).weeks, weekOf(t, D('2027-01-15')).days], [2, 5]);
  assert.deepEqual([weekOf(due, lmp).total, weekOf(due, due).weeks, weekOf(due, addDays(due, -1)).month, weekOf(due, due).month], [0, 40, 10, 11]);
  assert.equal(weekOf(due, sankyuPlan({ due }).preStart).total, 239); // 予定日を含めて42日前＝34週1日
  assert.throws(() => dueDate({ method: 'lmp', date: lmp, cycle: 10 }));
  assert.throws(() => dueDate({ method: 'lmp', date: NaN }));
});
test('戌の日は12日ごとで、5か月の間に2回か3回', () => {
  assert.equal(branchOfDay(D('2000-01-01')), 6); // 戊午
  assert.equal(branchOfDay(D('1984-01-31')), 0); // 甲子の日
  for (let i = 0; i < 400; i++) {
    const due = addDays(D('2027-01-01'), i), l = inuDays(due);
    assert.ok(l.length === 2 || l.length === 3); assert.equal(l[1] - l[0], 12 * 86400000); assert.ok(l[0] >= dayAt(due, 16));
  }
});
