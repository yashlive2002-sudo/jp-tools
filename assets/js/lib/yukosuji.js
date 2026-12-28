// 有効数字と指数表記（a×10ⁿ）の計算。DOM に触らない純粋関数。
// 数は { neg, c, e }（値 ＝ ±c × 10^e、c は BigInt）で持つ。e は最後の有効な桁の位。誤差は出ない。
export const MAX_DIGITS = 30;
export const MAX_EXP = 300;
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
const len = (c) => c.toString().length;
const pow = (n) => 10n ** BigInt(n);
const make = (neg, c, e) => ({ neg: neg && c !== 0n, c, e });

/** 「0.00120」「1.2×10^3」「1.2×10³」「1.2e-3」「10の5乗」などを読む。 */
export function parse(input) {
  // 上つき数字は NFKC でふつうの数字になってしまうので、先に ^ に直す
  const s = String(input)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => `^${[...m].map((ch) => SUP[ch]).join('')}`)
    .normalize('NFKC').replace(/[−ー–—‐]/g, '-').replace(/[\s,]/g, '').replace(/の(-?\d+)乗/g, '^$1');
  if (s === '') throw new Error('数を入れてください');
  const bad = () => new Error(`「${String(input).slice(0, 20)}」が読めません。0.00120、1.2×10^-3、1.2e-3 のように入れてください`);
  let m = s.match(/^([+-]?)10\^([+-]?\d{1,4})$/);
  if (m) m = [s, m[1], '1', undefined, m[2]];
  else {
    const p = s.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:(?:[×xX*・·]10(?:\^\(?([+-]?\d{1,4})\)?)?)|(?:[eE]([+-]?\d{1,4})))?$/);
    if (!p || (p[2] === '' && !p[3])) throw bad();
    const times = /[×xX*・·]10/.test(s);
    m = [s, p[1], p[2], p[3], p[4] ?? p[5] ?? (times ? '1' : '0')];
  }
  const [, sign, int, frac = '', exp] = m;
  const c = BigInt((int || '0') + frac), e = Number(exp) - frac.length;
  if (len(c) > MAX_DIGITS || int.length + frac.length > 60) throw new Error(`数字は${MAX_DIGITS}けたまでにしてください`);
  if (Math.abs(Number(exp)) > MAX_EXP) throw new Error(`10の指数は −${MAX_EXP}〜${MAX_EXP} にしてください`);
  return make(sign === '-', c, e);
}

/** 有効数字の桁数。0 は決まらないので 0 を返す。 */
export const digits = (v) => (v.c === 0n ? 0 : len(v.c));

/** 小数点のない整数の末尾の0は、有効かどうかが書き方だけでは決まらない。 */
export function ambiguous(input) {
  const s = String(input).normalize('NFKC').replace(/[\s,]/g, '');
  return /^[+\-−ー]?[1-9]\d*0$/.test(s);
}

// c を 10^drop で割って四捨五入
const half = (c, drop) => { const d = pow(drop); return c / d + ((c % d) * 2n >= d ? 1n : 0n); };

/** 有効数字 k けたにする（四捨五入）。足りない桁は0で埋める。 */
export function round(v, k) {
  if (!Number.isInteger(k) || k < 1 || k > MAX_DIGITS) throw new Error(`有効数字のけた数は1〜${MAX_DIGITS}で入れてください`);
  if (v.c === 0n) return v;
  const drop = len(v.c) - k;
  if (drop <= 0) return make(v.neg, v.c * pow(-drop), v.e + drop);
  let c = half(v.c, drop), e = v.e + drop;
  if (len(c) > k) { c /= 10n; e += 1; } // 9.96 → 10.0 のように繰り上がったとき
  return make(v.neg, c, e);
}

/** 10^place の位までにする（四捨五入）。 */
function roundPlace(v, place) {
  if (v.e >= place) return make(v.neg, v.c * pow(v.e - place), place);
  return make(v.neg, half(v.c, place - v.e), place);
}

const signed = (v) => (v.neg ? -v.c : v.c);

/** 足し算・引き算。末尾の位がいちばん大きいものに合わせる。 */
export function addSub(a, b, op) {
  const low = Math.min(a.e, b.e), place = Math.max(a.e, b.e);
  if (place - low > 2 * MAX_EXP) throw new Error('2つの数の大きさがはなれすぎています');
  const sum = signed(a) * pow(a.e - low) + (op === '-' ? -1n : 1n) * signed(b) * pow(b.e - low);
  const exact = make(sum < 0n, sum < 0n ? -sum : sum, low);
  return { exact, result: roundPlace(exact, place), place };
}

/** かけ算・わり算。有効数字の桁数が少ないほうに合わせる。 */
export function mulDiv(a, b, op) {
  if (a.c === 0n || b.c === 0n) {
    if (op === '/' && b.c === 0n) throw new Error('0で割ることはできません');
    throw new Error('0は有効数字のけた数が決まらないので、かけ算・わり算の有効数字は決められません');
  }
  const k = Math.min(digits(a), digits(b)), neg = a.neg !== b.neg;
  if (op === '*') {
    const exact = make(neg, a.c * b.c, a.e + b.e);
    return { exact, cut: false, result: round(exact, k), k };
  }
  // 商は k より多い桁まで整数で求める。切り捨てた残りは四捨五入の向きを変えない
  const shift = Math.max(0, k + 3 - len(a.c) + len(b.c));
  const n = a.c * pow(shift), q = n / b.c, exact = make(neg, q, a.e - b.e - shift);
  return { exact, cut: n % b.c !== 0n, result: round(exact, k), k };
}

/** ふつうの小数の書き方。桁区切りはつけない。 */
export function plain(v) {
  let s = v.c.toString();
  if (v.e >= 0) s = v.c === 0n ? '0' : s + '0'.repeat(v.e);
  else {
    s = s.padStart(1 - v.e, '0');
    s = `${s.slice(0, v.e)}.${s.slice(v.e)}`;
  }
  return `${v.neg ? '−' : ''}${s}`;
}

/** ふつうの書き方でも、有効な桁がどこまでか分かるか（1200 のような整数の末尾の0は分からない）。 */
export const plainIsClear = (v) => v.c === 0n || v.e < 0 || (v.e === 0 && v.c % 10n !== 0n);

/** 指数表記の係数と指数。0 は null。 */
export function scientific(v) {
  if (v.c === 0n) return null;
  const s = v.c.toString();
  return { a: `${v.neg ? '−' : ''}${s[0]}${s.length > 1 ? `.${s.slice(1)}` : ''}`, n: v.e + s.length - 1 };
}

/** 余分な0を取る（丸める前の値を見せるとき用）。 */
export function trim(v) {
  let { c, e } = v;
  while (c !== 0n && c % 10n === 0n) { c /= 10n; e += 1; }
  return make(v.neg, c, e);
}
