// 紙のサイズと、拡大・縮小の倍率。DOM に触らない純粋関数。長さは mm、[短い辺, 長い辺]。
/** 長い辺を半分にする（mm 未満は切り捨て）と、次の番号の大きさになる。 */
const series = (name, w, h) => Array.from({ length: 11 }, (_, i) => { const row = [`${name}${i}`, w, h]; [w, h] = [Math.floor(h / 2), w]; return row; });
export const A = series('A', 841, 1189);
/** B判は日本の規格（JIS）。海外の B 判（ISO）とは大きさが違う。 */
export const B = series('B', 1030, 1456);
export const OTHERS = [['はがき', 100, 148], ['L判（写真）', 89, 127], ['2L判（写真）', 127, 178], ['名刺', 55, 91], ['レター（アメリカ）', 216, 279]];
/** 封筒 [名前, 幅, 高さ, 入る紙] */
export const ENVELOPES = [['長形3号', 120, 235, 'A4を三つ折り'], ['長形4号', 90, 205, 'B5を三つ折り'], ['角形2号', 240, 332, 'A4を折らずに'], ['角形3号', 216, 277, 'B5を折らずに'], ['角形6号', 162, 229, 'A5を折らずに・A4を二つ折り']];
const ALL = new Map([...A, ...B, ...OTHERS].map((p) => [p[0], p]));
export const NAMES = [...ALL.keys()];
export function paper(name) { const p = ALL.get(name); if (!p) throw new Error('紙の大きさを選んでください'); return p; }

/** from の紙を to の紙に収めるときの倍率（%、整数に切り捨て）と、to 1枚から from を切り出せる枚数。 */
export function fit(from, to) {
  const [, a, b] = paper(from), [, c, d] = paper(to);
  const percent = Math.floor(Math.min(c / a, d / b) * 100 + 1e-9);
  const cut = Math.max(Math.floor(c / a) * Math.floor(d / b), Math.floor(c / b) * Math.floor(d / a));
  return { percent, area: (c * d) / (a * b), cut };
}
