// 連立一次方程式（2元・3元）。分数のまま BigInt で計算するので誤差が出ない。DOM に触らない純粋関数。
import { gcd } from './bunsu.js';
const abs = (n) => (n < 0n ? -n : n), lcm = (a, b) => abs(a / gcd(a, b) * b);
export const F = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; };
export const subF = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d), mulF = (a, b) => F(a.n * b.n, a.d * b.d), divF = (a, b) => F(a.n * b.d, a.d * b.n);
/**
 * 数の欄に入れた文字を、記号をそろえて返す。読み違えると違う答えになる形は、ここで止める。
 * 「1,3」は13、「1 1/2」は11/2、「3²」は32 と読めてしまうので、桁区切りでないカンマ・数字の間の空白・累乗や丸数字は受けつけない。
 */
export function cleanNumber(text) {
  const raw = String(text).trim();
  const bad = () => new Error(`「${raw.slice(0, 12)}」が読めません。数を1つだけ、3、-2、0.5、1/2 のように入れてください`);
  if (/[²³¹⁰⁴-⁹₀-₉①-⓿❶-➓]/.test(raw)) throw bad();
  let s = raw.normalize('NFKC').replace(/[−‐ー–―]/g, '-').trim();
  if (/\d\s+\d|,\s|\s,/.test(s)) throw bad();
  s = s.replace(/\s/g, '');
  if (s.includes(',')) {
    if (!/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?(\/\d+)?$/.test(s)) throw bad();
    s = s.replace(/,/g, '');
  }
  return s;
}
/** 「-3」「0.5」「1/2」を分数に。空は0。 */
export function parse(text) {
  const s = cleanNumber(text).replace(/^\(([+-]?[\d./]+)\)$/, '$1'); // 「(−3)」のようにかっこを付けて書いた数
  if (s === '') return F(0n);
  const m = s.match(/^([+-]?)(\d{1,7})(?:\.(\d{1,4})|\/(\d{1,6}))?$/);
  if (!m) throw new Error(`「${s.slice(0, 12)}」が読めません。3、-2、0.5、1/2 のように入れてください（7けたまで）`);
  if (m[4] && BigInt(m[4]) === 0n) throw new Error('分母を0にはできません');
  const v = m[3] ? F(BigInt(m[2] + m[3]), 10n ** BigInt(m[3].length)) : F(BigInt(m[2]), m[4] ? BigInt(m[4]) : 1n);
  return m[1] === '-' ? F(-v.n, v.d) : v;
}
export const text = ({ n, d }) => `${n < 0n ? '−' : ''}${abs(n)}${d === 1n ? '' : `/${d}`}`;
/** 小数で書いたもの。割り切れなければ「約」。整数なら null。 */
export function decimal({ n, d }) {
  if (d === 1n) return null; let r = d; while (r % 2n === 0n) r /= 2n; while (r % 5n === 0n) r /= 5n;
  const v = Number(n) / Number(d), t = v.toLocaleString('ja-JP', { maximumFractionDigits: 6 }).replace('-', '−'), exact = r === 1n && Math.abs(Number(v.toFixed(6)) - v) < 1e-12;
  return `${exact ? '' : '約'}${t}`;
}
const NAMES = ['x', 'y', 'z'], MARK = ['①', '②', '③', '④', '⑤', '⑥'];
export function eqText(row) {
  const k = row.length - 1; let s = '';
  for (let i = 0; i < k; i++) { const c = row[i]; if (c.n === 0n) continue; const a = { n: abs(c.n), d: c.d }, body = `${a.n === 1n && a.d === 1n ? '' : a.d === 1n ? a.n : `(${a.n}/${a.d})`}${NAMES[i]}`; s += s ? ` ${c.n < 0n ? '−' : '＋'} ${body}` : `${c.n < 0n ? '−' : ''}${body}`; }
  return `${s || '0'} ＝ ${text(row[k])}`;
}
/** 分母をはらって、係数を約分した整数にする。 */
function toInt(row) {
  const l = row.reduce((a, c) => lcm(a, c.d), 1n), v = row.map((c) => c.n * (l / c.d)), g = v.reduce((a, c) => gcd(a, c), 0n) || 1n;
  return v.map((c) => F(c / g));
}
/** 解の種類：'one'（1組）/ 'none'（なし）/ 'many'（無数）。 */
function kindOf(rows) {
  const m = rows.map((r) => [...r]), k = m[0].length - 1; let rank = 0;
  for (let c = 0; c < k; c++) {
    const p = m.findIndex((r, i) => i >= rank && r[c].n !== 0n); if (p < 0) continue;
    [m[rank], m[p]] = [m[p], m[rank]];
    for (let i = rank + 1; i < m.length; i++) { const f = divF(m[i][c], m[rank][c]); m[i] = m[i].map((v, j) => subF(v, mulF(f, m[rank][j]))); }
    rank += 1;
  }
  if (m.slice(rank).some((r) => r[k].n !== 0n)) return 'none';
  return rank === k ? 'one' : 'many';
}
/** rows: 係数と右辺の行（分数）。返り値 { kind, values, steps }。加減法で、x から順に消す。 */
export function solve(input) {
  const steps = [], k = input.length, eqs = input.map((r, i) => {
    const row = toInt(r); if (eqText(row) !== eqText(r)) steps.push(`${MARK[i]}の両辺に同じ数をかけるか割って、簡単な整数にする：${eqText(row)}`); return { row, mark: MARK[i] };
  });
  const kind = kindOf(input); if (kind !== 'one') return { kind, values: null, steps: [] };
  let next = k; const values = Array(k).fill(null), pivots = [];
  let rest = eqs;
  for (let c = 0; c < k - 1; c++) {
    const at = rest.findIndex((e) => e.row[c].n !== 0n), p = rest[at]; pivots[c] = p;
    rest = rest.filter((_, i) => i !== at).map((e) => {
      const a = p.row[c].n, b = e.row[c].n; if (b === 0n) return e;
      const l = lcm(a, b), u = l / abs(a), v = l / abs(b), same = (a > 0n) === (b > 0n), t = (m, q) => `${m}${q === 1n ? '' : ` × ${q}`}`;
      const raw = p.row.map((x, i) => F(same ? x.n * u - e.row[i].n * v : x.n * u + e.row[i].n * v)), row = toInt(raw), mark = MARK[next]; next += 1;
      const s1 = eqText(raw), s2 = eqText(row);
      steps.push(`${NAMES[c]}を消す：${t(p.mark, u)} ${same ? '−' : '＋'} ${t(e.mark, v)} → ${s1}${s1 === s2 ? '' : ` → ${s2}`}${c < k - 2 ? ` …${mark}` : ''}`);
      return { row, mark };
    });
  }
  pivots[k - 1] = rest[0];
  for (let c = k - 1; c >= 0; c--) {
    const { row, mark } = pivots[c]; let r = row[k]; const known = [];
    for (let j = c + 1; j < k; j++) if (row[j].n !== 0n) { r = subF(r, mulF(row[j], values[j])); known.push(`${NAMES[j]} ＝ ${text(values[j])}`); }
    values[c] = divF(r, row[c]);
    if (!known.length && abs(row[c].n) === 1n && row[c].n > 0n) continue; // すぐ前の式が、そのまま答え
    steps.push(known.length ? `${mark}に ${known.join('、')} を入れて、${NAMES[c]} ＝ ${text(values[c])}` : `${eqText(row)} だから、${NAMES[c]} ＝ ${text(values[c])}`);
  }
  return { kind, values, steps };
}
/** 解をもとの式に入れて、左辺と右辺が等しいか。 */
export const check = (rows, values) => rows.every((r) => r.slice(0, -1).reduce((a, c, i) => subF(a, mulF(c, values[i])), r.at(-1)).n === 0n);
