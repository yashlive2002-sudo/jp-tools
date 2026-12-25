// PFCバランス（たんぱく質・脂質・炭水化物）。DOM に触らない純粋関数。
//
// 出典（2026年12月に原文の表を確認）: 厚生労働省「日本人の食事摂取基準（2025年版）」エネルギー産生栄養素バランス
//   https://www.mhlw.go.jp/content/10904750/001316465.pdf （149ページの表。男女とも同じ値）
export const KCAL = { p: 4, f: 9, c: 4 };
export const NAMES = { p: 'たんぱく質', f: '脂質', c: '炭水化物' };
/** 目標量（エネルギーに占める割合%）。飽和脂肪酸 sat は上限。 */
export const GROUPS = {
  a1: { label: '1〜2歳', p: [13, 20], sat: null }, a3: { label: '3〜14歳', p: [13, 20], sat: 10 }, a15: { label: '15〜17歳', p: [13, 20], sat: 9 },
  a18: { label: '18〜49歳', p: [13, 20], sat: 7 }, a50: { label: '50〜64歳', p: [14, 20], sat: 7 }, a65: { label: '65歳以上', p: [15, 20], sat: 7 },
  n1: { label: '妊娠初期・中期', p: [13, 20], sat: 7 }, n3: { label: '妊娠後期・授乳中', p: [15, 20], sat: 7 },
};
export const target = (g) => ({ p: GROUPS[g].p, f: [20, 30], c: [50, 65] });
const grams = (kcal, pct, k) => (kcal * pct) / 100 / KCAL[k];

/** 1日のカロリーと割合（%）から、グラムを出す。炭水化物は残り。 */
export function fromKcal({ kcal, p, f, group = 'a18' }) {
  if (!(kcal >= 300 && kcal <= 10000)) throw new Error('カロリーは300〜10,000kcalで入れてください');
  for (const v of [p, f]) if (!(v >= 0 && v <= 100)) throw new Error('割合は0〜100%で入れてください');
  const c = Math.round((100 - p - f) * 100) / 100;
  if (c < 0) throw new Error('たんぱく質と脂質の合計が100%を超えています');
  const t = target(group), pct = { p, f, c };
  return Object.keys(KCAL).map((k) => ({ k, pct: pct[k], g: grams(kcal, pct[k], k), range: t[k].map((x) => grams(kcal, x, k)), target: t[k], judge: judge(pct[k], t[k]) }));
}
export const judge = (x, [lo, hi]) => (x < lo ? 'low' : x > hi ? 'high' : 'ok');

/** 食べた量（g）から、カロリーと割合を出す。 */
export function fromGrams({ p, f, c, group = 'a18' }) {
  const g = { p, f, c };
  for (const v of Object.values(g)) if (!(v >= 0 && v <= 5000)) throw new Error('量は0〜5,000gで入れてください');
  const kcal = p * 4 + f * 9 + c * 4;
  if (kcal === 0) throw new Error('食べた量を入れてください');
  const t = target(group);
  return { kcal, rows: Object.keys(KCAL).map((k) => { const pct = Math.round(((g[k] * KCAL[k]) / kcal) * 1000) / 10; return { k, g: g[k], pct, target: t[k], judge: judge(pct, t[k]) }; }) };
}
