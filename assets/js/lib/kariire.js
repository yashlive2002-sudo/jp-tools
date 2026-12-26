// 年収から見た住宅ローンの借入額の目安。DOM に触らない純粋関数。金額は円。
// 返済負担率（1年間のすべての借入れの返済額 ÷ 年収）の上限は、【フラット35】の利用条件：
// 年収400万円未満は30%以下、400万円以上は35%以下（住宅金融支援機構。2026年12月に確認）。銀行の基準は公開されていないことが多い。
import { borrowable } from './loan.js';

export const flatRatio = (income) => (income < 4000000 ? 30 : 35);

/** income: 合算した年収、other: ほかの借入れの毎月の返済額、ratio: 返済負担率の上限（%） */
export function kariire({ income, other = 0, rate, months, ratio = flatRatio(income) }) {
  if (!Number.isFinite(income) || income < 1000000 || income > 1e8) throw new Error('年収は100万円〜1億円で入れてください');
  if (!Number.isFinite(other) || other < 0) throw new Error('ほかの借入れの返済額は0円以上で入れてください');
  if (!(ratio > 0 && ratio <= 50)) throw new Error('返済負担率は50%以下で入れてください');
  const all = Math.floor((income * ratio) / 1200), budget = all - other;
  if (budget < 1000) return { ratio, all, budget: 0, amount: 0, times: 0 };
  const amount = borrowable(Math.min(budget, 1e7), rate, months);
  return { ratio, all, budget, amount, times: Math.round((amount / income) * 10) / 10 };
}
