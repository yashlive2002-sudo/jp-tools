import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toWareki, toSeireki, erasOfYear } from '../assets/js/lib/wareki.js';
import { parseISODate, daysBetween, addDays, formatISO, weekday, age, kazoeAge, eto, elementaryEntryYear } from '../assets/js/lib/dates.js';
import { countText, genkoPages } from '../assets/js/lib/mojisu.js';
import { HOLIDAYS, HOLIDAY_YEARS, holidaysByRule, holidayName, countBusinessDays, addBusinessDays, isBusinessDay, closedReason } from '../assets/js/lib/holidays.js';
import { splitRoundUp, splitOrganizerPaysRest, splitWeighted } from '../assets/js/lib/warikan.js';

test('和暦: 改元日の前後', () => {
  assert.equal(toWareki(2019, 4, 30).label, '平成31年4月30日');
  assert.equal(toWareki(2019, 5, 1).label, '令和元年5月1日');
  assert.equal(toWareki(1989, 1, 7).label, '昭和64年1月7日');
  assert.equal(toWareki(1989, 1, 8).label, '平成元年1月8日');
  assert.equal(toWareki(1926, 12, 25).label, '昭和元年12月25日');
  assert.equal(toWareki(1912, 7, 30).label, '大正元年7月30日');
  assert.equal(toWareki(2026, 12, 11).label, '令和8年12月11日');
  assert.equal(toWareki(1867, 12, 31), null);
  assert.equal(toWareki(2023, 2, 29), null);
});

test('和暦: 年だけの変換', () => {
  assert.deepEqual(erasOfYear(1989).map((e) => e.label), ['昭和64年', '平成元年']);
  assert.deepEqual(erasOfYear(2000).map((e) => e.label), ['平成12年']);
  assert.deepEqual(toSeireki('令和', 8), { year: 2026 });
  assert.deepEqual(toSeireki('昭和', 64, 1, 7), { year: 1989, month: 1, day: 7 });
  assert.equal(toSeireki('昭和', 64, 1, 8), null);
  assert.equal(toSeireki('平成', 32), null);
});

test('日付計算', () => {
  const a = parseISODate('2026-01-01'), b = parseISODate('2026-12-31');
  assert.equal(daysBetween(a, b), 364);
  assert.equal(daysBetween(a, b, true), 365);
  assert.equal(formatISO(addDays(a, 100)), '2026-04-11');
  assert.equal(weekday(parseISODate('2026-12-11')), '金');
  assert.equal(parseISODate('2026-02-30'), null);
});

test('年齢・干支・学年', () => {
  const b = parseISODate('2000-04-02');
  assert.equal(age(b, parseISODate('2026-04-01')), 25);
  assert.equal(age(b, parseISODate('2026-04-02')), 26);
  assert.equal(kazoeAge(b, parseISODate('2026-01-01')), 27);
  assert.equal(eto(2026).kanshi, '丙午');
  assert.equal(eto(1984).kanshi, '甲子');
  assert.equal(elementaryEntryYear(parseISODate('2019-04-01')), 2025);
  assert.equal(elementaryEntryYear(parseISODate('2019-04-02')), 2026);
});

test('文字数', () => {
  const r = countText('あいう えお\n👨‍👩‍👧');
  assert.equal(r.total, 8);
  assert.equal(r.withoutNewlines, 7);
  assert.equal(r.withoutSpaces, 6);
  assert.equal(r.lines, 2);
  assert.equal(genkoPages('あ'.repeat(400)), 1);
  assert.equal(genkoPages('あ'.repeat(401)), 2);
  assert.equal(genkoPages(''), 0);
});

test('割り勘', () => {
  assert.deepEqual(splitRoundUp(10000, 3, 100), { each: 3400, collected: 10200, surplus: 200 });
  assert.deepEqual(splitOrganizerPaysRest(10000, 3, 100), { each: 3300, organizer: 3400 });
  const w = splitWeighted(20000, [{ count: 2, weight: 2 }, { count: 4, weight: 1 }], 100);
  assert.equal(w.rows[0].each, 5000);
  assert.equal(w.rows[1].each, 2500);
  assert.equal(w.surplus, 0);
  assert.throws(() => splitRoundUp(1000, 0));
});

