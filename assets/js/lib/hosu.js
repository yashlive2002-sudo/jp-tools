// 歩数・距離・時間・消費カロリー。DOM に触らない純粋関数。
// 出典（2026年12月に確認）: 厚生労働省「健康づくりのための身体活動・運動ガイド2023」
// - 歩く速さごとのメッツ（undo.js と同じ表）、1日の歩数の推奨（成人 約8,000歩以上、高齢者 約6,000歩以上）
/** [キー, 名前, 分速m, メッツ] */
export const SPEEDS = [['slow', 'ふつう（分速67m）', 67, 3.0], ['mid', 'ほどほど（分速80m）', 80, 3.5], ['fast', 'やや速歩き（分速93m）', 93, 4.3], ['brisk', '速歩き（分速107m）', 107, 5.0]];
const range = (v, lo, hi, name, unit) => { if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`${name}は${lo.toLocaleString('ja-JP')}〜${hi.toLocaleString('ja-JP')}${unit}で入れてください`); };
/** by: steps（歩）・km・min（分）のどれから計算するか。stride は歩幅(cm)。 */
export function walk({ by, value, stride, speed, weight }) {
  const s = SPEEDS.find(([k]) => k === speed); if (!s) throw new Error('速さを選んでください');
  range(stride, 20, 150, '歩幅', 'cm'); range(weight, 10, 300, '体重', 'kg');
  if (by === 'steps') range(value, 1, 200000, '歩数', '歩'); else if (by === 'km') range(value, 0.01, 100, '距離', 'km'); else if (by === 'min') range(value, 1, 1440, '時間', '分'); else throw new Error('計算のしかたを選んでください');
  const m = by === 'steps' ? (value * stride) / 100 : by === 'km' ? value * 1000 : value * s[2], minutes = m / s[2], k = (s[3] * minutes / 60) * weight;
  return { steps: (m * 100) / stride, km: m / 1000, minutes, total: k, extra: (k * (s[3] - 1)) / s[3], mets: s[3] };
}
