// 平方根と二次方程式。DOM に触らない純粋関数。
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const M = '−';
const s = (n) => (n < 0 ? `${M}${Math.abs(n).toLocaleString('ja-JP')}` : n.toLocaleString('ja-JP'));

/** √n を k√m にする（n は0以上の整数）。 */
export function simplify(n) {
  if (!Number.isInteger(n) || n < 0 || n > 1e13) throw new Error('0以上の整数（10兆まで）で入れてください');
  if (n === 0) return { k: 0, m: 1 };
  const r = Math.round(Math.sqrt(n));
  if (r * r === n) return { k: r, m: 1 };
  let k = 1, m = n;
  for (let p = 2; p * p <= m; p += p === 2 ? 1 : 2) while (m % (p * p) === 0) { m /= p * p; k *= p; }
  return { k, m };
}
export const rootText = ({ k, m }) => (m === 1 ? s(k) : `${k === 1 ? '' : s(k)}√${m.toLocaleString('ja-JP')}`);

const frac = (n, d) => { const g = gcd(n, d) || 1, t = d < 0 ? -1 : 1; n = (t * n) / g; d = (t * d) / g; return d === 1 ? s(n === 0 ? 0 : n) : `${s(n)}/${s(d)}`; };
/** 小数をふくむ係数を、同じ倍率で整数にして約分する。 */
export function toInts(list) {
  for (const v of list) if (!Number.isFinite(v) || Math.abs(v) > 1e6) throw new Error('係数は、−100万〜100万の数で入れてください');
  let e = 1;
  while (e <= 1e4 && !list.every((v) => Math.abs(v * e - Math.round(v * e)) < 1e-7 * Math.max(1, Math.abs(v * e)))) e *= 10;
  if (e > 1e3) throw new Error('小数は、小数第3位までで入れてください');
  const a = list.map((v) => Math.round(v * e)), g = a.reduce(gcd, 0) || 1;
  if (a.some((v) => Math.abs(v / g) > 1e6)) throw new Error('係数の桁が多すぎます。小数の桁を減らしてください');
  return a.map((v) => v / g + 0);
}

/** ax² + bx + c = 0 を解く。a・b・c は約分した整数の係数、vertex は y = ax² + bx + c のグラフの頂点（元の係数で）。 */
export function solve(a0, b0, c0) {
  if (a0 === 0) throw new Error('x² の係数（a）は、0以外の数で入れてください');
  let [a, b, c] = toInts([a0, b0, c0]);
  if (a < 0) [a, b, c] = [-a, -b || 0, -c || 0];
  const D = b * b - 4 * a * c, root = simplify(Math.abs(D)), base = { a, b, c, D, vertex: [frac(-b, 2 * a), c0 - (b0 * b0) / (4 * a0) + 0] };
  if (D === 0) return { ...base, kind: 'double', exact: [frac(-b, 2 * a)], values: [-b / (2 * a) + 0] };
  const g = gcd(gcd(b, root.k), 2 * a), p = -b / g || 0, k = root.k / g, d = (2 * a) / g;
  const form = (im) => { const r = `${k === 1 && (root.m !== 1 || im) ? '' : s(k)}${root.m === 1 ? '' : `√${root.m.toLocaleString('ja-JP')}`}${im ? (root.m === 1 ? 'i' : ' i') : ''}`, top = p === 0 ? `±${r}` : `${s(p)} ± ${r}`; return d === 1 ? top : p === 0 ? `±${r}/${s(d)}` : `(${top})/${s(d)}`; };
  if (D < 0) return { ...base, kind: 'none', exact: [form(true)], values: [] };
  // 桁落ちを避けて小さいほうの解を出す
  const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(D)) / 2, v = [q / a, c === 0 && q === 0 ? 0 : c / q].map((x) => x + 0).sort((x, y) => x - y);
  const exact = root.m === 1 ? [frac(-b - root.k, 2 * a), frac(-b + root.k, 2 * a)] : [form(false)];
  return { ...base, kind: 'two', rational: root.m === 1, exact, values: v };
}
