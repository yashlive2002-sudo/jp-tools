// 最大公約数・最小公倍数・素因数分解・約数。DOM に触らない純粋関数。1〜1兆の整数。
export const MAX = 1e12;
const check = (n) => { if (!Number.isInteger(n) || n < 1 || n > MAX) throw new Error('1〜1兆の整数を入れてください'); };

/**
 * 「12, 18 24」のような文字列を数の配列にする（2〜10個）。
 * 「1,000 2,500」のように空白や「、」でも区切ってある場合と、「,000」のように0で始まる組がある場合は、「,」を桁区切りとして読む。
 */
export function parseList(text) {
  const tokens = String(text).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/，/g, ',').split(/[\s、・]+/).filter(Boolean);
  const list = tokens.flatMap((t) => (/^\d{1,3}(,\d{3})+$/.test(t) && (tokens.length > 1 || /,0/.test(t)) ? [t.replace(/,/g, '')] : t.split(',').filter(Boolean))).map(Number);
  if (list.length < 2 || list.length > 10) throw new Error('数を2〜10個、空白か「、」で区切って入れてください');
  list.forEach(check);
  return list;
}
const gcd2 = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
/** 最小公倍数は大きくなるので BigInt で返す。 */
export function gcdLcm(list) {
  list.forEach(check);
  const b = list.map(BigInt);
  return { gcd: b.reduce(gcd2), lcm: b.reduce((a, x) => (a / gcd2(a, x)) * x) };
}
/** 素因数分解。[[素数, 指数], ...]。1なら空。 */
export function factor(n) {
  check(n);
  const out = [];
  for (let p = 2; p * p <= n; p += p === 2 ? 1 : 2) {
    let e = 0;
    while (n % p === 0) { n /= p; e++; }
    if (e) out.push([p, e]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}
export function divisors(n) {
  let list = [1];
  for (const [p, e] of factor(n)) list = Array.from({ length: e + 1 }, (_, k) => list.map((d) => d * p ** k)).flat();
  return list.sort((a, b) => a - b);
}