test('祝日: データが祝日法のルール（振替休日・国民の休日）と一致する', () => {
  for (let y = HOLIDAY_YEARS.from; y <= HOLIDAY_YEARS.to; y++) {
    const fromData = Object.fromEntries(Object.entries(HOLIDAYS).filter(([k]) => k.startsWith(`${y}-`)));
    assert.deepEqual(holidaysByRule(y), fromData, `${y}年`);
  }
  assert.equal(Object.keys(HOLIDAYS).filter((k) => k.startsWith('2026')).length, 18);
  assert.equal(Object.keys(HOLIDAYS).filter((k) => k.startsWith('2027')).length, 17);
  // 2026年: 憲法記念日が日曜 → 5/4・5/5 が祝日なので振替は 5/6（水）
  assert.equal(holidayName(parseISODate('2026-05-06')), '休日（振替休日）');
  // 2026年: 敬老の日(9/21)と秋分の日(9/23)に挟まれた 9/22 は国民の休日
  assert.equal(holidayName(parseISODate('2026-09-22')), '休日（国民の休日）');
  // 2027年: 春分の日(3/21)が日曜 → 3/22 が振替休日
  assert.equal(holidayName(parseISODate('2027-03-22')), '休日（振替休日）');
  assert.equal(holidayName(parseISODate('2026-12-14')), null);
  assert.equal(holidaysByRule(2028), null);
});

test('営業日の数え方', () => {
  const p = parseISODate;
  // 2026年5月: 31日のうち土日10日・祝日平日4日（4/29は4月。5/4,5/5,5/6 と 5/3は日曜）
  const may = countBusinessDays(p('2026-05-01'), p('2026-05-31'));
  assert.equal(may.calendar, 31);
  assert.equal(may.business, 18);
  assert.equal(may.outOfRange, false);
  // 土曜を営業日にする
  assert.equal(countBusinessDays(p('2026-05-01'), p('2026-05-31'), { saturday: false }).business, 23);
  // 祝日を数えない（土日だけ休み）
  assert.equal(countBusinessDays(p('2026-05-01'), p('2026-05-31'), { holidays: false }).business, 21);
  // 開始日を含めない
  assert.equal(countBusinessDays(p('2026-12-14'), p('2026-12-18'), { includeStart: false }).business, 4);
  // 逆順でも同じ
  assert.equal(countBusinessDays(p('2026-12-18'), p('2026-12-14')).business, 5);
  // 年末年始（12/29〜1/3）を休みにする
  const ny = countBusinessDays(p('2026-12-28'), p('2027-01-05'), { nenmatsu: true });
  assert.equal(ny.business, 3); // 12/28(月), 1/4(月), 1/5(火)
  assert.equal(countBusinessDays(p('2026-12-28'), p('2027-01-05')).business, 6);
  // データのない年
  assert.equal(countBusinessDays(p('2027-12-30'), p('2028-01-05')).outOfRange, true);
  assert.equal(countBusinessDays(p('2027-12-30'), p('2028-01-05'), { holidays: false }).outOfRange, false);
});

test('○営業日後・前', () => {
  const p = parseISODate, f = (r) => formatISO(r.date);
  // 2026/5/1(金) の1営業日後は、土日・5/4〜5/6を飛ばして 5/7(木)
  assert.equal(f(addBusinessDays(p('2026-05-01'), 1)), '2026-05-07');
  assert.equal(f(addBusinessDays(p('2026-05-07'), -1)), '2026-05-01');
  // 2026/9/18(金) の1営業日後は、シルバーウィーク(9/19〜9/23)明けの 9/24(木)
  assert.equal(f(addBusinessDays(p('2026-09-18'), 1)), '2026-09-24');
  assert.equal(f(addBusinessDays(p('2026-12-14'), 10)), '2026-12-28');
  assert.equal(f(addBusinessDays(p('2026-12-25'), 3, { nenmatsu: true })), '2027-01-05'); // 12/28, 1/4, 1/5
  // 0営業日: 休みなら次の営業日
  assert.equal(f(addBusinessDays(p('2026-05-03'), 0)), '2026-05-07');
  assert.equal(f(addBusinessDays(p('2026-12-14'), 0)), '2026-12-14');
  assert.equal(isBusinessDay(p('2026-12-12')), false);
  assert.equal(isBusinessDay(p('2026-12-12'), { saturday: false }), true);
  assert.equal(closedReason(p('2026-05-03')), '憲法記念日');
  assert.equal(addBusinessDays(p('2027-12-20'), 20).outOfRange, true);
  assert.throws(() => addBusinessDays(p('2026-12-14'), 1.5));
});
