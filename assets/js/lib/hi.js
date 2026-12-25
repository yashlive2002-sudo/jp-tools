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
/** 合計 total を比で分ける。 */
export function share(total, list) { chk(total, '合計'); list.forEach((v) => chk(v)); const s = list.reduce((a, b) => a + b, 0); return list.map((v) => (total * v) / s); }
/** 縮尺 1:scale。地図の cm → 実際の cm。 */
export const real = (cm, scale) => { chk(cm, '長さ'); chk(scale, '縮尺'); return cm * scale; };
export const onMap = (cm, scale) => { chk(cm, '長さ'); chk(scale, '縮尺'); return cm / scale; };
export const scaleOf = (map, actual) => { chk(map, '長さ'); chk(actual, '長さ'); return actual / map; };
