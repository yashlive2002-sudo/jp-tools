import { test } from 'node:test';
import assert from 'node:assert/strict';
import { touki, tax, rates } from '../assets/js/lib/touki.js';
import { shiftMonths, elementaryEntryYear } from '../assets/js/lib/dates.js';
import { gyoji, nth, sekku, shichigosan } from '../assets/js/lib/gyoji.js';

test('登録免許税: 端数の扱い', () => {
  assert.equal(tax(5125300, 150), 76800); // 5,125,000 × 1.5% = 76,875
  assert.equal(tax(100000, 40), 1000); // 400円 → 1,000円
  assert.equal(tax(500, 40), 1000);
  assert.equal(tax(0, 40), 0);
});
test('登録免許税: 国税庁 No.7191 の税率', () => {
  assert.deepEqual(rates({ kind: 'new', own: true }), { land: 150, house: 15, loan: 10 });
  assert.deepEqual(rates({ kind: 'new', own: true, special: true }), { land: 150, house: 10, loan: 10 });
  assert.deepEqual(rates({ kind: 'used', own: true }), { land: 150, house: 30, loan: 10 });
  assert.deepEqual(rates({ kind: 'used', own: true, special: true }), { land: 150, house: 10, loan: 10 });
  assert.deepEqual(rates({ kind: 'used' }), { land: 150, house: 200, loan: 40 });
  assert.deepEqual(rates({ kind: 'used', own: true, special: true, later: true }), { land: 150, house: 200, loan: 40 });
  assert.deepEqual(rates({ kind: 'gift' }), { land: 200, house: 200, loan: 0 });
  assert.throws(() => rates({ kind: 'x' }));
});
test('登録免許税: 合計と、相続の免税', () => {
  assert.equal(touki({ kind: 'new', land: 15e6, house: 10e6, loan: 30e6, own: true }).total, 225000 + 15000 + 30000);
  assert.equal(touki({ kind: 'refi', loan: 30e6 }).total, 120000);
  const a = touki({ kind: 'inherit', land: 1e6, house: 2e6 }); assert.equal(a.free, true); assert.equal(a.total, 8000);
  assert.equal(touki({ kind: 'inherit', land: 1000001 }).total, 4000);
  assert.equal(touki({ kind: 'inherit', land: 1e6, later: true }).total, 4000);
  assert.throws(() => touki({ kind: 'new', land: -1 })); assert.throws(() => touki({ kind: 'new', land: NaN }));
});
const D = (s) => Date.parse(s), iso = (t) => new Date(t).toISOString().slice(0, 10);
test('子どもの行事: 生まれた日を1日目と数える', () => {
  assert.equal(iso(nth(D('2026-12-26'), 7)), '2027-01-01');
  assert.equal(iso(nth(D('2027-01-01'), 100)), '2027-04-10');
  assert.equal(iso(gyoji(D('2027-01-01'), 'boy').days.find((x) => x.name === 'お宮参り').date), '2027-01-31');
  assert.equal(iso(gyoji(D('2027-01-01'), 'girl').days.find((x) => x.name === 'お宮参り').date), '2027-02-01');
  assert.equal(iso(shiftMonths(D('2026-08-31'), 6)), '2027-02-28');
  assert.equal(iso(shiftMonths(D('2024-02-29'), 12)), '2025-02-28');
});
test('子どもの行事: 初節句・七五三・入学', () => {
  assert.equal(iso(sekku(D('2027-03-02'), 'girl')), '2027-03-03');
  assert.equal(iso(sekku(D('2027-03-03'), 'girl')), '2028-03-03');
  assert.equal(iso(sekku(D('2027-06-01'), 'boy')), '2028-05-05');
  assert.deepEqual(shichigosan(2024, 'girl'), [{ age: 3, man: 2027, kazoe: 2026 }, { age: 7, man: 2031, kazoe: 2030 }]);
  assert.equal(elementaryEntryYear(D('2020-04-01')), 2026); assert.equal(elementaryEntryYear(D('2020-04-02')), 2027);
});
