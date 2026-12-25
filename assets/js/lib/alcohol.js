// お酒の純アルコール量。DOM に触らない純粋関数。
// 出典（2026年12月に確認）: 厚生労働省「健康に配慮した飲酒に関するガイドライン」 純アルコール量(g) ＝ 量(ml) × 度数/100 × 0.8
export const DENSITY = 0.8;
/** 生活習慣病のリスクを高める量（1日あたり、g）。 */
export const RISK = { male: 40, female: 20 };
/** [名前, 1杯の量(ml), 度数(%)] */
export const DRINKS = [
  ['ビール・発泡酒 350ml缶', 350, 5], ['ビール 500ml缶', 500, 5], ['ビール 中ジョッキ', 400, 5],
  ['チューハイ 350ml缶（5%）', 350, 5], ['チューハイ 350ml缶（9%）', 350, 9], ['日本酒 1合', 180, 15],
  ['ワイン グラス1杯', 120, 12], ['焼酎（25度）0.5合', 90, 25], ['ウイスキー ダブル', 60, 43], ['ハイボール 350ml缶（7%）', 350, 7],
];
export function grams(ml, percent) {
  if (!Number.isFinite(ml) || ml < 0 || ml > 100000) throw new Error('量は0ml以上で入れてください');
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw new Error('度数は0〜100%で入れてください');
  return (ml * percent * DENSITY) / 100;
}
/** items は [ml, 度数, 杯数] のリスト。days は1週間に飲む日数。 */
export function total(items, days = 1) {
  if (!Number.isInteger(days) || days < 0 || days > 7) throw new Error('飲む日数は0〜7日で入れてください');
  const day = items.reduce((a, [ml, p, n]) => { if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('杯数は0〜100で入れてください'); return a + grams(ml, p) * n; }, 0);
  return { day, week: day * days, average: (day * days) / 7 };
}
/** g に収まる量（ml）。 */
export const mlFor = (g, percent) => { if (!(percent > 0)) throw new Error('度数は0より大きい数で入れてください'); return (g * 100) / (percent * DENSITY); };
