// 偏差値・平均・標準偏差の計算。DOM に触らない純粋関数。
import { dropSerialColumn } from './heikin.js';
// 偏差値 ＝ 50 ＋ 10 ×（得点 − 平均）÷ 標準偏差。標準偏差は、受けた人全員の得点から求める（n で割る）もの。
// 上位何%かは、得点が正規分布（左右対称の山の形）に従うとみなした目安。

const fin = (v, name) => { if (!Number.isFinite(v) || Math.abs(v) > 1e9) throw new Error(`${name}を数字で入れてください`); };
const checkSd = (sd) => { fin(sd, '標準偏差'); if (sd <= 0) throw new Error('標準偏差は0より大きい数で入れてください'); };

export function hensachi(score, mean, sd) {
  fin(score, '得点'); fin(mean, '平均点'); checkSd(sd);
  return 50 + (10 * (score - mean)) / sd;
}
/** その偏差値になる得点。 */
export function scoreFor(target, mean, sd) {
  fin(target, '偏差値'); fin(mean, '平均点'); checkSd(sd);
  return mean + ((target - 50) * sd) / 10;
}

/** 標準正規分布で z より上にある割合（0〜1）。級数と連分数で求める。 */
export function upperTail(z) {
  if (z < 0) return 1 - upperTail(-z);
  if (z > 38) return 0;
  const phi = Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
  if (z < 3) {
    let term = z, sum = z;
    for (let k = 1; k < 200 && term > 1e-17; k += 1) { term *= (z * z) / (2 * k + 1); sum += term; }
    return 0.5 - phi * sum;
  }
  let f = 0;
  for (let k = 100; k > 0; k -= 1) f = k / (z + f);
  return phi / (z + f);
}
/** 偏差値 h 以上の人の割合（%）の目安。 */
export const topPercent = (h) => upperTail((h - 50) / 10) * 100;

/** 得点の一覧を読む。改行・空白・カンマ・読点で区切る。表から貼り付けた「72点」は「点」を外して読む。
 * 得点は「85,100,100」のようにカンマで並べることがあるので、カンマは桁区切りにせず、いつも区切りにする。 */
export function parseScores(text) {
  const parts = dropSerialColumn(text).text.normalize('NFKC').replaceAll('−', '-').replace(/(\d)点/g, '$1 ').split(/[\s,、;]+/).filter(Boolean);
  const scores = parts.map(Number);
  const i = scores.findIndex((v) => !Number.isFinite(v) || Math.abs(v) > 1e9);
  if (i >= 0) throw new Error(`「${parts[i].slice(0, 20)}」を数字として読めません`);
  if (scores.length < 2) throw new Error('得点を2つ以上入れてください');
  if (scores.length > 2000) throw new Error('一度に計算できるのは2,000人までです');
  return scores;
}

/** 平均・標準偏差・中央値と、1人ずつの偏差値・順位（同点は同じ順位）。全員同じ点なら偏差値は全員50。 */
export function analyze(scores) {
  const n = scores.length;
  const mean = scores.reduce((a, b) => a + b, 0) / n;
  const variance = scores.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  const same = scores.every((s) => s === scores[0]);
  const sd = same ? 0 : Math.sqrt(variance);
  const sorted = [...scores].sort((a, b) => b - a);
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  return {
    n, mean, sd, median, max: sorted[0], min: sorted[n - 1],
    rows: scores.map((s) => ({ score: s, hensachi: same ? 50 : 50 + (10 * (s - mean)) / sd, rank: sorted.indexOf(s) + 1 })),
  };
}
