// 勤続年数・在籍期間（○年○か月○日）。DOM に触らない純粋関数。
import { parseISODate } from './dates.js';
const DAY = 86400000;
const last = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
/** 開始日から n か月後の同じ日。その日がない月は、月末の翌日（民法143条の「月の末日に満了」と同じ区切り）。 */
function addMonths(iso, n) {
  const [y, m, d] = iso.split('-').map(Number), t = (y * 12) + (m - 1) + n, yy = Math.floor(t / 12), mm = t % 12;
  return d > last(yy, mm) ? Date.UTC(yy, mm + 1, 1) : Date.UTC(yy, mm, d);
}
/** 入社日と退職日（どちらも含めて数える）。 */
export function period(start, end) {
  if (!parseISODate(start) || !parseISODate(end)) throw new Error('日付を入れてください');
  if (end < start) throw new Error('終わりの日は、始まりの日より後にしてください');
  const next = Date.parse(`${end}T00:00:00Z`) + DAY; // 終わりの日も1日と数えるので、翌日までの長さ
  const [y1, m1] = start.split('-').map(Number), e = new Date(next);
  let months = (e.getUTCFullYear() - y1) * 12 + e.getUTCMonth() - (m1 - 1);
  if (addMonths(start, months) > next) months--;
  return { years: Math.floor(months / 12), months: months % 12, days: Math.round((next - addMonths(start, months)) / DAY), total: Math.round((next - Date.parse(`${start}T00:00:00Z`)) / DAY), totalMonths: months };
}
/** いくつかの期間の合計。日は30日で1か月に繰り上げる。 */
export function sum(list) {
  if (!list.length) throw new Error('期間を1つ以上入れてください');
  const days = list.reduce((a, p) => a + p.days, 0), months = list.reduce((a, p) => a + p.totalMonths, 0) + Math.floor(days / 30);
  return { years: Math.floor(months / 12), months: months % 12, days: days % 30, total: list.reduce((a, p) => a + p.total, 0), totalMonths: months };
}
/** 端数の扱い。退職所得控除は1年未満を切り上げる。 */
export const ceilYears = (p) => p.years + (p.months || p.days ? 1 : 0);
/** 勤続 n 年になる日（入社日の n 年後の同じ日）。 */
export const anniversary = (start, n) => new Date(addMonths(start, n * 12)).toISOString().slice(0, 10);
/** 勤続 n 年がそろう日（この日まで在籍すると n 年ちょうど。入社日も1日と数えるので、n 年後の同じ日の前日）。 */
export const completes = (start, n) => new Date(addMonths(start, n * 12) - DAY).toISOString().slice(0, 10);
