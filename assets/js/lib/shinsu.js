// 進数変換（2〜36進数の整数）。桁数の多い数も BigInt でそのまま扱う。DOM に触らない純粋関数。
const half = (s) => s.replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[−－ー]/g, '-');
const PREFIX = { 2: /^0b/i, 8: /^0o/i, 16: /^0x/i };

export function parse(text, base) {
  let s = half(String(text)).replace(/[\s,，_]/g, '');
  const minus = s.startsWith('-');
  if (minus) s = s.slice(1);
  if (PREFIX[base]) s = s.replace(PREFIX[base], '');
  if (!s) throw new Error('数を入れてください');
  if (s.length > 200) throw new Error('200桁までにしてください');
  let v = 0n;
  for (const c of s) {
    const d = /[0-9a-z]/i.test(c) ? parseInt(c, 36) : NaN;
    if (!(d < base)) throw new Error(`「${c}」は${base}進数では使えません（整数だけ計算できます）`);
    v = v * BigInt(base) + BigInt(d);
  }
  return minus ? -v : v;
}
export function convert(text, base) {
  const v = parse(text, base), any = (b) => v.toString(b).toUpperCase();
  return { value: v, bin: any(2), oct: any(8), dec: any(10), hex: any(16), any };
}
/** 2の補数で表したビット列。入りきらなければ null。 */
export function twos(value, bits) {
  const v = BigInt(value), top = 1n << BigInt(bits - 1);
  if (v < -top || v >= top) return null;
  return BigInt.asUintN(bits, v).toString(2).padStart(bits, '0');
}
/** 右から size 桁ごとに空白で区切る。 */
export const group = (s, size = 4) => s.replace(new RegExp(`\\B(?=(\\w{${size}})+$)`, 'g'), ' ');
