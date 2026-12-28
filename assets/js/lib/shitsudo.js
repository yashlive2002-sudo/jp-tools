// 湿度・水蒸気量・冷やしたときの水滴の計算（中2理科）。DOM に触らない純粋関数。
// 飽和水蒸気量の表は持たず、問題や教科書の表の値を入れてもらう。
const MAX = 1e6;

/** 「17.3g/m³」「５４％」を数にする。空欄は null。 */
export function parseNum(text, name) {
  const s = String(text).normalize('NFKC').replace(/[\s,]/g, '').toLowerCase().replace(/(g\/m\^?3|%|パーセント|m\^?3)$/, '');
  if (s === '') return null;
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) throw new Error(`${name}の「${String(text).slice(0, 16)}」が読めません。0以上の数字で入れてください`);
  const v = Number(s);
  if (v > MAX) throw new Error(`${name}が大きすぎます`);
  return v;
}

/** 浮動小数の誤差を消す。 */
const clean = (v) => Number(v.toPrecision(12));
const positive = (s, name) => { if (!(s > 0)) throw new Error(`${name}は0より大きい数で入れてください`); };

/** 湿度 h（%）＝ 水蒸気量 w ÷ 飽和水蒸気量 s × 100。w・s は g/m³。2つから残り1つを出す。 */
export function humidity({ w = null, s = null, h = null }) {
  const n = [w, s, h].filter((x) => x !== null).length;
  if (n < 2) throw new Error('水蒸気量・飽和水蒸気量・湿度のうち、2つを入れてください');
  if (n > 2) throw new Error('入れるのは2つだけです。求めたい欄は空にしてください');
  if (s !== null) positive(s, '飽和水蒸気量');
  if (h !== null && h > 100) throw new Error('湿度は100%までです');
  if (w !== null && s !== null && w > s) throw new Error('水蒸気量は飽和水蒸気量より多くなれません（超えた分は水滴になります。「冷やしたときの水滴」で計算します）');
  if (h === null) return { w, s, h: clean((w / s) * 100), found: 'h' };
  if (w === null) return { w: clean((s * h) / 100), s, h, found: 'w' };
  if (!(h > 0) || !(w > 0)) throw new Error('飽和水蒸気量を求めるには、水蒸気量と湿度を0より大きくしてください');
  return { w, s: clean((w / h) * 100), h, found: 's' };
}

/**
 * 1m³ に w（g）の水蒸気をふくむ空気を、飽和水蒸気量が s（g/m³）になる温度まで下げる。
 * drop = 1m³ あたりの水滴、total = 体積 volume（m³）全体の水滴、after = 残る水蒸気量、h = 冷やした後の湿度。
 */
export function cooling({ w = null, s = null, volume = null }) {
  if (w === null || s === null) throw new Error('今の水蒸気量と、冷やした温度の飽和水蒸気量を入れてください');
  positive(s, '飽和水蒸気量');
  const v = volume ?? 1;
  positive(v, '空気の体積');
  const drop = clean(Math.max(0, w - s)), after = Math.min(w, s);
  return { drop, total: clean(drop * v), after, h: clean((after / s) * 100), volume: v };
}
