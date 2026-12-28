// 脱退一時金（日本を出国した外国籍の人が受け取る、国民年金・厚生年金の一時金）の目安。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 日本年金機構「脱退一時金の制度」「国民年金の脱退一時金額」（2026年4月1日更新）、脱退一時金請求書の注意事項、
// 国税庁「退職所得の選択課税の記載例」。最後に保険料を納めた月・最終月が2021年4月以降の人だけを扱う。
import { incomeTax } from './shotokuzei.js';
import { PAY_CAP, BONUS_CAP } from './nenkingaku.js';

/** 年度ごとの国民年金の保険料（月額）。公式の表の「6〜12月未満」の額は、この半分×6。 */
export const HOKENRYO = { 2026: 17920, 2025: 17510, 2024: 16980, 2023: 16520, 2022: 16590, 2021: 16610 };
/** 計算に使う数。6か月ごとに区切り、60が上限。6か月未満は0（受け取れない）。 */
export const unit = (months) => Math.min(60, Math.floor(months / 6) * 6);
/** 厚生年金の支給率を10倍した整数。保険料率18.3%の半分×計算に使う数を、小数第1位に四捨五入したもの。 */
export const rate10 = (months) => Math.round((915 * unit(months)) / 1000);

export const kokumin = (months, year) => (HOKENRYO[year] / 2) * unit(months);

export function dattai({ koseiMonths = 0, pay = 0, bonus = 0, kokuMonths = 0, year = 2026 }) {
  for (const [v, n] of [[koseiMonths, '厚生年金の月数'], [kokuMonths, '国民年金の月数']]) if (!Number.isInteger(v) || v < 0 || v > 600) throw new Error(`${n}は0〜600の整数で入れてください`);
  if (!HOKENRYO[year]) throw new Error('最後に納めた年度を選んでください');
  if (koseiMonths > 0) {
    if (!Number.isFinite(pay) || pay < 0 || pay > 1e8) throw new Error('平均の月給を0〜100,000,000の数字で入れてください');
    if (!Number.isFinite(bonus) || bonus < 0 || bonus > 1e9) throw new Error('ボーナスを0〜1,000,000,000の数字で入れてください');
  }
  const all = koseiMonths + kokuMonths;
  if (all >= 120) return { ok: false, all, reason: '年金の期間が10年以上あると、日本の老齢年金を受け取れるので、脱退一時金は請求できません' };
  const average = koseiMonths > 0 ? Math.min(pay, PAY_CAP) + Math.min(bonus, BONUS_CAP * 2) / 12 : 0;
  const kosei = Math.round((average * rate10(koseiMonths)) / 10), koku = kokumin(kokuMonths, year);
  if (kosei + koku === 0) return { ok: false, all, reason: koseiMonths >= 6 ? '平均の月給を入れてください' : '国民年金と厚生年金のどちらも6か月未満なので、受け取れません' };
  // 厚生年金の分だけ、20.42%が引かれる。退職所得として申告し直すと、控除（最低80万円、1年につき40万円）を使えて戻ることが多い
  const tax = Math.floor((kosei * 2042) / 10000);
  const deduction = Math.max(800000, 400000 * Math.ceil(koseiMonths / 12));
  const taxable = Math.floor(Math.max(0, kosei - deduction) / 2 / 1000) * 1000;
  const refund = Math.max(0, tax - incomeTax(taxable).total);
  return { ok: true, all, average, kosei, koku, rate: rate10(koseiMonths) / 10, tax, deduction, refund, total: kosei + koku, net: kosei + koku - tax, over60: Math.max(0, koseiMonths - 60, kokuMonths - 60), capped: pay > PAY_CAP || bonus > BONUS_CAP * 2 };
}
