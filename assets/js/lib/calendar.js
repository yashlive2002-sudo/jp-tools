// カレンダーと連休。DOM に触らない純粋関数。日付は UTC のミリ秒。
// 祝日は holidays.js（内閣府の一覧と国立天文台の暦要項で確認した2026・2027年分）を使う。
import { addDays, weekday, WEEKDAYS } from './dates.js';
import { holidayName, HOLIDAY_YEARS } from './holidays.js';

export const YEAR_MIN = 1900, YEAR_MAX = 2100;

const checkYear = (y) => { if (!Number.isInteger(y) || y < YEAR_MIN || y > YEAR_MAX) throw new Error(`年は${YEAR_MIN}〜${YEAR_MAX}年の整数で入れてください`); };
const dow = (t) => new Date(t).getUTCDay();

export const hasHolidays = (y) => y >= HOLIDAY_YEARS.from && y <= HOLIDAY_YEARS.to;

/** 1か月分を週ごとに分ける。空きは null。monday が true なら月曜始まり。 */
export function monthGrid(year, month, monday = false) {
  checkYear(year);
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error('月は1〜12で入れてください');
  const first = Date.UTC(year, month - 1, 1), len = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Array((dow(first) + (monday ? 6 : 0)) % 7).fill(null);
  for (let d = 1; d <= len; d += 1) {
    const t = Date.UTC(year, month - 1, d);
    cells.push({ day: d, dow: dow(t), holiday: holidayName(t) });
  }
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** 毎年の同じ月日の曜日。2月29日は、うるう年だけ返す。 */
export function weekdayByYear(month, day, from, count) {
  checkYear(from);
  const max = new Date(Date.UTC(2000, month, 0)).getUTCDate();
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > max) throw new Error('月日を確認してください');
  const out = [];
  for (let y = from; out.length < count && y <= YEAR_MAX; y += 1) {
    const t = Date.UTC(y, month - 1, day);
    if (new Date(t).getUTCMonth() === month - 1) out.push({ year: y, weekday: WEEKDAYS[dow(t)], holiday: holidayName(t) });
  }
  return out;
}

const isOff = (t) => [0, 6].includes(dow(t)) || holidayName(t) !== null;

/** その年の3日以上の連休（土日・祝日だけで数える）。 */
export function renkyu(year) {
  if (!hasHolidays(year)) throw new Error('この年の祝日のデータがありません');
  const out = [], end = Date.UTC(year, 11, 31);
  for (let t = Date.UTC(year, 0, 1); t <= end; t = addDays(t, 1)) {
    if (!isOff(t)) continue;
    const from = t;
    while (t <= end && isOff(t)) t = addDays(t, 1);
    const days = Math.round((t - from) / 86400000);
    if (days >= 3) out.push({ from, to: addDays(t, -1), days });
  }
  return out;
}

/** 平日を1日だけ休むと4日以上の連休になる日。 */
export function bridge(year) {
  if (!hasHolidays(year)) throw new Error('この年の祝日のデータがありません');
  const out = [], start = Date.UTC(year, 0, 1), end = Date.UTC(year, 11, 31);
  for (let t = addDays(start, 1); t < end; t = addDays(t, 1)) {
    // 前後の両方が休みの平日だけを数える（連休の前後に1日足すだけの日は出さない）
    if (isOff(t) || !isOff(addDays(t, -1)) || !isOff(addDays(t, 1))) continue;
    let a = addDays(t, -1), b = addDays(t, 1);
    while (a > start && isOff(addDays(a, -1))) a = addDays(a, -1);
    while (b < end && isOff(addDays(b, 1))) b = addDays(b, 1);
    out.push({ day: t, from: a, to: b, days: Math.round((b - a) / 86400000) + 1 });
  }
  return out;
}

export const md = (t) => { const d = new Date(t); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${weekday(t)}）`; };

/** today（UTC のミリ秒）以降に終わる3日以上の連休を近い順に。until は始まるまでの日数（連休中は0）。 */
export function nextRenkyu(today, count = 3) {
  const out = [];
  for (let y = HOLIDAY_YEARS.from; y <= HOLIDAY_YEARS.to && out.length < count; y += 1) {
    for (const r of renkyu(y)) {
      if (r.to < today || out.length >= count) continue;
      out.push({ ...r, until: Math.max(0, Math.round((r.from - today) / 86400000)) });
    }
  }
  return out;
}
