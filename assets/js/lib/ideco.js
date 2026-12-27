// iDeCo（個人型確定拠出年金）の掛金で減る税金と、掛金の上限。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：iDeCo公式サイト「加入手続き」（上限は2026年12月分の掛金から。手数料は国民年金基金連合会の分）、
// 国税庁 No.1135（払った掛金の全額が控除）。税金は nenshu.js・jigyo.js（2026年分の所得税と、その翌年度の住民税）で計算する。
import { calcNenshu, MIN_INCOME } from './nenshu.js';
import { jigyo } from './jigyo.js';
import { tsumitate } from './tsumitate.js';

/** 月の上限。with は合わせて数えるもの（会社の企業年金の掛金、国民年金基金・付加保険料）。 */
export const LIMITS = { kaisha: 62000, jiei: 75000, haigu: 23000 };
export const MIN = 5000;
export const FEE = { first: 2829, month: 120 };
const yen = (v, name, max = 1e8) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}は0円〜${max / 1e4 >= 1e4 ? '1億' : `${max / 1e4}万`}円で入れてください`); return Math.floor(v); };

/** 毎月の上限（1,000円単位）。5,000円に届かなければ 0。 */
export function limit(kind, others = 0) {
  if (!(kind in LIMITS)) throw new Error('働き方を選んでください');
  const v = Math.floor(Math.max(0, LIMITS[kind] - (kind === 'haigu' ? 0 : yen(others, '合わせて数える掛金'))) / 1000) * 1000; return v < MIN ? 0 : v;
}
/** 年の掛金 paid で減る所得税と住民税。income は年収（kaisha・haigu）か、売上から経費と青色申告特別控除を引いた所得（jiei）。 */
export function taxCut({ kind, income, paid, pref = '東京都', age = 'under40', kokuho = 0 }) {
  yen(income, '年収・所得');
  const f = kind === 'jiei' ? (other) => { const r = jigyo({ sales: income, kokuho, other }); return [r.tax, r.jumin]; }
    : kind === 'haigu' && income < MIN_INCOME ? () => [0, 0] // 年収100万円未満は、所得税も住民税もかからない
      : (other) => { const r = calcNenshu({ income, pref, age, other, ...(kind === 'haigu' ? { shakaiPaid: 0 } : {}) }); return [r.tax, r.jumin.total]; };
  const [a, b] = [f(0), f(paid)]; return { tax: a[0] - b[0], jumin: a[1] - b[1], total: a[0] + a[1] - b[0] - b[1] };
}
/** monthly は毎月の掛金、years は続ける年数、rate は利回り（年%）。将来の額は、連合会の手数料を引いてから積み立てたもの。 */
export function ideco({ kind, income, monthly, others = 0, years, rate = 0, pref, age, kokuho }) {
  const max = limit(kind, others); if (!max) throw new Error('会社の企業年金などの掛金が多く、iDeCoの掛金を出せません');
  if (!Number.isInteger(monthly / 1000) || monthly < MIN) throw new Error('掛金は月5,000円から、1,000円単位で入れてください');
  if (monthly > max) throw new Error(`あなたの掛金の上限は、月${max.toLocaleString('ja-JP')}円です`);
  if (!Number.isInteger(years) || years < 1 || years > 50) throw new Error('続ける年数は1〜50年の整数で入れてください');
  const year = monthly * 12, cut = taxCut({ kind, income, paid: year, pref, age, kokuho }), fee = FEE.first + FEE.month * 12 * years;
  const t = tsumitate({ monthly: monthly - FEE.month, rate, years }), value = Math.floor(t.value - FEE.first * (1 + rate / 1200) ** (12 * years - 1));
  return { max, year, cut, percent: cut.total / year * 100, paid: year * years, cutAll: cut.total * years, fee, value };
}
