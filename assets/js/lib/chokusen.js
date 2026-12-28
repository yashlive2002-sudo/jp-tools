// 直線の式（一次関数）。分数（BigInt）で計算する。DOM に触らない純粋関数。
import { F, subF, mulF, divF, text } from './renritsu.js';
const ZERO = F(0n), eq = (a, b) => a.n * b.d === b.n * a.d;
export const toNum = ({ n, d }) => Number(n) / Number(d);
const wrap = (t) => (t.startsWith('−') ? `(${t})` : t);
/** y = ax + b の形の文字。a・b は分数。 */
export function lineText({ a, b, x }) {
  if (x) return `x ＝ ${text(x)}`;
  const abs = { n: b.n < 0n ? -b.n : b.n, d: b.d }, ax = a.n === 0n ? '' : a.d === 1n && (a.n === 1n || a.n === -1n) ? `${a.n < 0n ? '−' : ''}x` : a.d === 1n ? `${text(a)}x` : `${a.n < 0n ? '−' : ''}(${text({ n: a.n < 0n ? -a.n : a.n, d: a.d })})x`;
  return `y ＝ ${ax ? `${ax}${b.n === 0n ? '' : ` ${b.n < 0n ? '−' : '＋'} ${text(abs)}`}` : text(b)}`;
}
/** 傾き a で点 [x, y] を通る直線。 */
export function fromSlope(a, [x, y]) { const b = subF(y, mulF(a, x)); return { a, b, steps: [`y ＝ ax ＋ b に a ＝ ${text(a)}、x ＝ ${text(x)}、y ＝ ${text(y)} を入れる：${text(y)} ＝ ${wrap(text(a))} × ${wrap(text(x))} ＋ b`, `b ＝ ${text(b)}`] }; }
/** 2点を通る直線。x が同じなら { x }（y軸に平行）。 */
export function fromPoints(p, q) {
  if (eq(p[0], q[0]) && eq(p[1], q[1])) throw new Error('2つの点が同じです。別の点を入れてください');
  if (eq(p[0], q[0])) return { x: p[0], steps: [`2点の x がどちらも ${text(p[0])} なので、y軸に平行な直線`] };
  const dy = subF(q[1], p[1]), dx = subF(q[0], p[0]), a = divF(dy, dx), r = fromSlope(a, p);
  return { ...r, steps: [`傾き a ＝ yの増えた量 ÷ xの増えた量 ＝ (${text(q[1])} − ${wrap(text(p[1]))}) ÷ (${text(q[0])} − ${wrap(text(p[0]))}) ＝ ${text(dy)} ÷ ${wrap(text(dx))} ＝ ${text(a)}`, ...r.steps] };
}
/** x軸との交点の x。平行なら null、x軸そのものなら 'all'。 */
export const xCross = ({ a, b, x }) => (x ? x : a.n !== 0n ? divF(subF(ZERO, b), a) : b.n === 0n ? 'all' : null);
/** 2直線 y = ax + b、y = cx + d の交点。kind: 'one' / 'none'（平行）/ 'same'。 */
export function cross(l, m) {
  if (eq(l.a, m.a)) return { kind: eq(l.b, m.b) ? 'same' : 'none', steps: [] };
  const c = subF(l.a, m.a), k = subF(m.b, l.b), x = divF(k, c), y = subF(mulF(l.a, x), subF(ZERO, l.b)), rhs = (t) => lineText(t).slice(4);
  return { kind: 'one', x, y, vertical: l.a.n * m.a.n === -(l.a.d * m.a.d), steps: [`2つの式の右側どうしを等しいとおく：${rhs(l)} ＝ ${rhs(m)}`, `x を左、数を右に集める：${lineText({ a: c, b: ZERO }).slice(4)} ＝ ${text(k)}`, `x ＝ ${text(x)}`, `1つ目の式に入れて、y ＝ ${text(y)}`] };
}
/** グラフの範囲。点がすべて入る、きりのよい数（1・2・5 × 10のべき）× 5 目盛り。 */
export function range(points) {
  const m = Math.max(...points.flat().map(Math.abs), 0) * 1.15; if (m === 0) return { max: 5, step: 1 };
  const raw = m / 5, e = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].find((k) => k * e >= raw * (1 - 1e-9)) * e; return { max: step * 5, step };
}
const C = ['#1f6f5c', '#b3541e'];
/** lines: { a, b } か { x } の配列、points: [[x, y, 名前]]（名前が空なら範囲を決めるだけ）、curves: max を受け取り点の列の配列を返す関数。縦と横の目盛りは同じ。 */
export function graph(lines, points, curves) {
  const { max, step } = range(points.map((p) => [p[0], p[1]])), S = 300, sx = (x) => S / 2 + (x / max) * (S / 2 - 12), sy = (y) => S / 2 - (y / max) * (S / 2 - 12), r = (v) => Math.round(v * 100) / 100, lab = (v) => String(Number(v.toPrecision(6))).replace('-', '−'); let g = '';
  for (let i = -5; i <= 5; i++) {
    const v = i * step, w = i ? '#ddd' : '#555'; g += `<path d="M${r(sx(v))} 12V${S - 12}M12 ${r(sy(v))}H${S - 12}" stroke="${w}" stroke-width="${i ? 0.7 : 1.3}"/>`;
    if (i) g += `<text x="${r(sx(v))}" y="${r(sy(0)) + 11}" text-anchor="middle">${lab(v)}</text><text x="${r(sx(0)) - 4}" y="${r(sy(v)) + 3}" text-anchor="end">${lab(v)}</text>`;
  }
  lines.forEach((l, i) => {
    let p;
    if (l.x) { const x = toNum(l.x); if (Math.abs(x) <= max) p = [[x, -max], [x, max]]; } else {
      const a = toNum(l.a), b = toNum(l.b), at = [];
      for (const x of [-max, max]) { const y = a * x + b; if (Math.abs(y) <= max * (1 + 1e-9)) at.push([x, y]); }
      if (a !== 0) for (const y of [-max, max]) { const x = (y - b) / a; if (Math.abs(x) < max) at.push([x, y]); }
      if (at.length > 1) p = [at[0], at.at(-1)];
    }
    if (p) g += `<path d="M${p.map(([x, y]) => `${r(sx(x))} ${r(sy(y))}`).join('L')}" stroke="${C[i]}" stroke-width="2.2"/>`;
  });
  for (const p of curves ? curves(max) : []) g += `<path fill="none" d="M${p.map(([x, y]) => `${r(sx(x))} ${r(sy(y))}`).join('L')}" stroke="${C[0]}" stroke-width="2.2"/>`;
  for (const [x, y, t] of points) if (t !== '' && Math.abs(x) <= max && Math.abs(y) <= max) g += `<circle cx="${r(sx(x))}" cy="${r(sy(y))}" r="4" fill="#b3261e"/>`;
  return `<svg viewBox="0 0 ${S} ${S}" role="img" aria-label="${curves ? '反比例' : '直線'}のグラフ" style="display:block;width:100%;max-width:340px;margin:10px auto;background:#fff" font-size="9" fill="#444">${g}<text x="${S - 8}" y="${S / 2 - 5}" text-anchor="end" font-size="12">x</text><text x="${S / 2 + 6}" y="12" font-size="12">y</text></svg>`;
}
