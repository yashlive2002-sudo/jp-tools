// 年末調整・還付申告で戻る（または追加で払う）所得税の目安。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 国税庁 No.2662 年末調整のしかた、No.1180 扶養控除、No.1191 配偶者控除、No.1145 地震保険料控除。令和8・9年分。
import { kyuyoShotoku, haigushaKojo } from './nenshu.js';
import { choseiKojo } from './kojo.js';
import { incomeTax, kiso } from './shotokuzei.js';

/** 地震保険料控除（所得税）。old は旧長期損害保険料。 */
export function jishinKojo(paid, old = 0) {
  for (const v of [paid, old]) if (!Number.isFinite(v) || v < 0) throw new Error('地震保険料は0円以上で入れてください');
  const o = old <= 10000 ? old : old <= 20000 ? old / 2 + 5000 : 15000;
  return Math.min(50000, Math.ceil(Math.min(paid, 50000) + o));
}
/** general は16〜18歳と23〜69歳の扶養親族、student は19〜22歳、elder は70歳以上（同居の親などは同居分）。 */
export function nencho({ income, withheld, shakai = 0, hoken = 0, other = 0, spouse = false, general = 0, student = 0, elder = 0, elderHome = 0, under23 = false, loan = 0 }) {
  const names = { income: '年収', withheld: '引かれた所得税', shakai: '社会保険料', hoken: '保険料控除', other: 'そのほかの控除', loan: '住宅ローン控除' }, v = { income, withheld, shakai, hoken, other, loan };
  for (const k of Object.keys(names)) if (!Number.isFinite(v[k]) || v[k] < 0) throw new Error(`${names[k]}は0円以上で入れてください`);
  if (income > 20000000) throw new Error('給料が年2,000万円を超える人は、年末調整の対象になりません');
  for (const n of [general, student, elder, elderHome]) if (!Number.isInteger(n) || n < 0 || n > 10) throw new Error('扶養の人数は0〜10で入れてください');
  const shotoku = kyuyoShotoku(income) - choseiKojo(income, under23 || student > 0);
  const jin = kiso(shotoku) + (spouse ? haigushaKojo(shotoku)[0] : 0) + general * 380000 + student * 630000 + elder * 480000 + elderHome * 580000;
  const kojo = jin + shakai + hoken + other, t = incomeTax(Math.max(0, shotoku - kojo));
  // No.2662：住宅ローン控除を引いてから 102.1% をかけ、100円未満を切り捨てる
  const tax = Math.floor((Math.max(0, t.base - loan) * 1021) / 100000) * 100;
  return { shotoku, jin, kojo, kazei: t.kazei, rate: t.kazei ? t.rate : 0, base: t.base, loanUsed: Math.min(loan, t.base), tax, refund: withheld - tax };
}
