// 順列・組合せ（BigIntで正確に）。DOM に触らない純粋関数。
export const MAX = 1000;
const chk = (n, r) => { for (const v of [n, r]) if (!Number.isInteger(v) || v < 0 || v > MAX) throw new Error(`n と r は、0〜${MAX.toLocaleString('ja-JP')}の整数で入れてください`); };
/** 順列 nPr：n個からr個を選んで並べる。 */
export function perm(n, r) { chk(n, r); if (r > n) return 0n; let x = 1n; for (let i = 0; i < r; i++) x *= BigInt(n - i); return x; }
/** 組合せ nCr：n個からr個を選ぶ（順番は関係ない）。 */
export function comb(n, r) { chk(n, r); if (r > n) return 0n; const k = Math.min(r, n - r); let x = 1n; for (let i = 1; i <= k; i++) x = (x * BigInt(n - k + i)) / BigInt(i); return x; }
/** 重複順列 n^r：同じものを何回選んでもよく、並べる。 */
export function permRep(n, r) { chk(n, r); return BigInt(n) ** BigInt(r); }
/** 重複組合せ nHr：同じものを何回選んでもよく、順番は関係ない。 */
export function combRep(n, r) { chk(n, r); if (r === 0) return 1n; if (n === 0) return 0n; const t = n + r - 1; let x = 1n; const k = Math.min(r, t - r); for (let i = 1; i <= k; i++) x = (x * BigInt(t - k + i)) / BigInt(i); return x; }
export const fact = (n) => perm(n, n);
/** 円順列（回して同じになるものは1つと数える）。 */
export const circle = (n) => { chk(n, 0); if (n < 1) throw new Error('n は1以上で入れてください'); return fact(n - 1); };
/** 大きい数の読みやすい形。20桁より大きいときは「約1.23×10^50」。 */
export function text(x) { const s = x.toString(); if (s.length <= 20) return x.toLocaleString('ja-JP');
  const d = Math.round(Number(s.slice(0, 8)) / 1e4), up = d === 10000; return `約${up ? '1.000' : `${String(d)[0]}.${String(d).slice(1)}`} × 10^${s.length - 1 + (up ? 1 : 0)}`;
}
