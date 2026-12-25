// 当番表。DOM に触らない純粋関数。
import { addDays, weekday } from './dates.js';
import { holidayName } from './holidays.js';
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/**
 * k回目（0から）の割り当て。duties[j] の担当者の番号を返す。
 * 名簿の順に d 人ずつ使い、名簿と係の組み合わせが1周するたびに係を1つずらす。
 * n*d/gcd 回で、全員が全部の係を同じ回数ずつ受け持つ。
 */
export function assign(k, n, d) {
  const lap = Math.floor(k / (n / gcd(n, d))), out = [];
  for (let j = 0; j < d; j++) out[(j + lap) % d] = (k * d + j) % n;
  return out;
}
/** 全員が全部の係を同じ回数ずつ受け持つまでの回数。 */
export const fullCycle = (n, d) => (n / gcd(n, d)) * d;
const md = (t) => { const x = new Date(t); return `${x.getUTCMonth() + 1}/${x.getUTCDate()}`; };
/** unit: week（1週間ごと）/ day（毎日）/ weekday（土日と祝日を除く毎日）。start は dates.js の日付。 */
export function touban({ names, duties, start, unit, count }) {
  if (names.length < 1 || names.length > 60) throw new Error('名前は1〜60人で入れてください');
  if (duties.length < 1 || duties.length > 8) throw new Error('係は1〜8個で入れてください');
  if (!Number.isInteger(count) || count < 1 || count > 60) throw new Error('回数は1〜60で入れてください');
  const rows = []; let t = start;
  while (rows.length < count) {
    if (unit === 'weekday' && (['土', '日'].includes(weekday(t)) || holidayName(t))) { t = addDays(t, 1); continue; }
    const who = assign(rows.length, names.length, duties.length).map((i) => names[i]);
    rows.push({ label: unit === 'week' ? `${md(t)}〜${md(addDays(t, 6))}` : `${md(t)}（${weekday(t)}）`, who, end: unit === 'week' ? addDays(t, 6) : t });
    t = addDays(t, unit === 'week' ? 7 : 1);
  }
  return rows;
}
