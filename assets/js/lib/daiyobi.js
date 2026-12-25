// 「第2・第4火曜日」のような、毎月の決まった曜日の日付。DOM に触らない純粋関数。
import { holidayName } from './holidays.js';

export const DOW = ['日', '月', '火', '水', '木', '金', '土'];
const DAY = 86400000;
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
function month(y, m) {
  if (!Number.isInteger(y) || y < 1900 || y > 2100) throw new Error('年は1900〜2100年の整数で入れてください');
  if (!Number.isInteger(m) || m < 1 || m > 12) throw new Error('月は1〜12で入れてください');
}
/** その月の第 nth の曜日（dow: 0=日）の日。nth が 'last' なら最後。第5がない月は null。 */
export function nthDay(y, m, nth, dow) {
  month(y, m);
  if (!Number.isInteger(dow) || dow < 0 || dow > 6) throw new Error('曜日を選んでください');
  const first = 1 + ((dow - new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 7) % 7), end = lastDay(y, m);
  if (nth === 'last') return first + 7 * Math.floor((end - first) / 7);
  if (!Number.isInteger(nth) || nth < 1 || nth > 5) throw new Error('第1〜第5か、最後を選んでください');
  const d = first + 7 * (nth - 1);
  return d <= end ? d : null;
}
/** from の月から count か月分の一覧。 */
export function list({ year, month: m, count = 12, nths, dow }) {
  month(year, m);
  if (!nths.length) throw new Error('第何週かを1つ以上選んでください');
  return Array.from({ length: count }, (_, i) => {
    const y = year + Math.floor((m - 1 + i) / 12), mm = ((m - 1 + i) % 12) + 1;
    const days = [...new Set(nths.map((k) => nthDay(y, mm, k, dow)).filter(Boolean))].sort((a, b) => a - b);
    return { year: y, month: mm, days: days.map((day) => ({ day, holiday: holidayName(Date.UTC(y, mm - 1, day)) })) };
  });
}
/** 日付が、その月の第何の何曜日か。 */
export function which(t) {
  const d = new Date(t), day = d.getUTCDate();
  return { nth: Math.ceil(day / 7), dow: d.getUTCDay(), last: new Date(t + 7 * DAY).getUTCMonth() !== d.getUTCMonth() };
}
