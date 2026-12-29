// 平方根と二次方程式。DOM に触らない純粋関数。
import { cleanNumber } from './renritsu.js';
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

/** 係数の欄の文字を [分子, 分母] にする。 */
export function parseCoef(text, name) {
  const m = /^([+-]?\d+(?:\.\d+)?)(?:\/(\d+))?$/.exec(cleanNumber(text));
  if (!m || (m[2] !== undefined && Number(m[2]) === 0)) throw new Error(`${name} は、3、-2、0.5、1/2 のように入れてください`);
  return [Number(m[1]), Number(m[2] ?? 1)];
}

/**
 * 「x² − 5x + 6 = 0」のような式を、左辺に集めた係数 [a, b, c]（それぞれ [分子, 分母]）にする。
 * かっこは展開しない（読み違えるより、読めないと知らせる）。「=」がなければ「= 0」とみなす。
 */
export function parseEquation(text) {
  const example = '（例：x² − 5x + 6 = 0、2x^2 = 3x + 2）';
  const fail = (why) => new Error(`${why}${example}`);
  if (String(text).length > 80) throw fail('式は80字までで入れてください');
  let s = String(text).trim()
    // 問題番号（①、問1、「(2) 」「3. 」）と、後ろの「を解きなさい」を外す
    .replace(/^(?:[①-⑳⑴-⒇]|問題?\s*[0-9０-９]{1,3}[.．:：、）)]?(?=\s)|[(（]\s*[0-9０-９]{1,2}\s*[)）](?=\s+[^\s+＋\-−=＝])|[0-9０-９]{1,2}[.．)）](?=\s+[^\s+＋\-−=＝]))\s*/, '')
    .replace(/[。.．]+$/, '')
    .replace(/(を)?解(きなさい|け|いてください|きましょう)$/, '');
  if (/[①-⓿❶-➓³]/.test(s)) throw fail('式が読めません');
  s = s.replace(/²/g, '^2').normalize('NFKC').replace(/[−‐‑–—―ー]/g, '-').replace(/X/g, 'x').trim();
  if (/[()]/.test(s)) throw fail('かっこは展開してから入れてください');
  if (/\d\s+\d/.test(s)) throw fail('数字の間の空白が読めません');
  s = s.replace(/\s/g, '').replace(/([\d])[*×・](?=x)/g, '$1');
  if (!s.includes('x^2')) throw fail('x の2乗は、x² か x^2 と書いてください');
  const sides = s.split('=');
  if (sides.length > 2 || sides.some((t) => t === '')) throw fail('「=」の左と右に式を入れてください');
  const sum = [[0, 1], [0, 1], [0, 1]];
  const term = /([+-]?)(?:(\d{1,6}(?:\.\d{1,3})?)(?:\/(\d{1,4}))?)?(x(?:\^2)?(?:\/(\d{1,4}))?)?/y;
  sides.forEach((side, i) => {
    term.lastIndex = 0;
    let first = true;
    while (term.lastIndex < side.length) {
      const m = term.exec(side);
      if (!m || (!m[2] && !m[4]) || (!first && !m[1])) throw fail('式が読めません');
      first = false;
      const [, sign, num = '1', den = '1', x, xden = '1'] = m, dec = (num.split('.')[1] ?? '').length;
      const p = Math.round(Number(num) * 10 ** dec) * (sign === '-' ? -1 : 1) * (i ? -1 : 1), q = 10 ** dec * Number(den) * Number(xden);
      if (q === 0) throw fail('分母を0にはできません');
      const at = !x ? 2 : x.includes('^2') ? 0 : 1, [n, d] = sum[at];
      const top = n * q + p * d, bottom = d * q, g = gcd(top, bottom) || 1;
      if (!Number.isSafeInteger(top) || !Number.isSafeInteger(bottom)) throw fail('数が大きすぎます');
      sum[at] = [top / g, bottom / g];
    }
  });
  return sum;
}
