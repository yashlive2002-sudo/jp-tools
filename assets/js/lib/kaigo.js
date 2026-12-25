// 介護休業給付金の目安。DOM に触らない純粋関数。日付は UTC のミリ秒。
// 出典（2026年12月に確認）: 厚労省「介護休業給付の内容及び支給申請手続について」（令和8年8月版 PL080801保06）https://www.mhlw.go.jp/content/11600000/001741883.pdf
import { monthlyDay, amount } from './ikuji.js';

const DAY = 86400000;
/** 休業開始時の賃金日額の上限・下限（賃金月額 546,600円・96,090円 ÷30。令和9年7月31日までの額。毎年8月1日に変わる）。 */
export const DAILY = { max: 18220, min: 3203 };
/** 同じ家族について受け取れる日数と回数。 */
export const MAX_DAYS = 93, MAX_TIMES = 3;

/** 1回の介護休業の最後の日（開始日から3か月を経過する日）。応当する日がない月は、その月の末日。 */
export function lastDay(start) {
  const t = monthlyDay(start, 3);
  return new Date(t).getUTCDate() === new Date(start).getUTCDate() ? t - DAY : t;
}

/**
 * monthly: 休む前6か月の平均の月給（賞与を除く）、start・end: 休む最初の日と最後の日、used: 同じ家族について今までに受け取った日数、
 * paid: 休んでいる間に会社から出る額（1か月あたり。1か月に満たない期間は日割り）
 */
export function kaigo({ monthly, start, end, used = 0, paid = 0 }) {
  if (!(monthly > 0 && monthly <= 1e8)) throw new Error('月給を1円以上、1億円以下で入れてください');
  if (!(paid >= 0 && paid <= 1e8)) throw new Error('会社から出る額は0円以上、1億円以下で入れてください');
  if (start === null || end === null) throw new Error('休む期間を選んでください');
  if (end < start) throw new Error('最後の日が、最初の日より前になっています');
  if (end > lastDay(start)) throw new Error('1回の介護休業で対象になるのは、3か月までです。最後の日を早めてください');
  if (!Number.isInteger(used) || used < 0 || used > MAX_DAYS) throw new Error(`受け取った日数は0〜${MAX_DAYS}の整数で入れてください`);
  const raw = Math.floor((monthly * 6) / 180), daily = Math.min(DAILY.max, Math.max(DAILY.min, raw));
  const periods = [];
  let left = MAX_DAYS - used;
  for (let i = 0; i < 3; i += 1) {
    const from = monthlyDay(start, i);
    if (from > end) break;
    const next = i === 2 ? Infinity : monthlyDay(start, i + 1), to = Math.min(end, next - DAY);
    // 休業が終わる日を含む期間は実際の日数、それ以外は30日
    const days = Math.min(left, to === end ? Math.round((to - from) / DAY) + 1 : 30);
    if (days <= 0) break;
    left -= days;
    const wage = Math.floor((paid * days) / 30), base = daily * days;
    const pay = wage * 100 >= base * 80 ? 0 : Math.min(amount(daily, days, 67), Math.floor((base * 80) / 100 - wage));
    periods.push({ from, to, days, wage, pay });
  }
  return { daily, capped: raw > DAILY.max, periods, days: periods.reduce((s, p) => s + p.days, 0), left, total: periods.reduce((s, p) => s + p.pay, 0), over: MAX_DAYS - used <= 0 };
}
