// 公的年金（日本年金機構）の支給日。DOM に触らない純粋関数。日付は dates.js と同じく UTC の時刻値。
// 決まり：偶数月の15日。15日が土日・祝日のときは、その直前の平日。前の月までの2か月分を支払う。
// 出典：日本年金機構 https://www.nenkin.go.jp/section/faq/jukyu/uketori/uketori/shiharaiduki/20140421-01.html
import { holidayName } from './holidays.js';
import { addDays } from './dates.js';

export const MONTHS = [2, 4, 6, 8, 10, 12];
// 祝日のデータは2027年まで。2028年2月は、15日にかかる祝日が法律にないので曜日だけで決まる。
export const FIRST = Date.UTC(2026, 0, 1);
export const LAST = Date.UTC(2028, 1, 15);

export function payDate(year, month) {
  if (!MONTHS.includes(month)) throw new Error('支給月は偶数月です');
  let t = Date.UTC(year, month - 1, 15);
  while (new Date(t).getUTCDay() % 6 === 0 || holidayName(t)) t = addDays(t, -1);
  return t;
}

/** その支給月に支払われる2か月。2月は、前の年の12月と1月。 */
export const covered = (month) => (month === 2 ? [12, 1] : [month - 2, month - 1]);

/** year年month月の支給の情報。 */
export const payment = (year, month) => ({ year, month, date: payDate(year, month), covers: covered(month), moved: new Date(payDate(year, month)).getUTCDate() !== 15 });

/** from の日以降の支給日を n 回分。データのある範囲まで。 */
export function nextPayments(from, n = 2) {
  if (!Number.isFinite(from)) throw new Error('日付を入れてください');
  if (from < FIRST || from > LAST) throw new Error('2026年1月1日から2028年2月15日までの日付を入れてください');
  const list = [];
  for (let y = new Date(from).getUTCFullYear(); list.length < n; y++) {
    for (const m of MONTHS) {
      const p = payment(y, m);
      if (p.date > LAST) return list;
      if (p.date >= from && list.length < n) list.push(p);
    }
  }
  return list;
}
