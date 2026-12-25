// 所得税（総合課税）の計算と、公的年金の所得・税金の目安。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）: 国税庁 No.2260（税率）、No.1199（基礎控除。令和8・9年分）、No.1600（公的年金等。ほかの所得が1,000万円以下の表）
import { juminzei, haigushaKojo } from './nenshu.js';

/** [課税所得がこの額未満, 税率%, 控除額] */
export const RATES = [[1950000, 5, 0], [3300000, 10, 97500], [6950000, 20, 427500], [9000000, 23, 636000], [18000000, 33, 1536000], [40000000, 40, 2796000], [Infinity, 45, 4796000]];
const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e12) throw new Error(`${name}は0円以上で入れてください`); };

/** 課税所得 → 所得税と復興特別所得税（2027年分からは防衛特別所得税との合計。率は同じ2.1%）。 */
export function incomeTax(kazei) {
  yen(kazei, '課税所得');
  const k = Math.floor(kazei / 1000) * 1000, [, rate, sub] = RATES.find(([max]) => k < max);
  const base = Math.floor((k * rate) / 100) - sub, fukko = Math.floor((base * 21) / 1000);
  return { kazei: k, rate, base, fukko, total: Math.floor((base + fukko) / 100) * 100 };
}
/** 基礎控除（令和8・9年分）。 */
export function kiso(shotoku) {
  for (const [max, v] of [[4890000, 1040000], [6550000, 670000], [23500000, 620000], [24000000, 480000], [24500000, 320000], [25000000, 160000]]) if (shotoku <= max) return v;
  return 0;
}
/** 所得の合計と、基礎控除以外の控除の合計から。 */
export function fromShotoku(shotoku, kojo) {
  yen(shotoku, '所得'); yen(kojo, '控除');
  const k = kiso(shotoku);
  return { kiso: k, ...incomeTax(Math.max(0, shotoku - k - kojo)) };
}

/** 公的年金の雑所得。senior は65歳以上（その年の12月31日の年齢）。 */
export function nenkinShotoku(income, senior) {
  yen(income, '年金の額');
  const a = Math.floor(income), flat = senior ? 1100000 : 600000, first = senior ? 3300000 : 1300000;
  if (a <= flat) return 0;
  if (a < first) return a - flat;
  if (a < 4100000) return Math.floor((a * 75) / 100) - 275000;
  if (a < 7700000) return Math.floor((a * 85) / 100) - 685000;
  if (a < 10000000) return Math.floor((a * 95) / 100) - 1455000;
  return a - 1955000;
}
/** 年金だけで暮らす人の税金の目安。shakai は介護保険料・健康保険料、spouse は70歳未満の配偶者控除。 */
export function nenkinTax({ income, senior = true, shakai = 0, spouse = false, other = 0 }) {
  yen(shakai, '保険料'); yen(other, 'そのほかの控除');
  const shotoku = nenkinShotoku(income, senior), [hs, hj, hd] = spouse ? haigushaKojo(shotoku) : [0, 0, 0];
  const t = fromShotoku(shotoku, shakai + hs + other);
  const jumin = juminzei({ shotoku, kojo: shakai + 430000 + hj + other, diff: 50000 + hd, people: spouse ? 1 : 0 }).total;
  return { shotoku, kojoNenkin: Math.floor(income) - shotoku, kiso: t.kiso, haigusha: hs, kazei: t.kazei, tax: t.total, jumin, net: income - shakai - t.total - jumin };
}
