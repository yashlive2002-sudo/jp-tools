// 育児休業給付金と出生後休業支援給付金の目安。DOM に触らない純粋関数。日付は UTC のミリ秒。
//
// 出典（2026年12月に確認）:
// - 厚労省「育児休業等給付の内容と支給申請手続」（2026年8月1日改訂版）
//   https://www.mhlw.go.jp/content/11600000/001461102.pdf
// - 厚労省「Q&A～育児休業等給付～」（令和8年8月版）
//   https://www.mhlw.go.jp/content/11600000/001551858.pdf
import { addMonths } from './yukyu.js';

const DAY = 86400000;

/** 休業開始時賃金日額の上限・下限（令和9年7月31日までの額）。 */
export const DAILY_MAX = 16540;
export const DAILY_MIN = 3203;

/** 休む期間の選び方。 */
export const LENGTHS = { w2: '2週間', m1: '1か月', m3: '3か月', m6: '6か月', y1: '子が1歳になる前まで', y15: '延長して1歳6か月になる前まで', y2: '延長して2歳になる前まで' };
// 誕生日から数えて何か月後の前々日までか（「○歳○か月に達する日の前日」まで。達する日は応当日の前日）
const UNTIL = { y1: 12, y15: 18, y2: 24 };

/** 開始日から n か月後の応当日。応当日がない月は、その月の末日（厚労省の手引きの支給単位期間の数え方）。 */
export function monthlyDay(start, n) {
  const d = new Date(start);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + n;
  return Math.min(Date.UTC(y, m, d.getUTCDate()), Date.UTC(y, m + 1, 0));
}

/** 賃金日額。6か月の賃金（賞与を除く）÷180 を上限・下限の範囲にする。 */
export function wageDaily(monthly) {
  return Math.min(DAILY_MAX, Math.max(DAILY_MIN, Math.floor((monthly * 6) / 180)));
}

/** 賃金日額×日数×率（%）。1円未満は切り捨て。 */
export const amount = (daily, days, rate) => Math.floor((daily * days * rate) / 100);

/** 育休の開始日。母親は産後休業（8週間）の後なので、出生日から起算して58日目。 */
export const startDate = (birth, who) => birth + (who === 'mother' ? 57 * DAY : 0);

/** 育休の最後の日。1歳まで取る場合は1歳の誕生日の前々日。延長（1歳6か月・2歳）も同じ数え方。 */
export function endDate(birth, who, length) {
  const start = startDate(birth, who);
  if (length === 'w2') return start + 13 * DAY;
  if (UNTIL[length]) return addMonths(birth, UNTIL[length]) - 2 * DAY;
  const months = { m1: 1, m3: 3, m6: 6 }[length];
  if (!months) throw new Error('休む期間を選んでください');
  return addMonths(start, months) - DAY;
}

/**
 * @param {object} p
 * @param {number} p.monthly 休業前の月給（総支給・賞与を除く）
 * @param {number} p.birth 出産日
 * @param {'mother'|'father'} p.who
 * @param {keyof LENGTHS} p.length
 * @param {boolean} [p.support] 出生後休業支援給付金の条件を満たすか
 */
export function ikujiPlan({ monthly, birth, who, length, support = true }) {
  if (!Number.isFinite(monthly) || monthly <= 0) throw new Error('月給を入れてください');
  if (!Number.isFinite(birth)) throw new Error('出産日（予定日）を入れてください');
  if (birth < Date.UTC(2025, 3, 1) || birth > Date.UTC(2035, 11, 31)) throw new Error('出産日は2025年4月1日から2035年の間で入れてください');
  const daily = wageDaily(monthly);
  const start = startDate(birth, who);
  const end = endDate(birth, who, length);
  // 支給単位期間（開始日から1か月ごと）。最後だけ実際の日数、ほかは30日。
  const periods = [];
  let used = 0;
  for (let n = 0; ; n += 1) {
    const from = monthlyDay(start, n);
    if (from > end) break;
    const next = monthlyDay(start, n + 1);
    const last = next > end;
    const to = last ? end : next - DAY;
    const days = last ? Math.round((to - from) / DAY) + 1 : 30;
    // 67% は通算180日まで。181日目からは50%。
    const high = Math.max(0, Math.min(days, 180 - used));
    used += days;
    periods.push({ from, to, days, high, pay: amount(daily, high, 67) + amount(daily, days - high, 50) });
  }
  const supportDays = support ? Math.min(28, periods.reduce((s, p) => s + p.days, 0)) : 0;
  const supportPay = amount(daily, supportDays, 13);
  const benefit = periods.reduce((s, p) => s + p.pay, 0);
  return {
    daily,
    start,
    end,
    periods,
    month67: amount(daily, 30, 67),
    month50: amount(daily, 30, 50),
    supportDays,
    supportPay,
    benefit,
    total: benefit + supportPay,
    capped: Math.floor((monthly * 6) / 180) > DAILY_MAX,
  };
}
