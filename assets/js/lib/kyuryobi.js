// 給料日・支払日。DOM に触らない純粋関数。日付は UTC 0時のミリ秒、month は1〜12。
import { addDays } from './dates.js';
import { isBusinessDay, parseClosedDays, closedReason } from './holidays.js';
// 銀行の休み：土日・祝日と、12月31日〜1月3日
const BANK = { custom: parseClosedDays('12/31〜1/3 銀行の休み') };
export const bankReason = (t) => closedReason(t, BANK);
/** その月の day 日。31日など、ない日は月末。 */
export const dayIn = (year, month, day) => Date.UTC(year, month - 1, Math.min(day, new Date(Date.UTC(year, month, 0)).getUTCDate()));
/** shift: 'before'（前の営業日）/'after'（次の営業日）/'none'。 */
export function payday(year, month, day, shift = 'before') {
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error('支払日は1〜31で入れてください');
  const base = dayIn(year, month, day); let t = base;
  if (shift !== 'none') while (!isBusinessDay(t, BANK)) t = addDays(t, shift === 'after' ? 1 : -1);
  return { base, date: t, moved: t !== base, reason: bankReason(base) };
}
/** 支払いの対象の期間。close：締め日（31は月末）、lag：締めの月の何か月後に払うか。 */
export function period(year, month, close, lag) {
  if (!Number.isInteger(close) || close < 1 || close > 31) throw new Error('締め日は1〜31で入れてください');
  const m = new Date(Date.UTC(year, month - 1 - lag, 1)), y = m.getUTCFullYear(), k = m.getUTCMonth() + 1, prev = new Date(Date.UTC(y, k - 2, 1));
  return { from: addDays(dayIn(prev.getUTCFullYear(), prev.getUTCMonth() + 1, close), 1), to: dayIn(y, k, close) };
}
/** from 以後の支払日を、until（年月日）まで順に n 回。months を渡すと、その月だけ。 */
export function schedule({ from, until, day, shift, close = 31, lag = 0, n = 12, months = null }) {
  // 前の月の月末払いなどが、休日で今月にずれ込むことがあるので、1か月前から調べる
  const out = [], d = new Date(from), p0 = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)); let y = p0.getUTCFullYear(), m = p0.getUTCMonth() + 1;
  for (; out.length < n && Date.UTC(y, m - 1, 1) <= until; m === 12 ? (y++, m = 1) : m++) {
    if (months && !months.includes(m)) continue;
    const p = payday(y, m, day, shift);
    if (p.date >= from) out.push({ year: y, month: m, ...p, ...period(y, m, close, lag) });
  }
  return out;
}
