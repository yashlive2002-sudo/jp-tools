// 利益率・原価率・値上げ率（マークアップ）の計算。DOM に触らない純粋関数。
const pos = (v, name) => { if (!Number.isFinite(v) || v <= 0 || v > 1e12) throw new Error(`${name}は0より大きい数で入れてください`); };
/** 原価と売価から。 */
export function fromPrice(cost, price) {
  if (!Number.isFinite(cost) || cost < 0 || cost > 1e12) throw new Error('原価は0円以上で入れてください');
  pos(price, '売値');
  return { cost, price, profit: price - cost, margin: ((price - cost) / price) * 100, costRate: (cost / price) * 100, markup: cost > 0 ? ((price - cost) / cost) * 100 : null };
}
// 利益率は0.0001%単位の整数にしてから計算する（1 − 0.31 のような小数の誤差で、切り上げ・切り捨てが1円ずれないように）
const SCALE = 1000000;
const points = (margin) => Math.min(Math.round(margin * 10000), SCALE - 1);
/** 原価と、ほしい利益率（売値に対する%）から売値。 */
export function priceFor(cost, margin) { pos(cost, '原価'); if (!Number.isFinite(margin) || margin < 0 || margin >= 100) throw new Error('利益率は0%以上、100%未満で入れてください'); return (cost * SCALE) / (SCALE - points(margin)); }
/** 売値と利益率から、かけられる原価の上限。 */
export function costFor(price, margin) { pos(price, '売値'); if (!Number.isFinite(margin) || margin < 0 || margin >= 100) throw new Error('利益率は0%以上、100%未満で入れてください'); return (price * (SCALE - points(margin))) / SCALE; }
/** 値引き後に同じ利益額を出すのに必要な販売数の倍率。利益が出ないときは null。 */
export function discountTimes(cost, price, off) { const p = price * (1 - off / 100), a = price - cost, b = p - cost; return a > 0 && b > 0 ? a / b : null; }
