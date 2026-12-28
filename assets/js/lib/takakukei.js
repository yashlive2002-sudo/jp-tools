// 多角形の内角・外角・対角線の計算。DOM に触らない純粋関数。角度は度。
export const MAX_N = 1000000;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const EPS = 1e-9;

/** n角形の内角の和・対角線の本数と、正n角形の1つの内角・外角。割り切れない角度のために分数（分子, 分母）も返す。 */
export function polygon(n) {
  if (!Number.isInteger(n) || n < 3 || n > MAX_N) throw new Error('角の数は3〜1,000,000の整数で入れてください');
  const sum = 180 * (n - 2), frac = (p) => { const g = gcd(p, n); return [p / g, n / g]; };
  return { n, sum, inner: sum / n, outer: 360 / n, innerFrac: frac(sum), outerFrac: frac(360), diagonals: (n * (n - 3)) / 2, fromOne: n - 3, triangles: n - 2 };
}

/** 辺の長さが side の正n角形の面積。 */
export function area(n, side) {
  if (!Number.isFinite(side) || side <= 0 || side > 1e9) throw new Error('辺の長さは0より大きく、10億以下で入れてください');
  return (polygon(n).n * side * side) / (4 * Math.tan(Math.PI / n));
}

/** kind: inner=正多角形の1つの内角 / outer=1つの外角 / sum=内角の和 から、何角形かを求める。
 * places は入力した小数の桁数。「128.57」のように丸めた値は、その桁で一致すれば正n角形とみなす。 */
export function fromAngle(kind, value, places = 0) {
  if (!Number.isFinite(value)) throw new Error('角度を入れてください');
  if (kind === 'sum') {
    if (value < 180 || value % 180 !== 0) throw new Error('内角の和は、180度の倍数（180・360・540…）になります');
    return polygon(value / 180 + 2);
  }
  const outer = kind === 'inner' ? 180 - value : value;
  if (kind === 'inner' ? value < 60 - EPS || value >= 180 : value <= 0 || value > 120 + EPS) throw new Error(kind === 'inner' ? '正多角形の1つの内角は、60度以上180度より小さい角度です' : '正多角形の1つの外角は、0度より大きく120度以下です');
  const n = Math.round(360 / outer);
  if (n > MAX_N) throw new Error('角の数が100万をこえます');
  const tol = places > 0 ? 0.5 * 10 ** -places + EPS : EPS;
  if (n < 3 || Math.abs(360 / n - outer) > tol) throw new Error('その角度の正多角形はありません（360を外角で割ると、整数になりません）');
  // 丸めた値が、となりの正多角形にも当てはまるときは、1つに決められない
  const fits = (m) => Math.abs(360 / m - outer) <= tol;
  if (Math.abs(360 / n - outer) > EPS && (fits(n - 1) || fits(n + 1))) throw new Error('その角度に近い正多角形がいくつもあり、1つに決まりません。小数をもう少し細かく入れてください');
  return polygon(n);
}

/** 貼り付けた文字から角度の並びを読む。全角、「度」「°」、読点の区切りに対応。 */
export function parseAngles(text) {
  const parts = String(text).normalize('NFKC').replace(/[°度]/g, ' ').split(/[\s,、;]+/).filter(Boolean);
  return parts.map((p) => {
    if (!/^\d+(\.\d+)?$/.test(p)) throw new Error(`「${p.slice(0, 20)}」は角度として読めません。数字を空白かカンマで区切ってください`);
    return Number(p);
  });
}

/** 1つだけわからない内角を求める。角の数は、わかっている角の数＋1。 */
export function missing(angles) {
  if (angles.length < 2) throw new Error('わかっている角を2つ以上入れてください');
  if (angles.length > 999) throw new Error('角は999個までで入れてください');
  if (angles.some((a) => !(a > 0 && a < 360) || a === 180)) throw new Error('内角は、0度より大きく360度より小さい角度（180度をのぞく）で入れてください');
  const n = angles.length + 1, { sum } = polygon(n), known = Math.round(angles.reduce((a, b) => a + b, 0) * 1e8) / 1e8, x = Math.round((sum - known) * 1e8) / 1e8;
  if (!(x > 0 && x < 360) || x === 180) throw new Error(`${n}角形の内角の和は${sum.toLocaleString('ja-JP')}度です。残りが${x.toLocaleString('ja-JP')}度になるので、角度の数と値を確かめてください`);
  return { n, sum, known, x };
}
