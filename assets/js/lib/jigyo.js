// 個人事業主（事業の所得だけの人）の所得税・住民税と手取りの目安。令和8年分。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）: 国税庁 No.1199（基礎控除）、No.2260（税率）、No.2072（青色申告特別控除）、日本年金機構（国民年金保険料）
// 住民税は年収の計算（nenshu.js）と同じ式の目安。個人事業税・消費税は入れていない。
import { kisoKojo, shotokuzei, juminzei } from './nenshu.js';
import { PREMIUM_R8 } from './kokunen.js';

export const NENKIN_YEAR = PREMIUM_R8 * 12;
export const AOIRO = [750000, 650000, 550000, 100000, 0];

export function jigyo({ sales, expenses = 0, aoiro = 0, nenkin = NENKIN_YEAR, kokuho = 0, other = 0 }) {
  for (const [v, name] of [[sales, '売上'], [expenses, '経費'], [nenkin, '国民年金'], [kokuho, '国民健康保険料'], [other, 'そのほかの控除']]) {
    if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(`${name}は0円以上で入れてください`);
  }
  if (!AOIRO.includes(aoiro)) throw new Error('申告の方法を選んでください');
  const profit = sales - expenses;
  const special = Math.min(aoiro, Math.max(0, profit)); // 黒字の額が限度
  const shotoku = Math.max(0, profit - special);
  if (shotoku > 23500000) throw new Error('所得が2,350万円を超える場合は、このツールの対象外です');
  const shakai = nenkin + kokuho, kiso = kisoKojo(shotoku);
  const kazei = Math.floor(Math.max(0, shotoku - shakai - kiso - other) / 1000) * 1000;
  const tax = shotokuzei(kazei);
  const jumin = juminzei({ shotoku, kojo: shakai + 430000 + other, diff: 50000, people: 0 });
  return { profit, special, shotoku, shakai, kiso, kazei, tax, jumin: jumin.total, net: profit - shakai - tax - jumin.total };
}
