import test from 'node:test';
import assert from 'node:assert/strict';
import { shift, month, parseShifts, goal, monthlyFromWeek } from '../assets/js/lib/baito.js';
import { compare, span } from '../assets/js/lib/nenreisa.js';
import { parseISODate as d, formatISO, addDays, age } from '../assets/js/lib/dates.js';
import { limits, check } from '../assets/js/lib/kenpei.js';
import { once, equalOff, yearly, breakeven } from '../assets/js/lib/point.js';

const h = (x) => x * 60;
test('バイト代：深夜・残業・休憩', () => {
  const r = month({ wage: 1200, transport: 500, shifts: [{ start: h(18), end: h(23), rest: 0, days: 8 }, { start: h(10), end: h(19), rest: 60, days: 4 }] });
  assert.deepEqual([r.work, r.night, r.over, r.base, r.nightPay, r.overPay, r.total, r.transport, r.days], [h(72), h(8), 0, 86400, 2400, 0, 88800, 6000, 12]);
  // 夜勤 22時〜翌5時、休憩60分：休憩は深夜以外にとれないので、深夜から引く
  assert.deepEqual([shift({ start: h(22), end: h(5), rest: 60 }).work, shift({ start: h(22), end: h(5), rest: 60 }).night], [h(6), h(6)]);
  // 17時〜翌2時、休憩60分：深夜4時間はそのまま。8時間ちょうどなので残業なし
  assert.deepEqual([shift({ start: h(17), end: h(2), rest: 60 }).night, shift({ start: h(17), end: h(2), rest: 60 }).over], [h(4), 0]);
  // 9時〜21時、休憩60分：11時間働いて3時間が残業。1000円なら 11,000＋750
  assert.equal(month({ wage: 1000, shifts: [{ start: h(9), end: h(21), rest: 60, days: 1 }] }).total, 11750);
  // 残業が月60時間を超えた分は、さらに25%（31日×3時間＝93時間 → 33時間）
  assert.equal(month({ wage: 1000, shifts: [{ start: h(9), end: h(21), rest: 60, days: 31 }] }).overPay, 93 * 250 + 33 * 250);
  assert.throws(() => month({ wage: 1000, shifts: [] }), /日数/); assert.throws(() => month({ wage: 0, shifts: [] }), /時給/);
});
test('バイト代：1日ずつの行と逆算', () => {
  assert.deepEqual(parseShifts('12/1（月） 18:00-23:00\n9時〜17時30分 休憩45分\n１０−１５ 0\n\n0900~1800 60'), [
    { start: h(18), end: h(23), rest: 0, days: 1 }, { start: h(9), end: h(17) + 30, rest: 45, days: 1 },
    { start: h(10), end: h(15), rest: 0, days: 1 }, { start: h(9), end: h(18), rest: 60, days: 1 }]);
  assert.throws(() => parseShifts('18:00-23:00\nあした'), /2行目/); assert.throws(() => parseShifts('25:70-3:00'), /1行目/);
  const g = goal({ yen: 80000, wage: 1200, hours: 5 }); assert.equal(g.min, 4000); assert.equal(g.times, 14);
  assert.equal(goal({ yen: 60000, wage: 1200, hours: 5 }).times, 10); assert.equal(monthlyFromWeek(1200, 84), 438000);
});
test('年齢差：総当たりで日数と一致、学年', () => {
  for (let i = 0; i < 4000; i++) {
    const a = addDays(d('1996-01-15'), i % 1500), b = addDays(a, (i * 37) % 5000), s = span(a, b);
    assert.ok(s.years >= 0 && s.months >= 0 && s.months < 12 && s.days >= 0 && s.days < 31);
    // 年数は、年上の人が年下の誕生日にむかえている年齢と同じ（2月29日生まれを除く）
    if (!formatISO(a).endsWith('02-29')) assert.equal(s.years, age(a, b));
  }
  const r = compare(d('1990-05-10'), d('1994-02-20'), d('2026-12-25'));
  assert.deepEqual([r.older, r.years, r.months, r.days, r.grade, r.now.a, r.now.b], ['a', 3, 9, 10, 3, 36, 32]);
  assert.equal(compare(d('2000-02-10'), d('2000-06-10'), d('2026-01-01')).grade, 1);
  assert.equal(compare(d('1999-04-02'), d('2000-04-01'), d('2026-01-01')).grade, 0);
  assert.equal(compare(d('2000-01-01'), d('2000-01-01'), d('2026-01-01')).older, null);
  assert.equal(formatISO(compare(d('1970-01-01'), d('2000-01-01'), d('2026-01-01')).double), '2029-12-31'); // 日数で2倍（うるう日の数で1日ずれる）
  assert.equal(compare(d('2000-01-01'), d('2030-01-01'), d('2026-01-01')).now.b, null);
});
test('建ぺい率・容積率', () => {
  assert.deepEqual(limits({ site: 120, ken: 60, yo: 200 }), { foot: 72, floor: 240, open: 48, stories: 200 / 60 });
  assert.equal(limits({ site: 100.33, ken: 60, yo: 100 }).foot, 60.19); // 上限なので切り捨て
  assert.equal(limits({ site: 115.7, ken: 50, yo: 100 }).floor, 115.7);
  const c = check({ site: 100, foot: 60, floor: 210, ken: 60, yo: 200 }); assert.deepEqual([c.ken, c.yo, c.footLeft, c.floorLeft], [60, 210, 0, -10]);
  assert.throws(() => check({ site: 100, foot: 101, floor: 100 }), /大きく/); assert.throws(() => limits({ site: 100, ken: 101, yo: 100 }), /建ぺい率/);
});
test('ポイント還元', () => {
  const r = once({ price: 10000, rate: 5 }); assert.deepEqual([r.paid, r.points, r.real], [10000, 500, 9500]); assert.ok(Math.abs(r.discount - equalOff(5)) < 1e-9);
  assert.equal(once({ price: 390, rate: 0.5, unit: 200 }).points, 1); assert.equal(once({ price: 1000, rate: 1.1 }).points, 11);
  assert.deepEqual((({ paid, points }) => [paid, points])(once({ price: 1000, rate: 1, off: 10 })), [900, 9]);
  assert.equal(yearly({ monthly: 50000, rate: 1.2, fee: 3300 }).net, 3900);
  const a = { rate: 0.5, fee: 0 }, b = { rate: 1.2, fee: 3300 }, m = breakeven(a, b); assert.equal(m, 39286);
  assert.ok(yearly({ monthly: m, ...b }).net >= yearly({ monthly: m, ...a }).net); assert.ok(yearly({ monthly: m - 300, ...b }).net < yearly({ monthly: m - 300, ...a }).net);
  assert.equal(breakeven({ rate: 1, fee: 0 }, { rate: 0.5, fee: 1000 }), null); assert.equal(breakeven(a, a), null);
});

test('バイト代：年つきの日付・タブ区切り・時半・休憩の書き足しを読む', () => {
  const read = (l) => parseShifts(l)[0];
  const s = (start, end, rest) => ({ start, end, rest, days: 1 });
  assert.deepEqual(read('2026/12/1 18:00-23:00'), s(1080, 1380, 0));
  assert.deepEqual(read('12/1\t18:00\t23:00\t60'), s(1080, 1380, 60));
  assert.deepEqual(read('9:00\t18:00\t1:00'), s(540, 1080, 60));
  assert.deepEqual(read('12月1日（火）17:00-22:00'), s(1020, 1320, 0));
  assert.deepEqual(read('18時-23時半'), s(1080, 1410, 0));
  assert.deepEqual(read('18:00〜23:00（休憩45分）'), s(1080, 1380, 45));
  assert.deepEqual(read('18:00-23:00 休憩なし'), s(1080, 1380, 0));
  assert.deepEqual(read('18:00-23:00 休憩:45分'), s(1080, 1380, 45));
  assert.deepEqual(read('18:00-23:00、60分'), s(1080, 1380, 60));
});
