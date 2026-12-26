// 早期リタイア（FIRE）に必要な資産と、届くまでの年数。DOM に触らない純粋関数。金額は今のお金の価値、率は年%。
export const real = (ret, inf) => ((1 + ret / 100) / (1 + inf / 100) - 1) * 100;
const LIMIT = 1200; // 100年
/** cost 1年の生活費、income 1年のほかの収入、rate 1年に取りくずす割合。 */
export function need({ cost, income = 0, rate }) {
  if (!Number.isFinite(cost) || cost <= 0 || cost > 1e12) throw new Error('生活費は0より大きく、1年で1兆円以下になるように入れてください');
  if (!Number.isFinite(income) || income < 0) throw new Error('ほかの収入は0円以上で入れてください');
  if (!(rate >= 0.5 && rate <= 20)) throw new Error('取りくずす割合は0.5〜20%で入れてください');
  return Math.ceil((Math.max(0, cost - income) * 100) / rate - 1e-6) + 0;
}
const step = (r) => { if (!Number.isFinite(r) || r <= -50 || r > 50) throw new Error('利回りと物価を確かめてください'); return (1 + r / 100) ** (1 / 12) - 1; };
/** 今の asset に毎月 save を足して、goal に届くまでの月数。100年で届かなければ null。 */
export function reach({ asset, save, goal, realRate }) {
  if (!Number.isFinite(asset) || asset < 0) throw new Error('今の資産は0円以上で入れてください');
  if (!Number.isFinite(save) || save < 0) throw new Error('毎月の積立は0円以上で入れてください');
  const m = step(realRate); let a = asset;
  for (let i = 0; i <= LIMIT; i++) { if (a >= goal - 1e-6) return i; a = a * (1 + m) + save; }
  return null;
}
/** asset を毎月 take ずつ取りくずすと何か月もつか。100年以上は Infinity。 */
export function last({ asset, take, realRate }) { const m = step(realRate); let a = asset; for (let i = 0; i < LIMIT; i++) { if (a < take) return i; a = (a - take) * (1 + m); } return Infinity; }
