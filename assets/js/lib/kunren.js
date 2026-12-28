// 求職者支援制度の職業訓練受講給付金（月10万円）を受け取れそうかの確認と額。DOM に触らない純粋関数。金額は円（月額）。
// 出典（2026年12月に原文を確認）: 厚生労働省「求職者支援制度のご案内」「求職者支援制度・訓練受講のしおり」「求職者支援制度があります！」（2025年4月版）
// 支給単位期間が28日未満のときの額は、今の公式資料に数字がない（「別途算定」）ので扱わない。

export const TEATE = 100000;
export const TSUSHO_MAX = 42500;
export const KISHUKU = 10700;
/** [本人の収入の上限, 世帯の収入の上限]。full は給付金の全部、fare は通所手当だけ。 */
export const LIMIT = { full: [80000, 300000], fare: [120000, 340000] };
export const SHISAN_MAX = 3000000;

const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(`${name}は0円以上で入れてください`); };

/** self=本人の月収（税引き前）、family=同じ世帯の家族の月収の合計、assets=世帯の金融資産。ほかは当てはまるかどうか。 */
export function kunren({ self, family = 0, assets = 0, koyo = false, estate = false, dup = false, before = false, fare = 0, lodging = false, months = 3 }) {
  yen(self, '本人の収入'); yen(family, '家族の収入'); yen(assets, '金融資産'); yen(fare, '交通費');
  if (!Number.isInteger(months) || months < 1 || months > 24) throw new Error('訓練の月数は1〜24の整数で入れてください');
  const house = self + family, ng = [];
  if (koyo) ng.push('koyo');
  if (assets > SHISAN_MAX) ng.push('assets');
  if (estate) ng.push('estate');
  if (dup) ng.push('dup');
  if (before) ng.push('before');
  const within = ([a, b]) => self <= a && house <= b;
  const kind = ng.length ? 'none' : within(LIMIT.full) ? 'full' : within(LIMIT.fare) ? 'fare' : 'none';
  if (kind !== 'full') { if (self > LIMIT.full[0]) ng.push('self'); if (house > LIMIT.full[1]) ng.push('house'); }
  const tsusho = kind === 'none' ? 0 : Math.min(Math.floor(fare), TSUSHO_MAX);
  const teate = kind === 'full' ? TEATE : 0, kishuku = kind === 'full' && lodging ? KISHUKU : 0;
  const monthly = teate + tsusho + kishuku;
  return { kind, ng, house, teate, tsusho, kishuku, monthly, total: monthly * months, cut: fare > TSUSHO_MAX && kind !== 'none' };
}
