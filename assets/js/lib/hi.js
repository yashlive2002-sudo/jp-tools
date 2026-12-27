// 比の計算と縮尺。DOM に触らない純粋関数。
const chk = (v, name = '数') => { if (!Number.isFinite(v) || v <= 0 || v > 1e12) throw new Error(`${name}は0より大きい数で入れてください`); };
/** a:b ＝ c:x の x。 */
export function fourth(a, b, c) { [a, b, c].forEach((v) => chk(v)); return (b * c) / a; }
/** いちばん簡単な整数の比。小数は6桁まで。 */
export function simplify(list) {
  if (list.length < 2) throw new Error('数を2つ以上入れてください');
  list.forEach((v) => chk(v));
  const d = Math.max(...list.map((v) => (String(v).split('.')[1] ?? '').length));
  if (d > 6 || list.some((v) => String(v).includes('e'))) throw new Error('小数は6桁までで入れてください');
  const n = list.map((v) => BigInt(Math.round(v * 10 ** d))), gcd = (a, b) => (b ? gcd(b, a % b) : a), g = n.reduce(gcd);
  return n.map((v) => v / g);
}
const UNIT = '(?:km|cm|mm|m2|m|kg|mL|ml|g|L|px|円|人|個|本|枚|点)';
/** 「1920：1080」「3, 4, 5」「30m：50m」のような比の書き方を、数の並びにする。
 * 「:」や空白で区切ってあるときの「1,920」は桁区切り。それがない「100,200」はカンマで区切る。
 * 単位は外して読む。単位がまざるとき（1m：50cm）は、取り違えないように止める。 */
export function parseRatio(text) {
  const tokens = String(text).normalize('NFKC').replace(/([\d%\w])\s*[対×xX]\s*(?=\d)/g, '$1:').split(/[\s:、]+/).map((t) => t.replace(/^,+|,+$/g, '')).filter(Boolean);
  const thousands = new RegExp(`^\\d{1,3}(,\\d{3})+(\\.\\d+)?${UNIT}?$`);
  const parts = tokens.flatMap((t) => (tokens.length > 1 && thousands.test(t) ? [t.replaceAll(',', '')] : t.split(',').filter(Boolean)));
  const units = new Set();
  const list = parts.map((p) => {
    const m = p.match(new RegExp(`^(\\d*\\.?\\d+)(${UNIT}?)$`));
    if (!m) throw new Error(`「${p.slice(0, 20)}」を数字として読めません`);
    if (m[2]) units.add(m[2] === 'ml' ? 'mL' : m[2]);
    return Number(m[1]);
  });
  if (units.size > 1) throw new Error(`単位がまざっています（${[...units].slice(0, 3).join('と')}）。1つの単位にそろえてください`);
  return list;
}
/** 合計 total を比で分ける。 */
export function share(total, list) { chk(total, '合計'); list.forEach((v) => chk(v)); const s = list.reduce((a, b) => a + b, 0); return list.map((v) => (total * v) / s); }
/** 縮尺 1:scale。地図の cm → 実際の cm。 */
export const real = (cm, scale) => { chk(cm, '長さ'); chk(scale, '縮尺'); return cm * scale; };
export const onMap = (cm, scale) => { chk(cm, '長さ'); chk(scale, '縮尺'); return cm / scale; };
export const scaleOf = (map, actual) => { chk(map, '長さ'); chk(actual, '長さ'); return actual / map; };
