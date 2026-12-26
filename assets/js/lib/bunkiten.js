// 損益分岐点。DOM に触らない純粋関数。金額は円。
const EPS = 1e-9;
const chk = (v, name, zero = true) => { if (!Number.isFinite(v) || v < 0 || (!zero && v === 0) || v > 1e12) throw new Error(`${name}は${zero ? '0円以上' : '0より大きく'}、1兆円以下で入れてください`); };
const ceil = (x) => Math.ceil(x - Math.max(EPS, x * 1e-12)) + 0; // 小数の誤差で1つ多くならないように

/** 1つの売値と変動費（1つ売るごとにかかる費用）から。target はほしい利益。 */
export function byUnit({ fixed, price, variable, target = 0 }) {
  chk(fixed, '固定費'); chk(price, '売値', false); chk(variable, '1つあたりの変動費'); chk(target, 'ほしい利益');
  const margin = price - variable;
  if (margin <= 0) throw new Error('売値が変動費以下なので、いくつ売っても黒字になりません');
  const count = ceil(fixed / margin), goal = ceil((fixed + target) / margin);
  return { margin, rate: (margin / price) * 100, count, sales: count * price, goal, goalSales: goal * price };
}
/** 変動費率（売上に対する%）から。売上は1円未満を切り上げ。 */
export function byRate({ fixed, rate, target = 0 }) {
  chk(fixed, '固定費'); chk(target, 'ほしい利益');
  if (!Number.isFinite(rate) || rate < 0 || rate >= 100) throw new Error('変動費率は0%以上、100%未満で入れてください');
  const m = (100 - rate) / 100;
  return { rate: 100 - rate, sales: ceil(fixed / m), goalSales: ceil((fixed + target) / m) };
}
/** 今の売上が、損益分岐点から何%下がっても赤字にならないか（安全余裕率）と、今の利益。 */
export const safety = (sales, breakeven, marginRate, fixed) => ({ rate: ((sales - breakeven) / sales) * 100, profit: Math.round((sales * marginRate) / 100 - fixed) });
