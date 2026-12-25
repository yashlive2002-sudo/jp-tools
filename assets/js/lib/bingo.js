// ビンゴカード（1〜75、5×5、まん中は FREE）と番号の抽選。DOM に触らない純粋関数。
import { secureInt, shuffle } from './kuji.js';
/** 縦の列ごとに B=1〜15、I=16〜30、N=31〜45、G=46〜60、O=61〜75。5行×5列で返す。FREE は 0。 */
export function card(rand = secureInt) {
  const cols = Array.from({ length: 5 }, (_, c) => shuffle(Array.from({ length: 15 }, (_, i) => c * 15 + i + 1), rand).slice(0, 5));
  cols[2][2] = 0;
  return Array.from({ length: 5 }, (_, r) => cols.map((c) => c[r]));
}
export function cards(count, rand = secureInt) {
  if (!Number.isInteger(count) || count < 1 || count > 200) throw new Error('カードは1〜200枚で入れてください');
  const seen = new Set(), out = [];
  while (out.length < count) { const c = card(rand), k = c.join(); if (!seen.has(k)) { seen.add(k); out.push(c); } }
  return out;
}
export const drawOrder = (rand = secureInt) => shuffle(Array.from({ length: 75 }, (_, i) => i + 1), rand);
/** たて5・よこ5・ななめ2。各列は [行, 列] の5マス。 */
export const LINES = [0, 1, 2, 3, 4].flatMap((i) => [[0, 1, 2, 3, 4].map((j) => [i, j]), [0, 1, 2, 3, 4].map((j) => [j, i])])
  .concat([[0, 1, 2, 3, 4].map((i) => [i, i]), [0, 1, 2, 3, 4].map((i) => [i, 4 - i])]);
/** この順番で番号が出たとき、カードが何個目でビンゴになるか。pos[番号] は何個目に出るか（FREE の 0 は 0）。 */
export const bingoAt = (c, pos) => Math.min(...LINES.map((l) => Math.max(...l.map(([r, k]) => pos[c[r][k]]))));
/** people 人が1枚ずつ持つとき、1・3・5人目のビンゴが何個目で出るか（trials 回ためした中央値）。 */
export function simulate(people, trials, rand) {
  const rec = [[], [], []];
  for (let t = 0; t < trials; t++) {
    const pos = [0]; drawOrder(rand).forEach((n, i) => { pos[n] = i + 1; });
    const at = Array.from({ length: people }, () => bingoAt(card(rand), pos)).sort((a, b) => a - b);
    [0, 2, 4].forEach((k, i) => { if (k < people) rec[i].push(at[k]); });
  }
  return rec.map((a) => (a.length ? a.sort((x, y) => x - y)[Math.floor(a.length / 2)] : null));
}
/** simulate(人数, 2000回) の結果。[人数, 1人目, 3人目, 5人目]。毎回の組み立てで計算すると遅いので、値を置く（テストで計算し直して確かめる）。 */
export const SPEED = [[10, 26, 35, 41], [20, 23, 30, 34], [30, 21, 27, 31], [50, 19, 24, 28], [100, 16, 21, 24]];
