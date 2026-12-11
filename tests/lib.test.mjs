import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toWareki, toSeireki, erasOfYear } from '../assets/js/lib/wareki.js';
import { parseISODate, daysBetween, addDays, formatISO, weekday, age, kazoeAge, eto, elementaryEntryYear } from '../assets/js/lib/dates.js';
import { countText, genkoPages } from '../assets/js/lib/mojisu.js';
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
