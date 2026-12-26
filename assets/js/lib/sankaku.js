// 三角形の計算。DOM に触らない純粋関数。角度は度。辺 a・b・c の向かいの角が A・B・C。
import { simplify, rootText } from './niji.js';
const D = Math.PI / 180, clamp = (v) => Math.max(-1, Math.min(1, v)), E = 1e-9;
const side = (v, n) => { if (!(v > 0 && v <= 1e6)) throw new Error(`${n}は、0より大きく100万以下の数で入れてください`); return v; };
const angle = (v, n) => { if (!(v > 0 && v < 180)) throw new Error(`${n}は、0度より大きく180度より小さい数で入れてください`); return v; };
/** 三角比。30度・45度などの切りのよい角は、誤差のない値にする。 */
export const sin = (d) => { const r = ((d % 360) + 360) % 360; return r % 180 === 0 ? 0 : r === 90 ? 1 : r === 270 ? -1 : r === 30 || r === 150 ? 0.5 : r === 210 || r === 330 ? -0.5 : Math.sin(r * D); };
export const cos = (d) => sin(d + 90);
/** tan。90度・270度では null。 */
export const tan = (d) => { const c = cos(d), s = sin(d); return c === 0 ? null : Math.abs(Math.abs(s) - Math.abs(c)) < 1e-14 ? Math.sign(s * c) : s / c; };
const make = (a, b, c, A, B, C) => ({ a, b, c, A, B, C, area: heron(a, b, c), around: a + b + c });
/** ヘロンの公式（細長い三角形でも誤差が出にくい並べ方）。 */
export function heron(...s) { const [a, b, c] = s.sort((x, y) => y - x); return Math.sqrt(Math.max(0, (a + (b + c)) * (c - (a - b)) * (c + (a - b)) * (a + (b - c)))) / 4; }
/** 直角三角形。a・b は直角をはさむ辺、c は斜辺。1つだけ null。exact は √ の形（3つとも整数で、辺が無理数のとき）。 */
export function right({ a, b, c }) {
  if ([a, b, c].filter((v) => v === null).length !== 1) throw new Error('3つの辺のうち、わかっている2つだけを入れてください（求める辺は空けておく）');
  const miss = a === null ? 'a' : b === null ? 'b' : 'c'; if (a !== null) side(a, '辺a'); if (b !== null) side(b, '辺b'); if (c !== null) side(c, '斜辺c');
  if (miss !== 'c' && c <= (a ?? b)) throw new Error('斜辺cは、ほかの辺より長い数で入れてください');
  const k = a ?? b, sq = miss === 'c' ? a * a + b * b : (c - k) * (c + k), v = miss === 'c' ? Math.hypot(a, b) : Math.sqrt(sq), whole = [a, b, c].filter((x) => x !== null).every(Number.isInteger) && sq <= 1e13;
  const t = { a, b, c, [miss]: v }, A = Math.atan2(t.a, t.b) / D; return { ...make(t.a, t.b, t.c, A, 90 - A, 90), area: (t.a * t.b) / 2, miss, square: sq, exact: whole ? rootText(simplify(sq)) : null };
}
export function sss(a, b, c) {
  side(a, '辺a'); side(b, '辺b'); side(c, '辺c'); const m = Math.max(a, b, c); if (a + b + c - 2 * m <= m * E) throw new Error('この3つの長さでは三角形になりません（いちばん長い辺は、ほかの2つの合計より短いことが必要です）');
  const area = heron(a, b, c), g = (x, y, z) => Math.atan2(4 * area, y * y + z * z - x * x) / D, f = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v); return make(a, b, c, f(g(a, b, c)), f(g(b, a, c)), f(g(c, a, b)));
}
/** 2辺 b・c と、その間の角 A。 */
export function sas(b, c, A) { side(b, '辺b'); side(c, '辺c'); angle(A, '角A'); const a = Math.sqrt((b - c) ** 2 + 2 * b * c * (1 - cos(A))); return { ...sss(a, b, c), A }; }
/** 1辺 c と、その両はしの角 A・B。 */
export function asa(c, A, B) {
  side(c, '辺c'); angle(A, '角A'); angle(B, '角B'); const C = 180 - A - B; if (C <= E) throw new Error('2つの角の合計は、180度より小さくしてください');
  const k = c / sin(C); return make(k * sin(A), k * sin(B), c, A, B, C);
}
/** 2辺 a・b と、辺a の向かいの角 A。答えは0〜2個。 */
export function ssa(a, b, A) {
  side(a, '辺a'); side(b, '辺b'); angle(A, '角A'); const s = (b * sin(A)) / a; if (s > 1 + E || (A >= 90 && a <= b)) return [];
  const B = s > 1 - E ? 90 : Math.asin(clamp(s)) / D, at = (B1) => { const C = 180 - A - B1; return make(a, b, (a * sin(C)) / sin(A), A, B1, C); };
  return B === 90 || a >= b * (1 - 1e-12) ? [at(B)] : [at(B), at(180 - B)];
}
/** 座標の3点 [x, y]。面積は座標から直接出す。点は A・B・C の順。 */
export function points(A, B, C) {
  const P = [A, B, C]; if (P.flat().some((v) => !Number.isFinite(v) || Math.abs(v) > 1e5)) throw new Error('座標は、−10万〜10万の数で入れてください');
  const area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), s = [d(B, C), d(C, A), d(A, B)];
  if (area <= Math.max(...s) ** 2 * E) throw new Error('3つの点が一直線に並んでいるか、同じ点があるので、三角形になりません'); return { ...sss(...s), area };
}
/** 三角形の種類。 */
export function kind({ a, b, c, A, B, C }) {
  const near = (x, y) => Math.abs(x - y) <= Math.max(x, y) * 1e-7, eq = [near(a, b), near(b, c), near(a, c)].filter(Boolean).length, m = Math.max(A, B, C);
  if (eq >= 2) return '正三角形'; const r = Math.abs(m - 90) < 1e-6; return `${eq ? (r ? '直角二等辺三角形' : '二等辺三角形') : r ? '直角三角形' : m > 90 ? '鈍角三角形' : '鋭角三角形'}`;
}
/** 図。A を左下、B を右下に置く。 */
export function figure(t) {
  const P = [[0, 0], [t.c, 0], [t.b * cos(t.A), t.b * sin(t.A)]], x0 = Math.min(...P.map((p) => p[0])), x1 = Math.max(...P.map((p) => p[0])), h = P[2][1], k = Math.min(230 / (x1 - x0), 150 / h), W = 300, H = Math.max(40, h * k) + 50, ox = (W - (x1 - x0) * k) / 2;
  const q = P.map(([x, y]) => [Math.round((ox + (x - x0) * k) * 10) / 10, Math.round((H - 25 - y * k) * 10) / 10]), mid = (i, j) => [(q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2], tx = (x, y, s) => `<text x="${Math.round(x)}" y="${Math.round(y)}" text-anchor="middle">${s}</text>`, [ax, ay] = mid(1, 2), [bx, by] = mid(0, 2), [cx, cy] = mid(0, 1);
  return `<svg viewBox="0 0 ${W} ${Math.round(H)}" role="img" aria-label="三角形の図" style="display:block;width:100%;max-width:340px;margin:8px auto;background:#fff" font-size="13" fill="#333"><path d="M${q.map((p) => p.join(' ')).join('L')}Z" fill="#e4f1ed" stroke="#1f6f5c" stroke-width="2"/>${tx(q[0][0] - 10, q[0][1] + 12, 'A')}${tx(q[1][0] + 10, q[1][1] + 12, 'B')}${tx(q[2][0], q[2][1] - 6, 'C')}${tx(ax + 10, ay, 'a')}${tx(bx - 10, by, 'b')}${tx(cx, cy + 15, 'c')}</svg>`;
}
