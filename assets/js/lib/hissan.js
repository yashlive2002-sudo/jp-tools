// 筆算（学校の書き方）。DOM に触らない純粋関数。数は文字列で受け取り、BigInt で計算するので誤差が出ない。
// 図は { cols, bar, rows }。row は { cells: {列: 数字}, dots: [列], small, line: [左, 右], sign }。列は左から0。
const PLACE = ['一', '十', '百', '千', '一万', '十万', '百万', '千万', '一億', '十億', '百億', '千億', '一兆', '十兆', '百兆', '千兆', '一京', '十京', '百京'];
const place = (k) => (k >= 0 ? `${PLACE[k] ?? `10の${k}乗`}の位` : `小数第${-k}位`);
/** 「1,234.50」→ { n: 12345n, d: 1 }。0以上・数字は9けたまで。 */
export function parseNum(text, name = '数') {
  const s = String(text).normalize('NFKC').replace(/[,\s]/g, '');
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error(`${name}は、0以上の数（例：123、4.5）で入れてください`);
  let [i, f = ''] = s.split('.'); i = i.replace(/^0+(?=\d)/, ''); f = f.replace(/0+$/, '');
  if ((i + f).replace(/^0+/, '').length > 9 || f.length > 8) throw new Error(`${name}は、数字9けたまでにしてください`);
  return { n: BigInt(i + f), d: f.length };
}
const ten = (k) => 10n ** BigInt(k);
/** n ÷ 10^d を、末尾の0を除いて書く。 */
export function show(n, d) {
  const neg = n < 0n, s = String(neg ? -n : n).padStart(d + 1, '0'), f = d ? s.slice(-d).replace(/0+$/, '') : '';
  return `${neg ? '−' : ''}${(d ? s.slice(0, -d) : s).replace(/\B(?=(\d{3})+$)/g, ',')}${f ? `.${f}` : ''}`;
}
/** 数字の並びを、右端が列 right に来るように置く。小数点は、右から d けた目の左。 */
function put(str, right, d = 0) {
  const cells = {}; [...str].forEach((c, i) => { cells[right - str.length + 1 + i] = c; });
  return { cells, dots: d ? [right - d] : [] };
}
const digits = (n, d) => String(n).padStart(d + 1, '0');

