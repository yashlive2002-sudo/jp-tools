// 所得税（総合課税）の計算と、公的年金の所得・税金の目安。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）: 国税庁 No.2260（税率）、No.1199（基礎控除。令和8・9年分）、No.1600（公的年金等。ほかの所得が1,000万円以下の表）、No.1191（配偶者控除）、No.1411（所得金額調整控除）
// 住民税の老人配偶者控除（38・26・13万円）と人的控除の差（10・6・3万円）は、西宮市「住民税と所得税の人的控除額の差」（令和8年度以降）で確認
import { haigushaTokubetsu } from './kojo.js';
import { juminzei, haigushaKojo, rojinHaigusha, kyuyoShotoku } from './nenshu.js';
export { rojinHaigusha };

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

/** 公的年金の雑所得。senior は65歳以上（その年の12月31日の年齢）。other は年金以外の合計所得（1,000万円超・2,000万円超で、引ける額が10万円・20万円減る）。 */
export function nenkinShotoku(income, senior, other = 0) {
  yen(income, '年金の額');
  const a = Math.floor(income), cut = other > 20000000 ? 200000 : other > 10000000 ? 100000 : 0, flat = (senior ? 1100000 : 600000) - cut, first = senior ? 3300000 : 1300000;
  if (a <= flat) return 0;
  if (a < first) return a - flat;
  if (a < 4100000) return Math.floor((a * 75) / 100) - 275000 + cut;
  if (a < 7700000) return Math.floor((a * 85) / 100) - 685000 + cut;
  if (a < 10000000) return Math.floor((a * 95) / 100) - 1455000 + cut;
  return a - 1955000 + cut;
}
/** 給料と年金の両方がある人の所得金額調整控除（No.1411）。 */
export const choseiBoth = (kyuyo, nenkin) => (kyuyo > 0 && nenkin > 0 ? Math.max(0, Math.min(kyuyo, 100000) + Math.min(nenkin, 100000) - 100000) : 0);

/** 年金を受け取る人の税金の目安。salary は給料の年収、shakai は社会保険料の合計。withheld は先に引かれた所得税の合計（円。入れると settle に、プラスは納める額、マイナスは戻る額）。spouse は false / true（70歳未満）/ 'old'（70歳以上）/ { tokubetsu: 配偶者の所得 }（配偶者特別控除）。 */
export function nenkinTax({ income, salary = 0, senior = true, shakai = 0, spouse = false, other = 0, withheld = null }) {
  if (withheld !== null) { yen(withheld, '引かれた所得税'); if (withheld > income + salary) throw new Error('「引かれた所得税」が、年金と給料の合計より大きくなっています。円で入れてください'); }
  yen(shakai, '保険料'); yen(other, 'そのほかの控除'); yen(salary, '給料');
  const nenkin = nenkinShotoku(income, senior, kyuyoShotoku(salary)), chosei = choseiBoth(kyuyoShotoku(salary), nenkin), kyuyo = kyuyoShotoku(salary) - chosei;
  if (nenkin + kyuyo > 24000000) throw new Error('所得の合計が2,400万円を超える人の計算には対応していません');
  const shotoku = nenkin + kyuyo, [hs, hj, hd] = Number.isFinite(spouse?.tokubetsu) ? [...haigushaTokubetsu(shotoku, spouse.tokubetsu), 0] : spouse === 'old' ? rojinHaigusha(shotoku) : spouse ? haigushaKojo(shotoku) : [0, 0, 0];
  const t = fromShotoku(shotoku, shakai + hs + other);
  const jumin = juminzei({ shotoku, kojo: shakai + 430000 + hj + other, diff: 50000 + hd, people: spouse && !spouse.tokubetsu ? 1 : 0 }).total;
  // 申告書では、復興特別所得税まで足した額から引かれた税を引き、納めるときだけ100円未満を切り捨てる
  const diff = withheld === null ? null : t.base + t.fukko - Math.floor(withheld), settle = diff === null ? null : diff > 0 ? Math.floor(diff / 100) * 100 : diff;
  return { settle, shotoku, nenkin, kyuyo, chosei, kojoNenkin: Math.floor(income) - nenkin, kiso: t.kiso, haigusha: hs, kazei: t.kazei, tax: t.total, jumin, net: income + salary - shakai - t.total - jumin };
}
