// 消費税の計算。金額はすべて円（0以上の整数）、税率は % の整数（10, 8, 1）。
// 小数の誤差を避けるため、割り算は整数のまま行い、端数処理も整数で判定する。
//
// 出典: 国税庁 タックスアンサー No.6303「消費税および地方消費税の税率」（令和8年4月1日現在法令等）
//       国税庁「インボイス記載事項チェックシート」「マンガでわかるインボイス記載事項」
//         （1円未満の端数処理は1インボイス当たり税率ごとに1回。切捨て・四捨五入・切上げのどれでもよい）
//       国税庁「飲食料品に係る２年間の消費税率引下げについて」「同 Ｑ＆Ａ」（令和8年12月）
//         （令和8年12月14日成立、令和8年法律第102号。飲食料品は令和9年4月1日〜令和11年3月31日に1%）

/** 選べる税率。 */
export const RATES = [
  { rate: 10, label: '10%（標準税率）' },
  { rate: 8, label: '8%（軽減税率：飲食料品・新聞）' },
  { rate: 1, label: '1%（飲食料品：2027年4月〜2029年3月）' },
];

/** 飲食料品の税率が1%になる期間（この日を含む）。引き渡した日で判定する。 */
export const FOOD_1PCT = { from: '2027-04-01', to: '2029-03-31' };

/**
 * 飲食料品（お酒・外食を除く）の税率。iso は商品を引き渡す日（YYYY-MM-DD）。
 * 定期便・通信販売の経過的な取扱い（8%のまま）は含まない。軽減税率が始まった2019年10月1日より前は対象外。
 */
export function foodRateOn(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error('日付を入れてください');
  if (iso < '2019-10-01') throw new Error('2019年10月1日以後の日付を入れてください');
  return iso >= FOOD_1PCT.from && iso <= FOOD_1PCT.to ? 1 : 8;
}

export const ROUNDING = { floor: '切り捨て', round: '四捨五入', ceil: '切り上げ' };

/** a ÷ b（a は0以上の整数、b は正の整数）を mode で整数に丸める。 */
export function divRound(a, b, mode = 'floor') {
  if (!(mode in ROUNDING)) throw new Error('端数処理の方法が正しくありません');
  const q = Math.floor(a / b);
  const r = a - q * b;
  if (r === 0) return q;
  if (mode === 'floor') return q;
  if (mode === 'ceil') return q + 1;
  return r * 2 >= b ? q + 1 : q; // 四捨五入
}

function checkAmount(n) {
  if (!Number.isInteger(n) || n < 0 || n > 1e12) throw new Error('金額は0以上の整数（1兆円まで）で入れてください');
}
function checkRate(rate) {
  if (!Number.isInteger(rate) || rate < 0 || rate > 100) throw new Error('税率が正しくありません');
}

/** 税抜価格から税込価格を出す。消費税額 = 税抜 × 税率 を端数処理。 */
export function fromExcluded(excl, rate, mode = 'floor') {
  checkAmount(excl); checkRate(rate);
  const tax = divRound(excl * rate, 100, mode);
  return { excl, tax, incl: excl + tax };
}

/**
 * 税込価格から税抜価格を出す。インボイスと同じく、消費税額 = 税込 × 税率/(100+税率) を端数処理し、
 * 税抜 = 税込 − 消費税額 とする。
 */
export function fromIncluded(incl, rate, mode = 'floor') {
  checkAmount(incl); checkRate(rate);
  const tax = divRound(incl * rate, 100 + rate, mode);
  return { excl: incl - tax, tax, incl };
}

/**
 * 税抜価格に税をかけたとき、ちょうど incl 円になる税抜価格の一覧（値札づくり用）。
 * 端数処理によっては1つもないことがあるので、そのときはすぐ下とすぐ上の候補も返す。
 */
export function excludedPricesFor(incl, rate, mode = 'floor') {
  checkAmount(incl); checkRate(rate);
  const base = Math.floor((incl * 100) / (100 + rate));
  const exact = [];
  let below = null, above = null;
  for (let p = Math.max(0, base - 3); p <= base + 3; p++) {
    const r = fromExcluded(p, rate, mode);
    if (r.incl === incl) exact.push(p);
    else if (r.incl < incl) below = r;
    else if (!above) above = r;
  }
  return { exact, below, above };
}

/**
 * 税率の違う明細をまとめて計算する（インボイスの方式）。
 * lines: [{ amount, rate }]、basis: 'excl'（金額は税抜）か 'incl'（金額は税込）。
 * 明細ごとではなく、税率ごとに合計してから1回だけ端数処理する。
 */
export function invoiceTotals(lines, basis = 'excl', mode = 'floor') {
  if (basis !== 'excl' && basis !== 'incl') throw new Error('税抜・税込の指定が正しくありません');
  const byRate = new Map();
  for (const { amount, rate } of lines) {
    checkAmount(amount); checkRate(rate);
    byRate.set(rate, (byRate.get(rate) || 0) + amount);
  }
  const groups = [...byRate.entries()].sort((a, b) => b[0] - a[0]).map(([rate, sum]) => {
    const r = basis === 'excl' ? fromExcluded(sum, rate, mode) : fromIncluded(sum, rate, mode);
    return { rate, ...r };
  });
  const total = (k) => groups.reduce((a, g) => a + g[k], 0);
  return { groups, excl: total('excl'), tax: total('tax'), incl: total('incl') };
}

/**
 * 飲食料品の税率が8%から1%になったときの税込価格の差。basis は amount が今の税込（incl）か税抜（excl）か。
 * 税抜価格が変わらない場合の計算で、実際の値段はお店が決める。
 */
export function compareFood(amount, basis = 'incl', mode = 'floor') {
  if (basis !== 'excl' && basis !== 'incl') throw new Error('税抜・税込の指定が正しくありません');
  const at8 = basis === 'incl' ? fromIncluded(amount, 8, mode) : fromExcluded(amount, 8, mode);
  const at1 = fromExcluded(at8.excl, 1, mode);
  return { excl: at8.excl, at8, at1, diff: at8.incl - at1.incl };
}

/** 消費税額の内訳（国の消費税と地方消費税）。地方消費税は消費税額の22/78（国税庁 No.6303）。 */
export function splitNationalLocal(rate) {
  // 国税分の税率 = 税率 × 78/100、地方分 = 税率 × 22/100
  return { national: (rate * 78) / 100, local: (rate * 22) / 100 };
}
