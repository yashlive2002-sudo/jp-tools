// 2人の年齢差・学年差。DOM に触らない純粋関数。日付は dates.js と同じ UTC の0時（ミリ秒）。
import { age, addDays, daysBetween, elementaryEntryYear } from './dates.js';

/** a から b まで（a ≦ b）を○年○か月○日で表す。 */
export function span(a, b) {
  const s = new Date(a), e = new Date(b);
  let m = (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + e.getUTCMonth() - s.getUTCMonth();
  // 同じ日がない月は、その月の末日とみなす
  const at = (n) => { const y = s.getUTCFullYear(), k = s.getUTCMonth() + n; const last = new Date(Date.UTC(y, k + 1, 0)).getUTCDate(); return Date.UTC(y, k, Math.min(s.getUTCDate(), last)); };
  if (at(m) > b) m -= 1;
  return { years: Math.floor(m / 12), months: m % 12, days: daysBetween(at(m), b) };
}

/** 誕生日 birth から n 歳になる日（2月29日生まれは、うるう年でない年は3月1日とする。age() と同じ）。 */
export const birthday = (birth, n) => { const d = new Date(birth); return Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate()); };

/** 2人の比較。older・younger は 'a'・'b'（同じ日なら null）。 */
export function compare(a, b, on) {
  const older = a === b ? null : a < b ? 'a' : 'b', first = Math.min(a, b), last = Math.max(a, b), days = daysBetween(first, last);
  const ages = (t) => ({ a: t < a ? null : age(a, t), b: t < b ? null : age(b, t) });
  const marks = [1, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => birthday(last, n)).filter((t) => t > on).slice(0, 6);
  return {
    older, total: days, ...span(first, last), grade: elementaryEntryYear(last) - elementaryEntryYear(first),
    now: ages(on), double: older ? addDays(last, days) : null, future: marks.map((t) => ({ t, ...ages(t) })),
  };
}