export function add(x, y) {
  const d = Math.max(x.d, y.d), a = x.n * ten(d - x.d), b = y.n * ten(d - y.d), sum = a + b;
  const A = digits(a, d), B = digits(b, d), R = digits(sum, d), cols = R.length + 1, last = cols - 1, carry = {}, steps = [];
  let c = 0;
  for (let i = 0; i < Math.max(A.length, B.length); i++) {
    const p = Number(A[A.length - 1 - i] ?? 0), q = Number(B[B.length - 1 - i] ?? 0), t = p + q + c, up = t > 9 ? 1 : 0;
    steps.push(`${place(i - d)}：${p} ＋ ${q}${c ? ` ＋ くり上がりの${c}` : ''} ＝ ${t}${up ? `。${t % 10}を書いて、1くり上げる` : ''}`);
    c = up; if (c) carry[last - i - 1] = '1';
  }
  const rows = [{ ...put(A, last, d) }, { ...put(B, last, d), sign: '＋' }, { ...put(R, last, d), line: [0, last] }];
  if (Object.keys(carry).length) rows.unshift({ cells: carry, dots: [], small: true });
  return { cols, rows, steps, answer: show(sum, d) };
}
export function sub(x, y) {
  const d = Math.max(x.d, y.d); let a = x.n * ten(d - x.d), b = y.n * ten(d - y.d); const swap = a < b; if (swap) [a, b] = [b, a];
  const A = digits(a, d), B = digits(b, d), R = digits(a - b, d), cols = Math.max(A.length, B.length) + 1, last = cols - 1, steps = [], small = {};
  if (swap) steps.push('引く数のほうが大きいので、大きいほうから小さいほうを引いて、答えに「−」をつける');
  const top = [...A].map(Number);
  for (let i = 0; i < A.length; i++) {
    const at = A.length - 1 - i, q = Number(B[B.length - 1 - i] ?? 0); let note = '';
    if (top[at] < q) {
      let j = at - 1; while (top[j] === 0) j -= 1;
      top[j] -= 1; small[last - (A.length - 1 - j)] = String(top[j]);
      for (let k = j + 1; k < at; k++) { top[k] = 9; small[last - (A.length - 1 - k)] = '9'; }
      note = `${top[at]}から${q}は引けないので、${place(A.length - 1 - j - d)}から1くり下げる。`; top[at] += 10; small[last - i] = String(top[at]);
    }
    steps.push(`${place(i - d)}：${note}${top[at]} − ${q} ＝ ${top[at] - q}`);
  }
  const rows = [{ ...put(A, last, d) }, { ...put(B, last, d), sign: '−' }, { ...put(R, last, d), line: [0, last] }];
  if (Object.keys(small).length) rows.unshift({ cells: small, dots: [], small: true });
  return { cols, rows, steps, answer: show(swap ? b - a : a - b, d) };
}
export function mul(x, y) {
  const d = x.d + y.d, A = digits(x.n, x.d), B = digits(y.n, y.d), R = digits(x.n * y.n, d), steps = [];
  if (d) steps.push(`小数点がないものとして、${x.n} × ${y.n} を計算する`);
  const parts = [...String(y.n)].reverse().map((c, i) => ({ c: Number(c), i })).filter((t) => t.c);
  const cols = Math.max(A.length, B.length, R.length) + 1, last = cols - 1;
  const rows = [{ ...put(A, last, x.d) }, { ...put(B, last, y.d), sign: '×' }];
  for (const { c, i } of parts) steps.push(`${x.n} × ${c} ＝ ${x.n * BigInt(c)}${i ? `（${i}けた左にずらして書く）` : ''}`);
  if (parts.length > 1) { parts.forEach(({ c, i }, k) => rows.push({ ...put(String(x.n * BigInt(c)), last - i), ...(k ? {} : { line: [0, last] }) })); steps.push(`ずらして書いた数を、すべて足すと ${x.n * y.n}`); }
  if (d) steps.push(`小数点より右のけた数は ${x.d} ＋ ${y.d} ＝ ${d}。答えの右から${d}けたのところに小数点を打つ`);
  rows.push({ ...put(R, last, d), line: [0, last] });
  return { cols, rows, steps, answer: show(x.n * y.n, d) };
}
/** places：商をどの位まで出すか（0＝一の位）。'end' は割り切れるまで（小数第8位まで）。 */
export function div(x, y, places = 0) {
  if (y.n === 0n) throw new Error('0で割ることはできません');
  const steps = [], b = y.n; let D = digits(x.n, x.d), d = x.d - y.d;
  if (d < 0) { D += '0'.repeat(-d); d = 0; }
  D = D.replace(/^0+(?=\d)/, '').padStart(d + 1, '0');
  if (y.d) steps.push(`割る数を整数にするため、両方の小数点を右に${y.d}けた動かす（${show(x.n, x.d)} ÷ ${show(y.n, y.d)} → ${show(BigInt(D), d)} ÷ ${b}）`);
  let k = places;
  if (places === 'end') { k = d; while (k < 8 && (BigInt(D) * ten(k - d)) % b !== 0n) k += 1; k = Math.min(k, 8); while (k > 0 && k <= d && BigInt(D) % (b * ten(d - k + 1)) === 0n) k -= 1; }
  const unit = D.length - d - 1, show0 = Math.max(d, k); D += '0'.repeat(show0 - d);
  const off = String(b).length + 1, end = unit + k, rows = [], q = [];
  let cur = 0n, open = false;
  for (let i = 0; i <= end; i++) {
    cur = cur * 10n + BigInt(D[i]); const t = cur / b; q.push(String(t));
    if (t > 0n) {
      if (open) rows.push({ ...put(String(cur), off + i), line: open });
      const s = put(String(t * b), off + i), rest = cur - t * b;
      steps.push(`${cur} ÷ ${b} ＝ ${t} あまり ${rest}。${t} を${place(unit - i)}に書く`);
      rows.push(s); open = [off + i - Math.max(String(cur).length, String(t * b).length) + 1, off + i]; cur = rest;
    }
  }
  if (open) rows.push({ ...put(String(cur), off + end), line: open }); else steps.push(`${b} のほうが大きいので、商は0`);
  let first = q.findIndex((c) => c !== '0'); if (first < 0 || first > unit) first = unit;
  const Q = BigInt(q.join('')), quotient = put(q.slice(first).join(''), off + end, k), dividend = put(D, off + D.length - 1, show0);
  const cells = { ...dividend.cells }; [...String(b)].forEach((c, i) => { cells[i] = c; });
  // あまりは、もとの数で「割られる数 − 割る数 × 商」
  const R = x.n * ten(y.d + k) - y.n * Q * ten(x.d), rd = x.d + y.d + k;
  if (R > 0n && (y.d || k)) steps.push('あまりの小数点は、割られる数のもとの小数点にそろえる');
  return { cols: off + D.length, bar: off, rows: [quotient, { cells, dots: dividend.dots, line: [off, off + D.length - 1] }, ...rows], steps, answer: show(Q, k), rest: show(R, rd), exact: R === 0n };
}
