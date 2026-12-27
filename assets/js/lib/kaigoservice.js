// 介護サービスの自己負担（2026年8月〜2027年7月）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：区分支給限度基準額＝厚生省告示第33号、割合の判定＝西宮市「介護保険負担割合証について」、月の上限＝西宮市「高額介護サービス費」と
// 厚生労働省 介護保険最新情報 Vol.1532（2026年8月から82.65万円）、2027年8月の予定＝社会保障審議会介護保険部会「介護保険制度の見直しに関する意見」（2026年12月24日）。
import { nenkinShotoku } from './shotokuzei.js';

/** [区分, 名前, 1か月の単位数]。 */
export const LIMITS = [['s1', '要支援1', 5032], ['s2', '要支援2', 10531], ['k1', '要介護1', 16765], ['k2', '要介護2', 19705], ['k3', '要介護3', 27048], ['k4', '要介護4', 30938], ['k5', '要介護5', 36217]];
/** [区分, 名前, 世帯の月の上限, 個人の月の上限]。 */
export const CAPS = [['c690', '課税所得690万円以上の65歳以上の人がいる', 140100], ['c380', '課税所得380万円以上690万円未満の65歳以上の人がいる', 93000], ['kazei', '住民税がかかる人がいる（上の2つ以外）', 44400], ['hikazei', '世帯の全員が住民税非課税', 24600], ['low', '全員が非課税で、本人の年金など年82.65万円以下', 24600, 15000]];
/** 新しく2割になる人の、1割のときと比べた増加の上限（2027年8月からの予定）。 */
export const PLAN = { single: 2400000, couple: 3200000, up: 7000 };

const need = (v, name, max) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}は、0〜${max.toLocaleString('ja-JP')}で入れてください`); return v; };

/**
 * 負担の割合。pension は本人の年金（非課税の年金を除く）、other は年金以外の所得（給与は給与所得から10万円を引いた額）、
 * family は同じ世帯のほかの65歳以上の人の「年金＋そのほかの所得」（いなければ null）。
 */
export function wariai({ pension = 0, other = 0, family = null, senior = true }) {
  need(pension, '年金', 1e8); need(other, '年金以外の所得', 1e10); if (family !== null) need(family, '家族の年金と所得', 1e10);
  if (!senior) return { rate: 1, own: null, sum: null, plan: false };
  const z = nenkinShotoku(pension, true), own = z - Math.min(100000, z) + other, sum = pension + other + (family ?? 0), two = family !== null;
  const rate = own >= 2200000 && sum >= (two ? 4630000 : 3400000) ? 3 : own >= 1600000 && sum >= (two ? 3460000 : 2800000) ? 2 : 1;
  return { rate, own, sum, plan: rate === 1 && sum >= (two ? PLAN.couple : PLAN.single) };
}

/** units は1か月に使う単位数（null なら限度額いっぱい）、price は1単位の円（10〜11.40）、rate は割合、cap は CAPS の区分、others は同じ世帯の人の自己負担。 */
export function kaigoService({ level, units = null, price = 10, rate, cap, others = 0 }) {
  const lv = LIMITS.find((x) => x[0] === level), c = CAPS.find((x) => x[0] === cap); if (!lv || !c || ![1, 2, 3].includes(rate)) throw new Error('要介護度・割合・世帯の区分を選んでください');
  const u = units === null ? lv[2] : need(units, '単位数', 200000); if (!(price >= 10 && price <= 11.4)) throw new Error('1単位の値段は、10〜11.40円で入れてください'); need(others, '家族の自己負担', 1e6);
  const p = Math.round(price * 1000), yen = (n) => Math.floor((n * p) / 1000), within = Math.min(u, lv[2]), cost = yen(within), over = yen(u) - cost;
  const settle = (pay) => { const mine = Math.min(pay, c[3] ?? Infinity), total = Math.min(mine + others, c[2]); return { pay, after: total, back: pay + others - total }; };
  const at = (r) => cost - Math.floor((cost * (10 - r)) / 10);
  return { limit: lv[2], units: u, overUnits: u - within, cost, over, cap: c[2], capOne: c[3] ?? null, ...settle(at(rate)), planPay: settle(Math.min(at(2), at(1) + PLAN.up)) };
}
