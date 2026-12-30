// 評定平均と GPA。DOM に触らない純粋関数。
const int = (v, name, max) => { if (!Number.isInteger(v) || v < 0 || v > max) throw new Error(`${name}は0〜${max}の整数で入れてください`); return v; };
/** sum÷n を小数第2位で四捨五入して、10倍した整数で返す（小数の誤差を避けるため）。 */
export const round10 = (sum, n) => Math.floor((20 * sum + n) / (2 * n));
/** counts は { 5: 科目数, 4:…, 1:… }。 */
export function hyotei(counts) {
  let n = 0, sum = 0;
  for (const g of [5, 4, 3, 2, 1]) { const c = int(counts[g] ?? 0, `評定${g}の科目数`, 200); n += c; sum += c * g; }
  if (!n) throw new Error('科目数を1つ以上入れてください');
  return { n, sum, mean: sum / n, shown: round10(sum, n) / 10 };
}
/** 高校の調査書の「学習成績概評」。shown は全体の学習成績の状況（小数第1位まで）。
 * 文部科学省「大学入学者選抜実施要項」の区分：A 5.0〜4.3、B 4.2〜3.5、C 3.4〜2.7、D 2.6〜1.9、E 1.8以下。 */
export function gaihyo(shown) {
  const t = Math.round(shown * 10);
  return t >= 43 ? 'A' : t >= 35 ? 'B' : t >= 27 ? 'C' : t >= 19 ? 'D' : 'E';
}
/** 残り rest 科目で、四捨五入した平均が target（小数1けた）以上になるのに必要な、評定の合計の最小値。 */
export function needed({ n, sum }, rest, target) {
  int(rest, '残りの科目数', 200); if (!rest) throw new Error('残りの科目数を1以上で入れてください');
  const t = Math.round(target * 10); if (!Number.isFinite(target) || Math.abs(target * 10 - t) > 1e-9 || t < 10 || t > 50) throw new Error('目標は1.0〜5.0で、小数第1位まで入れてください');
  const total = n + rest; let r = Math.max(0, Math.ceil((2 * total * t - total) / 20) - sum);
  while (round10(sum + r, total) < t) r++;
  while (r > 0 && round10(sum + r - 1, total) >= t) r--;
  return { need: r, average: r / rest, status: r > 5 * rest ? 'impossible' : r <= rest ? 'sure' : 'ok', best: round10(sum + 5 * rest, total) / 10 };
}
/** rows は [{ point: 成績の点, credit: 単位数 }]。 */
export function gpa(rows) {
  let c = 0, s = 0;
  for (const { point, credit } of rows) {
    if (!Number.isFinite(credit) || credit < 0 || credit > 500) throw new Error('単位数は0〜500で入れてください');
    if (!Number.isFinite(point) || point < 0 || point > 10) throw new Error('成績の点は0〜10で入れてください');
    c += credit; s += credit * point;
  }
  if (!c) throw new Error('単位数を入れてください');
  return { credits: c, points: s, gpa: Math.round(s / c * 100 + 1e-9) / 100 };
}
