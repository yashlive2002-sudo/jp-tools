// 同じ確率を何回もくり返すときの確率（ガチャ・くじ・サイコロ）。DOM に触らない純粋関数。p は1回の確率（0〜1）。
const chk = (p, n) => {
  if (!(p > 0 && p <= 1)) throw new Error('1回の確率は、0%より大きく100%以下で入れてください');
  if (n !== undefined && (!Number.isInteger(n) || n < 1 || n > 1e6)) throw new Error('回数は1〜100万の整数で入れてください');
};
/** n回のうち、少なくとも1回当たる確率。 */
export function once(p, n) { chk(p, n); return p === 1 ? 1 : -Math.expm1(n * Math.log1p(-p)); }
/** n回のうち、ちょうどk回当たる確率。 */
export function exactly(p, n, k) {
  chk(p, n); if (!Number.isInteger(k) || k < 0) throw new Error('当たる回数は0以上の整数で入れてください');
  if (k > n) return 0; if (p === 1) return k === n ? 1 : 0;
  let l = k * Math.log(p) + (n - k) * Math.log1p(-p); const m = Math.min(k, n - k);
  for (let i = 1; i <= m; i++) l += Math.log(n - m + i) - Math.log(i);
  return Math.exp(l);
}
/** n回のうち、k回以上当たる確率。 */
export function atLeast(p, n, k) { if (k <= 0) return 1; let s = 0; for (let i = 0; i < k && i <= n; i++) s += exactly(p, n, i); return Math.max(0, 1 - s); }
/** 当たる確率が goal（0〜1）以上になる、いちばん少ない回数。確率がとても小さいと100万回を超えるので、once の回数の上限は使わない。 */
export function tries(p, goal) { chk(p); if (p === 1 || p >= goal) return 1; const at = (n) => -Math.expm1(n * Math.log1p(-p)); let n = Math.max(1, Math.ceil(Math.log1p(-goal) / Math.log1p(-p)) - 2); while (at(n) < goal - 1e-12) n++; return n; }
