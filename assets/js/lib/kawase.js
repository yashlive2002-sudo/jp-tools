// 外貨の両替・為替。DOM に触らない純粋関数。rate は「unit 単位の外貨が何円か」（ドルなら unit=1、ウォンなら unit=100 など）。
const pos = (v, name, max = 1e12) => { if (!(v > 0 && v <= max)) throw new Error(`${name}は0より大きい数で入れてください`); };
const zero = (v, name, max) => { if (!(v >= 0 && v <= max)) throw new Error(`${name}は0〜${max.toLocaleString('ja-JP')}で入れてください`); };
/** 両替。to: 'foreign'（円→外貨）か 'yen'（外貨→円）。fee は unit あたりの手数料（円）、flat は1回の手数料（円）。loss は手数料の合計（円）。 */
export function exchange({ to, amount, rate, unit = 1, fee = 0, flat = 0 }) {
  pos(amount, '両替する額'); pos(rate, 'レート', 1e6); zero(fee, '手数料', 10000); zero(flat, '1回の手数料', 1000000);
  if (to === 'yen') {
    if (fee >= rate) throw new Error('手数料がレート以上になっています');
    const get = Math.floor(amount / unit * (rate - fee) + 1e-7) - flat;
    if (get < 0) throw new Error('1回の手数料のほうが、受け取る額より大きくなっています');
    return { get, real: rate - fee, loss: Math.round(amount / unit * rate) - get };
  }
  if (flat >= amount) throw new Error('1回の手数料のほうが、両替する額より大きくなっています');
  const get = Math.floor((amount - flat) / (rate + fee) * unit * 100 + 1e-7) / 100;
  return { get, real: rate + fee, loss: Math.round(amount - get / unit * rate) };
}
/** 同じ外貨の額を、カードと現金の両替で払う場合の円。pct はカードの海外の手数料（%）。 */
export function compare({ foreign, rate, unit = 1, pct, fee }) {
  pos(foreign, '外貨の額'); pos(rate, 'レート', 1e6); zero(pct, 'カードの手数料', 20); zero(fee, '両替の手数料', 10000);
  const base = foreign / unit * rate;
  return { base: Math.round(base), card: Math.round(base * (100 + pct) / 100), cash: Math.round(foreign / unit * (rate + fee)), even: rate * pct / 100 };
}
/** レートが動いたときの、同じ外貨の円の額の差。 */
export function move({ foreign, unit = 1, before, after }) {
  pos(foreign, '外貨の額'); pos(before, '前のレート', 1e6); pos(after, '後のレート', 1e6);
  const a = Math.round(foreign / unit * before), b = Math.round(foreign / unit * after);
  return { before: a, after: b, diff: b - a, pct: (after / before - 1) * 100, weak: after > before };
}
