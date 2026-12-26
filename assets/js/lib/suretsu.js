// 数列（等差・等比）の第n項と和。分数のまま BigInt で計算するので誤差が出ない。DOM に触らない純粋関数。
import { F, subF, mulF, divF, text } from './renritsu.js';
const abs = (n) => (n < 0n ? -n : n), I = (n) => F(BigInt(n)), addF = (a, b) => subF(a, F(-b.n, b.d));
const count = (n, max, name = 'n') => { if (!Number.isInteger(n) || n < 1 || n > max) throw new Error(`${name}は1〜${max.toLocaleString('ja-JP')}の整数で入れてください`); };
export function powF(r, k) { return F(r.n ** BigInt(k), r.d ** BigInt(k)); }

/** 等差数列。a: 初項、d: 公差。 */
export function tousa(a, d, n) {
  count(n, 100000);
  const at = (k) => addF(a, mulF(d, I(k - 1))), last = at(n), sum = divF(mulF(I(n), addF(a, last)), I(2));
  return { last, sum, at, b: subF(a, d) };
}
/** 第p項が A、第q項が B の等差数列の初項と公差。 */
export function fromTwo(p, A, q, B) {
  count(p, 100000, '項の番号'); count(q, 100000, '項の番号');
  if (p === q) throw new Error('2つの項の番号は、別の数にしてください');
  const d = divF(subF(B, A), I(q - p)); return { d, a: subF(A, mulF(d, I(p - 1))) };
}
/** 等比数列。a: 初項、r: 公比。limit は、ずっと足し続けたときの和（−1より大きく1より小さい公比だけ）。 */
export function touhi(a, r, n) {
  count(n, 200);
  const at = (k) => mulF(a, powF(r, k - 1)), one = r.n === r.d;
  const sum = one ? mulF(a, I(n)) : divF(mulF(a, subF(powF(r, n), I(1))), subF(r, I(1)));
  return { last: at(n), sum, at, one, limit: abs(r.n) < r.d ? divF(a, subF(I(1), r)) : null };
}
/** 1〜n の和、2乗の和、3乗の和、奇数n個の和、偶数n個の和。 */
export function sums(n) {
  count(n, 1000000); const k = BigInt(n), s = (k * (k + 1n)) / 2n;
  return { one: s, two: (k * (k + 1n) * (2n * k + 1n)) / 6n, three: s * s, odd: k * k, even: k * (k + 1n) };
}
/** けたの多い数を「約1.27×10の30乗」の形にする。 */
export function sci({ n, d }) {
  const a = abs(n); let e = String(a).length - String(d).length; const q = (x) => (x <= 0 ? (a * 10n ** BigInt(-x)) / d : a / (d * 10n ** BigInt(x)));
  if (q(e) === 0n) e -= 1;
  let m = (q(e - 4) + 5n) / 10n; if (m >= 10000n) { m /= 10n; e += 1; }
  const s = String(m); if (e >= -3 && e <= 9) return `約${n < 0n ? '−' : ''}${(Number((a * 10n ** 12n) / d) / 1e12).toLocaleString('ja-JP', { maximumFractionDigits: 6 })}`;
  return `約${n < 0n ? '−' : ''}${s[0]}.${s.slice(1)} × 10の${e < 0 ? `−${-e}` : e}乗`;
}
/** 3けたごとに区切る。分数はそのまま。長すぎる数は指数の形。 */
export function show(v) {
  if (String(abs(v.n)).length > 24 || String(v.d).length > 24) return sci(v);
  return v.d === 1n ? `${v.n < 0n ? '−' : ''}${abs(v.n).toLocaleString('ja-JP')}` : text(v);
}
/** 式の中に入れる形。マイナスと分数はかっこで囲む。 */
export const inner = (v) => (v.n < 0n || v.d !== 1n ? `(${text(v)})` : text(v));
/** 等差数列の一般項「3n ＋ 2」。 */
export function general({ d, b }) {
  const s = d.n === 0n ? '' : `${d.n < 0n ? '−' : ''}${abs(d.n) === 1n && d.d === 1n ? '' : d.d === 1n ? abs(d.n) : `(${abs(d.n)}/${d.d})`}n`;
  return !s ? text(b) : b.n === 0n ? s : `${s} ${b.n < 0n ? '−' : '＋'} ${text(F(abs(b.n), b.d))}`;
}
