// 分数の計算。DOM に触らない純粋関数。分子・分母は BigInt で、分母はいつも正。
const abs = (x) => (x < 0n ? -x : x);
export const gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };
export function reduce(n, d) {
  if (d === 0n) throw new Error('0で割ることはできません');
  const g = gcd(n, d) || 1n, s = d < 0n ? -1n : 1n;
  return { n: (s * n) / g, d: (s * d) / g };
}

/** 「3/4」「1 2/3」（帯分数）「0.75」「-5」「3分の2」「1と2/3」「1,000」を読む。raw は約分する前の分数。 */
export function parse(text) {
  // 「2½」は2と1/2。先に空白を入れないと、NFKC で「21/2」になってしまう
  const t = String(text).replace(/(\d)(?=[¼-¾⅐-⅞↉])/g, '$1 ').replace(/([０-９])(?=[¼-¾⅐-⅞↉])/g, '$1 ').normalize('NFKC').trim().replace(/[−–ー]/g, '-').replace(/[⁄÷]/g, '/').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ')
    .replace(/(^|[^\d.])(\d+) ?分の ?(\d+)(?![\d.])/, '$1$3/$2') // 「3分の2」
    .replace(/(\d) ?と ?(?=\d+\/\d)/, '$1 ') // 「1と3分の2」
    .replace(/(^|[^\d.,])(\d{1,3}(?:,\d{3})+)(?!\d)/g, (_, a, s) => a + s.replaceAll(',', '')); // 桁区切り
  if (t.length > 32) throw new Error('数が長すぎます');
  let m = /^(-?)(?:(\d+) )?(\d+)\/(\d+)$/.exec(t);
  if (m) {
    const d = BigInt(m[4]);
    if (d === 0n) throw new Error('分母に0は使えません');
    const n = (BigInt(m[2] ?? 0) * d + BigInt(m[3])) * (m[1] ? -1n : 1n);
    return { ...reduce(n, d), raw: { n, d } };
  }
  m = /^(-?)(\d*)(?:\.(\d+))?$/.exec(t);
  if (!m || (!m[2] && !m[3])) throw new Error('「3/4」「1 2/3」「0.75」のように入れてください');
  const d = 10n ** BigInt((m[3] ?? '').length), n = BigInt((m[2] || '0') + (m[3] ?? '')) * (m[1] ? -1n : 1n);
  return { ...reduce(n, d), raw: { n, d } };
}

export function calc(a, op, b) {
  if (op === '+') return reduce(a.n * b.d + b.n * a.d, a.d * b.d);
  if (op === '-') return reduce(a.n * b.d - b.n * a.d, a.d * b.d);
  if (op === '*') return reduce(a.n * b.n, a.d * b.d);
  if (op === '/') return reduce(a.n * b.d, a.d * b.n);
  throw new Error('計算の種類を選んでください');
}
/** 通分した形。 */
export function common(a, b) {
  const d = (a.d / gcd(a.d, b.d)) * b.d;
  return { d, a: a.n * (d / a.d), b: b.n * (d / b.d) };
}
export const text = ({ n, d }) => (d === 1n ? `${n}` : `${n}/${d}`);
/** 帯分数。1より小さい分数と整数は null。 */
export function mixed({ n, d }) {
  const w = abs(n) / d;
  return d === 1n || w === 0n ? null : `${n < 0n ? '-' : ''}${w} ${abs(n) % d}/${d}`;
}
/** 小数。割り切れないときは、くり返す部分（循環節）を分けて返す。loop が null なら max 桁で打ち切り。 */
export function decimal({ n, d }, max = 40) {
  const sign = n < 0n ? '-' : '', whole = `${sign}${abs(n) / d}`, seen = new Map();
  let r = abs(n) % d, digits = '';
  while (r && digits.length < max && !seen.has(r)) { seen.set(r, digits.length); r *= 10n; digits += r / d; r %= d; }
  if (!r) return { exact: true, head: digits ? `${whole}.${digits}` : whole, loop: '' };
  if (!seen.has(r)) return { exact: false, head: `${whole}.${digits}`, loop: null };
  const at = seen.get(r);
  return { exact: false, head: `${whole}.${digits.slice(0, at)}`, loop: digits.slice(at) };
}
