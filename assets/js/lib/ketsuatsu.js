// 血圧の平均。DOM に触らない純粋関数。単位は mmHg。
// 出典（2026年12月に原文を確認）: 厚生労働省「日本人の食事摂取基準（2020年版）」高血圧の章（診察室血圧 140/90以上、家庭血圧 135/85以上が高血圧の定義、家庭血圧の正常は 115/75未満）、
//   協会けんぽ山口支部「高血圧」（家庭での測り方。朝・夜、週5日以上）
export const HIGH = { home: { up: 135, down: 85 }, clinic: { up: 140, down: 90 } };
export const NORMAL = { home: { up: 115, down: 75 }, clinic: { up: 120, down: 80 } };
/** 1回分 [上, 下]。両方空なら null。 */
export function pair(up, down, name) {
  if (up === null && down === null) return null;
  if (up === null || down === null) throw new Error(`${name}は、上と下の両方を入れてください`);
  if (!(up >= 50 && up <= 300) || !(down >= 20 && down <= 200)) throw new Error(`${name}の数字を確かめてください（上は50〜300、下は20〜200）`);
  if (up <= down) throw new Error(`${name}は、上の血圧が下の血圧より大きくなるように入れてください`);
  return [up, down];
}
/** list: [上, 下] の並び（null は飛ばす）。平均は小数第1位まで（四捨五入）。1つもなければ null。 */
export function average(list) {
  const a = list.filter(Boolean); if (!a.length) return null;
  const m = (i) => Math.round((a.reduce((s, v) => s + v[i], 0) * 10) / a.length) / 10;
  return { n: a.length, up: m(0), down: m(1) };
}
/** 'high'（高血圧の基準以上）/ 'normal'（正常血圧）/ 'mid'（その間）。上と下のどちらかでも基準以上なら high。 */
export function level({ up, down }, place = 'home') {
  const h = HIGH[place], n = NORMAL[place]; return up >= h.up || down >= h.down ? 'high' : up < n.up && down < n.down ? 'normal' : 'mid';
}
