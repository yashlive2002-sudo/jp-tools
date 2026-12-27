// 生命保険料控除と地震保険料控除をまとめて計算し、減る税金の目安を出す。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：国税庁 No.1140・No.1145（所得税）、西宮市「所得控除の種類」（住民税）。
import { seimeiKubun, seimeiKojo } from './kojo.js';
import { jishinKojo } from './nencho.js';

/** 所得税の税率（%）と、課税される所得金額の目安（国税庁 No.2260）。 */
export const RATES = [
  [5, '195万円未満'], [10, '195万〜330万円未満'], [20, '330万〜695万円未満'], [23, '695万〜900万円未満'],
  [33, '900万〜1,800万円未満'], [40, '1,800万〜4,000万円未満'], [45, '4,000万円以上'],
];

/** 地震保険料控除（住民税）。old は旧長期損害保険料。 */
export function jishinJumin(paid, old = 0) {
  for (const v of [paid, old]) if (!Number.isFinite(v) || v < 0) throw new Error('地震保険料は0円以上で入れてください');
  const o = old <= 5000 ? old : old <= 15000 ? old / 2 + 2500 : 10000;
  return Math.min(25000, Math.ceil(Math.min(paid / 2, 25000) + o));
}

/** 控除額と、減る税金の目安。rate は所得税率（%）。住民税の所得割は10%で計算する。 */
export function hokenryoKojo({ life = {}, under23 = false, jishin = 0, choki = 0, rate = 10 } = {}) {
  if (!RATES.some(([r]) => r === rate)) throw new Error('所得税の率を選んでください');
  const kubun = seimeiKubun(life, under23), seimei = seimeiKojo(life, under23);
  const quake = [jishinKojo(jishin, choki), jishinJumin(jishin, choki)];
  const total = [seimei[0] + quake[0], seimei[1] + quake[1]];
  // 復興特別所得税（2.1%）こみ。整数で計算して、誤差で1円ずれないようにする
  const shotokuzei = Math.floor((total[0] * rate * 1021) / 100000), juminzei = Math.floor(total[1] / 10);
  return { kubun, seimei, jishin: quake, total, shotokuzei, juminzei, saved: shotokuzei + juminzei };
}
