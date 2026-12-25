// ローマ数字 ⇔ 算用数字（1〜3999）。DOM に触らない純粋関数。
const T = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

/** 数を、ローマ数字の部品（[値, 文字]）に分ける。 */
export function parts(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new Error('1〜3999の整数で入れてください');
  const out = [];
  for (const [v, s] of T) while (n >= v) { out.push([v, s]); n -= v; }
  return out;
}
export const toRoman = (n) => parts(n).map(([, s]) => s).join('');

/** 「Ⅳ」のような1文字の記号も読む。IIII のような決まりに合わない並びはエラーにする。 */
export function fromRoman(s) {
  const t = String(s).normalize('NFKC').toUpperCase().replace(/\s/g, '');
  if (!t || /[^IVXLCDM]/.test(t)) throw new Error('ローマ数字（I V X L C D M）で入れてください');
  if (t.length > 20) throw new Error('長すぎます。3999（MMMCMXCIX）まで変換できます');
  const v = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  const n = [...t].reduce((a, c, i) => a + (v[c] < (v[t[i + 1]] ?? 0) ? -v[c] : v[c]), 0);
  if (n < 1 || n > 3999 || toRoman(n) !== t) throw new Error(n >= 1 && n <= 3999 ? `正しい書き方ではありません（${n} なら ${toRoman(n)}）` : '正しい書き方ではありません');
  return n;
}
