// カラーコードの変換（HEX・RGB・HSL・CMYK）と、文字の見やすさ（コントラスト比）。DOM に触らない純粋関数。
const clamp = (v, max) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`色の数字は0〜${max}で入れてください`); return v; };
export const hex = (rgb) => `#${rgb.map((v) => Math.round(clamp(v, 255)).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
/** 「#1A2B3C」「1a2b3c」「#abc」「rgb(1, 2, 3)」「1,2,3」「hsl(210, 50%, 40%)」を [r, g, b] に。 */
export function parse(text) {
  const s = String(text).trim().replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).toLowerCase();
  let m = s.match(/^#?([0-9a-f]{6})$/); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/^#?([0-9a-f]{3})$/); if (m) return [...m[1]].map((c) => parseInt(c + c, 16));
  m = s.match(/^hsl\(?\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?\s*\)?$/); if (m) return fromHsl(+m[1], +m[2], +m[3]);
  m = s.match(/^(?:rgb\(?)?\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)?$/); if (m) return m.slice(1).map((v) => clamp(+v, 255));
  throw new Error('「#1A73E8」「26, 115, 232」「hsl(214, 82%, 51%)」のように入れてください');
}
export function toHsl([r, g, b]) {
  const [x, y, z] = [r, g, b].map((v) => v / 255), max = Math.max(x, y, z), min = Math.min(x, y, z), d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, l * 100];
  const h = max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
  return [h * 60, (d / (1 - Math.abs(2 * l - 1))) * 100, l * 100];
}
export function fromHsl(h, s, l) {
  clamp(h, 360); clamp(s, 100); clamp(l, 100);
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100), f = (n) => { const k = (n + h / 30) % 12; return Math.round((l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255); };
  return [f(0), f(8), f(4)];
}
/** 印刷の目安。実際の印刷ではプロファイルによって変わる。 */
export function toCmyk(rgb) { const [r, g, b] = rgb.map((v) => v / 255), k = 1 - Math.max(r, g, b); return k === 1 ? [0, 0, 0, 100] : [...[r, g, b].map((v) => ((1 - v - k) / (1 - k)) * 100), k * 100]; }
const lum = (rgb) => { const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** WCAG のコントラスト比（1〜21）。 */
export function contrast(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
/** 文字の見やすさの判定。大きい文字は約24px以上、または約19px以上の太字。 */
export const grade = (ratio) => (ratio >= 7 ? 'とても読みやすい（AAA）' : ratio >= 4.5 ? '読みやすい（AA）' : ratio >= 3 ? '大きい文字なら使える' : '読みにくい');
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
