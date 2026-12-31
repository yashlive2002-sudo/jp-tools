// 過去の年（2022〜2025年分）の還付申告で戻る所得税。年末調整を受けた給料が1か所の人。DOM に触らない純粋関数。金額は円。
// 源泉徴収票の「給与所得控除後の金額」「所得控除の額の合計額」を使うので、年ごとの給与所得控除・基礎控除の違いは計算しなくてよい。
// 出典（2026年12月に原文を確認）: 国税庁 No.2030（還付申告は翌年1月1日から5年間）、No.2260（税率と2.1%）、No.1120（医療費控除）、
// No.1191・No.1180（配偶者・扶養の所得の条件）、令和6年分 確定申告の手引き「令和６年分特別税額控除」（定額減税。2.1%を足す前に引く）。
import { incomeTax } from './shotokuzei.js';
import { iryohiKojo } from './iryohi.js';
import { haigushaKojo, rojinHaigusha, FUYO } from './nenshu.js';

/** 年分ごとの、扶養に入れる家族の所得の上限と、給料だけのときの年収の上限（万円）。 */
export const YEARS = { 2025: [58, 123], 2024: [48, 103], 2023: [48, 103], 2022: [48, 103] };
/** 還付申告を出せる最後の年（12月31日まで）。 */
export const lastYear = (year) => Number(year) + 5;
const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e9) throw new Error(`${name}は0円〜10億円で入れてください`); return Math.floor(v); };

/**
 * ato・kojo・gensen・loan は源泉徴収票の欄。teigaku は2024年分の票の摘要にある「控除済額」と「控除外額」の合計。
 * paid・back は医療費と戻ったお金、more はそのほかの出し忘れた控除の額、credit は出し忘れた税額控除（住宅ローン控除の1年目など）。
 */
export function sakanobori({ year, ato, kojo, gensen, loan = 0, teigaku = 0, paid = 0, back = 0, more = 0, credit = 0, spouse = false, spouseElder = false, general = 0, student = 0, elder = 0, elderHome = 0 }) {
  if (!YEARS[year]) throw new Error('何年分かを選んでください');
  ato = yen(ato, '給与所得控除後の金額'); kojo = yen(kojo, '所得控除の額の合計額'); gensen = yen(gensen, '源泉徴収税額'); loan = yen(loan, '住宅ローン控除の額'); more = yen(more, 'そのほかの控除'); credit = yen(credit, '税額控除');
  teigaku = Number(year) === 2024 ? yen(teigaku, '定額減税の額') : 0;
  if (!ato || !kojo) throw new Error('「給与所得控除後の金額」と「所得控除の額の合計額」を入れてください');
  if (gensen > ato) throw new Error('「源泉徴収税額」が大きすぎます。欄を確かめてください');
  for (const n of [general, student, elder, elderHome]) if (!Number.isInteger(n) || n < 0 || n > 10) throw new Error('扶養の人数は0〜10人で入れてください');
  const med = iryohiKojo({ paid, reimbursed: back, shotoku: ato }).deduction;
  const add = med + more + (spouse ? (spouseElder ? rojinHaigusha : haigushaKojo)(ato)[0] : 0) + general * FUYO.general[0] + student * FUYO.student[0] + elder * FUYO.elder[0] + elderHome * FUYO.elderHome[0];
  const family = Number(year) === 2024 ? ((spouse ? 1 : 0) + general + student + elder + elderHome) * 30000 : 0;
  const calc = (k, c, t) => { const x = incomeTax(Math.max(0, ato - k)), left = Math.max(0, x.base - loan - c - t); return { kazei: x.kazei, tax: left + Math.floor((left * 21) / 1000) }; };
  const before = calc(kojo, 0, teigaku), after = calc(kojo + add, credit, teigaku + family);
  return { med, add, family, before, after, refund: Math.max(0, gensen - after.tax), slipDiff: gensen - Math.floor(before.tax / 100) * 100, until: lastYear(year) };
}
