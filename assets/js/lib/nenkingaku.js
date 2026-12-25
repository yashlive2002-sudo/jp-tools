// 65歳からの年金額の目安（老齢基礎年金＋老齢厚生年金の報酬比例部分）。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認。令和8年4月分からの額）: 日本年金機構「老齢基礎年金の受給要件・支給開始時期・年金額」「老齢厚生年金の…」「報酬比例部分」
// - 基礎年金 ＝ 847,300円 ×（納付月数 ＋ 全額免除月数×4/8）÷ 480（免除は2009年4月以後の分）
// - 報酬比例 ＝ 平均標準報酬月額×7.125/1000×2003年3月以前の月数 ＋ 平均標準報酬額×5.481/1000×2003年4月以後の月数
// 再評価率・経過的加算・加給年金は入れていない（今の賃金の水準で働いたとした目安）。
import { KISO_FULL_R8 } from './nenkin.js';

export const FULL_MONTHS = 480;
/** 標準報酬月額の上限と、標準賞与額の1回あたりの上限。 */
export const PAY_CAP = 650000;
export const BONUS_CAP = 1500000;

const rng = (v, lo, hi, name) => { if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`${name}は${lo.toLocaleString('ja-JP')}〜${hi.toLocaleString('ja-JP')}の数字で入れてください`); };

/** 年数は小数でもよい（月に直して四捨五入）。pay は平均の月給、bonus は年間のボーナス、times は年の回数。 */
export function pension({ paidYears, exemptYears = 0, koseiYears = 0, pay = 0, bonus = 0, times = 2, oldYears = 0, oldPay = 0 }) {
  rng(paidYears, 0, 40, '年金に入った年数'); rng(exemptYears, 0, 40, '免除の年数'); rng(koseiYears, 0, 54, '会社員の年数'); rng(oldYears, 0, 54, '2003年3月以前の年数');
  rng(pay, 0, 1e8, '月給'); rng(bonus, 0, 1e9, 'ボーナス'); rng(oldPay, 0, 1e8, '2003年3月以前の月給');
  const m = (y) => Math.round(y * 12);
  const paid = m(paidYears), exempt = m(exemptYears);
  if (paid + exempt > FULL_MONTHS) throw new Error('入った年数と免除の年数は、合わせて40年までで入れてください');
  const kiso = Math.round((KISO_FULL_R8 * (paid + exempt / 2)) / FULL_MONTHS);
  const cappedPay = Math.min(pay, PAY_CAP), cappedBonus = Math.min(bonus, BONUS_CAP * times);
  const average = cappedPay + cappedBonus / 12;
  const now = (average * 5.481 * m(koseiYears)) / 1000, before = (Math.min(oldPay, PAY_CAP) * 7.125 * m(oldYears)) / 1000;
  const kosei = Math.round(now + before);
  // 受け取るには、納付・免除・会社員の期間が合わせて10年必要（会社員の期間は納付に含めて入力してもらう）
  const eligible = Math.max(paid + exempt, m(koseiYears) + m(oldYears)) >= 120;
  return { kiso, kosei, annual: kiso + kosei, monthly: Math.round((kiso + kosei) / 12), average, capped: pay > PAY_CAP || bonus > BONUS_CAP * times || (oldYears > 0 && oldPay > PAY_CAP), eligible };
}
