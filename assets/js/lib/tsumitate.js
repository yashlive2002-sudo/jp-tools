// 積立・複利・取り崩しの計算。DOM に触らない純粋関数。金額は円、利回りは年率（%）。
//
// 前提: 1か月の利率は「年率 ÷ 12」、積立は毎月の終わりに行い、1か月ごとの複利とする。手数料と値動きは考えない。
// 出典（2026年12月に確認）:
// - NISA の投資枠（年120万円・240万円、非課税保有限度額1,800万円）: 国税庁 No.1535
// - 上場株式等の譲渡益の税率（所得税15%・住民税5%。所得税に2.1%の付加税）: 国税庁 No.1463

export const NISA = { tsumitateYear: 1200000, growthYear: 2400000, total: 18000000 };
/** 課税口座（特定口座など）の利益にかかる税率（%）。15% × 1.021 ＋ 5%。 */
export const TAX_RATE = 20.315;
export const MAX_YEARS = 60;

const range = (v, min, max, msg) => { if (!Number.isFinite(v) || v < min || v > max) throw new Error(msg); };
const checkRate = (rate) => range(rate, -20, 30, '利回りは-20〜30%で入れてください');
const checkYears = (years) => {
  if (!Number.isInteger(years) || years < 1 || years > MAX_YEARS) throw new Error(`期間は1〜${MAX_YEARS}年の整数で入れてください`);
};
const checkMoney = (v, name) => range(v, 0, 1e10, `${name}は0円以上、100億円以下で入れてください`);

/** 年金終価係数。1円を n か月、月末に積み立てたときの合計。 */
const annuityFactor = (r, n) => (r === 0 ? n : Math.expm1(n * Math.log1p(r)) / r);

/** 積立の将来の額。rows は1年ごとの { year, paid, value }。 */
export function tsumitate({ monthly = 0, initial = 0, rate, years }) {
  checkMoney(monthly, '毎月の積立額'); checkMoney(initial, '最初に入れる額'); checkRate(rate); checkYears(years);
  if (monthly + initial <= 0) throw new Error('毎月の積立額か、最初に入れる額を入れてください');
  const r = rate / 1200;
  const at = (n) => initial * (1 + r) ** n + monthly * annuityFactor(r, n);
  const rows = Array.from({ length: years }, (_, i) => ({ year: i + 1, paid: initial + monthly * 12 * (i + 1), value: at(12 * (i + 1)) }));
  const { paid, value } = rows.at(-1);
  const gain = value - paid;
  const tax = Math.max(0, gain) * (TAX_RATE / 100);
  return { rows, paid, value, gain, tax, afterTax: value - tax };
}

/** 目標額 goal に届くために必要な毎月の積立額（1円未満切り上げ）。最初に入れる額だけで届くなら 0。 */
export function requiredMonthly({ goal, initial = 0, rate, years }) {
  checkMoney(goal, '目標の額'); checkMoney(initial, '最初に入れる額'); checkRate(rate); checkYears(years);
  if (goal <= 0) throw new Error('目標の額を入れてください');
  const r = rate / 1200, n = years * 12;
  const rest = goal - initial * (1 + r) ** n;
  return rest <= 0 ? 0 : Math.ceil(rest / annuityFactor(r, n) - 1e-6);
}

/**
 * 資産 principal を運用しながら、毎月の終わりに monthly 円ずつ取り崩せる回数。
 * months は全額を取り崩せる回数（最後の端数の月は含めない）、rest は残りの端数。減らないときは months が Infinity。
 */
export function drawdown({ principal, monthly, rate }) {
  checkMoney(principal, '今ある資産'); checkMoney(monthly, '毎月取り崩す額'); checkRate(rate);
  if (principal <= 0) throw new Error('今ある資産を入れてください');
  if (monthly <= 0) throw new Error('毎月取り崩す額を入れてください');
  const r = rate / 1200;
  if (principal * r >= monthly) return { months: Infinity, rest: principal };
  let balance = principal, months = 0;
  while (months < 2400) {
    const next = balance * (1 + r);
    if (next < monthly - 1e-6) return { months, rest: next };
    balance = next - monthly; months += 1;
  }
  return { months, rest: balance, over: true };
}

/** 元本が2倍になるまでの年数（1年複利）。 */
export const doubleYears = (rate) => Math.log(2) / Math.log1p(rate / 100);
