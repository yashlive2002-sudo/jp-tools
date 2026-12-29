// 凸レンズがつくる像の位置と大きさ。DOM に触らない純粋関数。長さは cm。
// うすいレンズの式 1/a + 1/b = 1/f（a：レンズから物体、b：レンズから像、f：焦点距離）。
// b がマイナスのときは虚像（物体と同じ側）。

const MAX = 1e5, MIN = 0.01, TOL = 1e-9;

/** 四捨五入して有効数字4けたまで。 */
export const fmt = (v) => v.toLocaleString('ja-JP', { maximumSignificantDigits: 4 });

/** 「15」「１５ｃｍ」「150mm」を cm の数にする。空欄は null。 */
export function parseLength(text, label) {
  const s = String(text).normalize('NFKC').replace(/センチ(メートル)?/g, 'cm').replace(/ミリ(メートル)?/g, 'mm').replace(/\s/g, '').toLowerCase();
  if (s === '') return null;
  const m = s.match(/^(\d+(?:\.\d*)?|\.\d+)(cm|mm)?$/);
  if (!m) throw new Error(`${label}の「${s.slice(0, 16)}」が読めません。cm の数字で入れてください（例：15）`);
  const v = m[2] === 'mm' ? Number(m[1]) / 10 : Number(m[1]);
  if (!(v >= MIN && v <= MAX)) throw new Error(`${label}は、0.01cm から 10万cm までで入れてください`);
  return v;
}

const need = (v, label) => { if (v === null || !(v > 0)) throw new Error(`${label}を入れてください`); };
const same = (x, y) => Math.abs(x - y) <= y * TOL;

/** 焦点距離と物体の距離から、像を調べる。zone は物体の位置。焦点の上では像ができない（b と倍率は null）。 */
export function image(f, a) {
  need(f, '焦点距離'); need(a, 'レンズから物体までの距離');
  const zone = same(a, f) ? 'focus' : same(a, 2 * f) ? 'twice' : a < f ? 'inside' : a < 2 * f ? 'between' : 'far';
  if (zone === 'focus') return { zone, kind: 'none', b: null, m: null };
  const b = zone === 'twice' ? 2 * f : a * f / (a - f);
  return { zone, kind: b > 0 ? 'real' : 'virtual', b, m: Math.abs(b) / a };
}

/** 物体と、はっきり像がうつるスクリーンの距離から、焦点距離を出す（実像）。 */
export function focalLength(a, b) {
  need(a, 'レンズから物体までの距離'); need(b, 'レンズからスクリーンまでの距離');
  return a * b / (a + b);
}

/** 焦点距離とスクリーンの距離から、物体を置く位置を出す（実像）。 */
export function objectDistance(f, b) {
  need(f, '焦点距離'); need(b, 'レンズからスクリーンまでの距離');
  if (b <= f * (1 + TOL)) throw new Error('スクリーンが焦点距離以内にあると、像はうつりません。焦点距離より遠くしてください');
  return same(b, 2 * f) ? 2 * f : b * f / (b - f);
}

/**
 * 作図用の座標。レンズは x=0、物体は左の (-a, 1)（高さを1とする）。縦と横の縮尺は別でよい（直線は直線のまま）。
 * rays は3本の光。それぞれ実際の光の道 solid と、虚像をたどる点線 dashed。
 * 像が遠すぎる、物体が焦点の上などで描けないときは null。
 */
export function diagram(f, a) {
  const { b, m, kind } = image(f, a);
  if (b === null || Math.abs(b) > 8 * f || a > 8 * f || a < f / 8) return null;
  const tip = -b / a; // 像の先端の高さ（実像は下向き、虚像は上向き）
  const right = Math.max(b, 2 * f) * 1.15, left = -Math.max(a, 2 * f, -b) * 1.15;
  const at = (x0, y0, x1, y1, x) => y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  const out = [];
  // 1. 軸に平行に入り、反対側の焦点を通る
  out.push({ solid: [[-a, 1], [0, 1], [right, at(0, 1, f, 0, right)]] });
  // 2. レンズの中心を通り、まっすぐ進む
  out.push({ solid: [[-a, 1], [0, 0], [right, at(-a, 1, 0, 0, right)]] });
  // 3. 手前の焦点を通る（虚像のときは、焦点から来たように進む）方向でレンズに入り、軸に平行に出る
  out.push({ solid: [[-a, 1], [0, tip], [right, tip]], lead: a < f ? [[-f, 0], [-a, 1]] : null });
  if (kind === 'virtual') for (const r of out) r.dashed = [r.solid[1], [b, tip]];
  return { a, b, f, m, tip, left, right, rays: out };
}
