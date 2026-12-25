// 再就職手当と就業促進定着手当の目安。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）:
// - 厚労省 Q&A の Q39・Q40（要件、残日数3分の1以上で60%・3分の2以上で70%）
//   https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000139508.html
// - 厚労省「再就職手当を受給した皆さまへ」LL080801保03（令和8年8月1日からの上限、定着手当の式）
//   https://www.mhlw.go.jp/content/11600000/001734008.pdf
// 上限は毎年8月1日に変わる。shitsugyo.js と同時に CAP を更新する。
import { AGE_BANDS, WAGE_MIN, ageBand, benefitDaily, wageDaily, MAX_MONTHLY } from './shitsugyo.js';

/** 再就職手当・定着手当の計算に使う基本手当日額の上限。 */
export const CAP = { under60: 6745, u65: 5454 };
/** 選べる所定給付日数。 */
export const TOTAL_DAYS = [90, 120, 150, 180, 210, 240, 270, 300, 330, 360];
/** 定着手当の6か月の日数（暦の6か月は181〜184日）。 */
export const HALF_YEAR = 182;

/** 率ごとに必要な残り日数。 */
export const need = (total) => ({ r60: Math.ceil(total / 3), r70: Math.ceil((total * 2) / 3) });
export const rateOf = (total, left) => (left * 3 >= total * 2 ? 70 : left * 3 >= total ? 60 : 0);

const money = (v, name) => { if (!(Number.isInteger(v) && v > 0 && v <= MAX_MONTHLY)) throw new Error(`${name}を入れてください（1,000万円まで）`); };

/**
 * @param {object} p
 * @param {number} p.monthly 退職前6か月の月給の平均（賞与を除く総支給）
 * @param {number} p.age 離職したときの年齢
 * @param {number} p.total 所定給付日数
 * @param {number} p.left 就職日の前日までの認定を受けたあとの残り日数
 * @param {number|null} [p.next] 新しい仕事の月給（賞与を除く総支給）。入れると定着手当も出す
 */
export function saishushoku({ monthly, age, total, left, next = null }) {
  money(monthly, '退職前の月給');
  const band = ageBand(age);
  if (band === 'o65') throw new Error('65歳以上で離職した人は一時金（高年齢求職者給付金）になり、再就職手当はありません');
  if (!TOTAL_DAYS.includes(total)) throw new Error('給付日数を選んでください');
  if (!(Number.isInteger(left) && left >= 0 && left <= total)) throw new Error(`残りの日数は0〜${total}の整数で入れてください`);
  const wage = wageDaily(monthly), full = benefitDaily(wage, band);
  const daily = Math.min(full, band === 'u65' ? CAP.u65 : CAP.under60);
  const rate = rateOf(total, left);
  const pay = Math.floor((daily * left * rate) / 100);
  let settle = null;
  if (next !== null) {
    money(next, '新しい月給');
    const fit = (w) => Math.min(Math.max(w, WAGE_MIN), AGE_BANDS[band].wageMax);
    const drop = fit(wage) - fit(wageDaily(next));
    const max = Math.floor((daily * left * 20) / 100);
    settle = rate && drop > 0 ? { drop, max, pay: Math.min(drop * HALF_YEAR, max) } : { drop: Math.max(0, drop), max, pay: 0 };
  }
  return { wage, full, daily, capped: daily < full, rate, pay, rest: full * left, need: need(total), settle };
}
