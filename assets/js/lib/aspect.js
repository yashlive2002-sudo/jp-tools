// 縦横比と、画像のサイズ・印刷の大きさ。DOM に触らない純粋関数。
export const COMMON = [[1, 1, 'アイコン・SNSの正方形'], [16, 9, 'テレビ・動画'], [9, 16, 'スマホの縦動画'], [4, 3, '昔のテレビ・スマホの写真'], [3, 4, '縦の写真'], [3, 2, '一眼カメラの写真・はがきに近い'], [2, 3, '縦の写真'], [16, 10, 'パソコンの画面'], [21, 9, '横長のモニター・映画'], [4, 5, 'SNSの縦長'], [1.91, 1, 'SNSのリンク画像']];
/** 印刷の大きさ [名前, 短い辺mm, 長い辺mm] */
export const PAPERS = { l: ['L判', 89, 127], '2l': ['2L判', 127, 178], hagaki: ['はがき', 100, 148], a4: ['A4', 210, 297], a3: ['A3', 297, 420], b5: ['B5', 182, 257], b4: ['B4', 257, 364] };
const size = (v, name) => { if (!Number.isFinite(v) || v <= 0 || v > 1e6) throw new Error(`${name}は0より大きい数で入れてください`); };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** 幅と高さから、いちばん簡単な整数の比と、近いよくある比（差1%以内）。 */
export function ratio(w, h) {
  size(w, '幅'); size(h, '高さ');
  const k = [1, 10, 100, 1000].find((x) => Number.isInteger(Math.round(w * x * 1e6) / 1e6) && Number.isInteger(Math.round(h * x * 1e6) / 1e6));
  if (!k) throw new Error('小数は3けたまでにしてください');
  const a = Math.round(w * k), b = Math.round(h * k), g = gcd(a, b), r = w / h;
  const near = COMMON.map((c) => [c, Math.abs(c[0] / c[1] / r - 1)]).sort((x, y) => x[1] - y[1])[0];
  return { w: a / g, h: b / g, value: r, near: near[1] <= 0.01 ? { name: `${near[0][0]}:${near[0][1]}`, use: near[0][2], exact: near[1] < 1e-9 } : null };
}
/** 比 rw:rh を保ったまま、片方の長さからもう片方を出す。 */
export function resize({ rw, rh, w, h }) {
  size(rw, '比の幅'); size(rh, '比の高さ');
  if (w !== undefined) { size(w, '幅'); return { w, h: (w * rh) / rw }; }
  size(h, '高さ'); return { w: (h * rw) / rh, h };
}
/** 用紙に dpi で印刷するのに必要な画素数。 */
export function need(paper, dpi) {
  if (!PAPERS[paper]) throw new Error('用紙を選んでください');
  if (!(dpi >= 30 && dpi <= 2400)) throw new Error('解像度は30〜2400dpiで入れてください');
  const [, a, b] = PAPERS[paper], px = (mm) => Math.ceil((mm / 25.4) * dpi - 1e-9);
  return { short: px(a), long: px(b), mega: (px(a) * px(b)) / 1e6 };
}
/** 画像を用紙いっぱい（余白なし）に印刷したときの、実際の細かさ（dpi）。 */
export function dpiOn(paper, w, h) {
  size(w, '幅'); size(h, '高さ');
  const [, a, b] = PAPERS[paper], s = Math.min(w, h), l = Math.max(w, h);
  return Math.floor(Math.min((s / a) * 25.4, (l / b) * 25.4));
}
