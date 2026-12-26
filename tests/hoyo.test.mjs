import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hoyo, weekendBefore, diedIn } from '../assets/js/lib/hoyo.js';
import { shiftMonths, ageDetail, age, parseISODate as D, formatISO as F, addDays } from '../assets/js/lib/dates.js';
import { countText, halfWidth, xLength } from '../assets/js/lib/mojisu.js';

test('四十九日・百か日・年忌の日取り', () => {
  const r = hoyo(D('2027-01-10')), get = (n) => F([...r.days, ...r.years].find((x) => x.name === n).date);
  assert.equal(get('初七日'), '2027-01-16');
  assert.equal(get('四十九日'), '2027-02-27');
  assert.equal(get('百か日'), '2027-04-19');
  assert.equal(get('一周忌'), '2028-01-10');
  assert.equal(get('三回忌'), '2029-01-10');
  assert.equal(get('七回忌'), '2033-01-10');
  assert.equal(get('五十回忌'), '2076-01-10');
  assert.equal(F(hoyo(D('2027-01-10'), { eve: true }).days[6].date), '2027-02-26');
  assert.equal(F(hoyo(D('2024-02-29')).years[0].date), '2025-02-28');
  assert.throws(() => hoyo(NaN));
});
test('初盆は四十九日のあと最初のお盆', () => {
  assert.equal(F(hoyo(D('2027-06-01')).bon8), '2027-08-13');
  assert.equal(F(hoyo(D('2027-06-01')).bon7), '2028-07-13');
  assert.equal(F(hoyo(D('2027-07-10')).bon8), '2028-08-13');
  assert.equal(F(hoyo(D('2027-12-20')).bon8), '2028-08-13');
});
test('前の土日と、その年に年忌を迎える人', () => {
  assert.equal(F(weekendBefore(D('2027-02-26'))), '2027-02-21');
  assert.equal(F(weekendBefore(D('2027-02-27'))), '2027-02-27');
  assert.equal(diedIn(2027).find((x) => x.name === '三回忌').year, 2025);
});
test('○か月後は、同じ日がなければ月末', () => {
  assert.equal(F(shiftMonths(D('2027-01-31'), 1)), '2027-02-28');
  assert.equal(F(shiftMonths(D('2028-01-31'), 1)), '2028-02-29');
  assert.equal(F(shiftMonths(D('2027-03-31'), -1)), '2027-02-28');
  assert.equal(F(shiftMonths(D('2027-01-15'), -13)), '2025-12-15');
});
test('何歳何か月何日は満年齢と食い違わない', () => {
  const x = ageDetail(D('2000-01-15'), D('2026-12-26'));
  assert.deepEqual([x.years, x.months, x.days, F(x.next), x.left], [26, 11, 11, '2027-01-15', 20]);
  assert.equal(ageDetail(D('2000-01-15'), D('2027-01-15')).birthday, true);
  for (const b of ['2000-02-29', '2000-01-31', '1999-12-31', '2001-03-01']) for (let i = 0; i < 3000; i++) {
    const on = addDays(D(b), i), r = ageDetail(D(b), on);
    assert.equal(r.years, age(D(b), on), `${b} ${F(on)}`);
    assert.ok(r.days >= 0 && r.days <= 31 && r.left > 0 && r.left <= 366, `${b} ${F(on)}`);
  }
});
test('Xの長さと半角換算', () => {
  assert.equal(xLength('あ'.repeat(140)), 280);
  assert.equal(xLength('abc あ'), 6);
  assert.equal(xLength('👨‍👩‍👧‍👦🇯🇵'), 4);
  assert.equal(xLength('見て https://example.com/a/very/long/path?x=1 です'), 4 + 1 + 23 + 1 + 4);
  assert.equal(halfWidth('ｱｲｳabcあ\n'), 8);
  assert.equal(countText('あa').x, 3);
});
