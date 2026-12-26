// 金地金・貴金属などを売ったときの税金（総合課税の譲渡所得）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 国税庁 No.3161、No.3152（特別控除50万円、短期から先に引く、5年超は2分の1）、所得税基本通達38-16（取得費5%）
import { calcNenshu, kyuyoShotoku } from './nenshu.js';
import { fromShotoku } from './shotokuzei.js';
import { kiso as juminKiso } from './kokuho.js';
const chk = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(`${name}は0円〜100億円で入れてください`); };
/** lots: [{ sell, buy（わからなければ null）, cost, long（5年を超えて持っていた） }] */
export function gain(lots) {
  let s = 0, l = 0;
  for (const { sell, buy, cost = 0, long } of lots) {
    chk(sell, '売った金額'); chk(cost, '手数料'); if (buy !== null) chk(buy, '買った金額');
    const g = sell - (buy === null ? Math.floor(sell * 0.05) : buy) - cost; if (long) l += g; else s += g;
  }
  const total = s + l;
  if (s < 0) { l += s; s = 0; } else if (l < 0) { s += l; l = 0; }
  s = Math.max(0, s); l = Math.max(0, l);
  const ds = Math.min(s, 500000), dl = Math.min(l, 500000 - ds);
  return { profit: total, kojo: ds + dl, short: s - ds, long: l - dl, taxable: s - ds + Math.floor((l - dl) / 2) };
}
/** 給与の年収から、社会保険料の目安（39歳以下・東京都の協会けんぽ）。 */
export const shakaiOf = (pay) => (pay < 1000000 ? 0 : calcNenshu({ income: Math.min(pay, 20000000), pref: '東京都', age: 'under40' }).shakai);
/** その年に増える所得税と、翌年度に増える住民税。kojo は基礎控除以外の控除の合計（null なら社会保険料の目安）。 */
export function extraTax({ pay = 0, other = 0, kojo = null, taxable }) {
  chk(pay, '給与の年収'); chk(other, 'ほかの所得'); if (kojo !== null) chk(kojo, '控除');
  const base = kyuyoShotoku(pay) + other, k = kojo ?? shakaiOf(pay), after = base + taxable;
  const jumin = (s) => Math.floor(Math.max(0, s - k - juminKiso(s)) / 1000) * 100;
  const a = fromShotoku(base, k), b = fromShotoku(after, k);
  const shotoku = Math.max(0, b.total - a.total), ju = Math.max(0, jumin(after) - jumin(base));
  return { shotoku, jumin: ju, total: shotoku + ju, rate: b.rate, kojo: k };
}
