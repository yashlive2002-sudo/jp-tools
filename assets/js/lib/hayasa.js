// 速さ・時間・距離。DOM に触らない純粋関数。中では m と 秒で計算する。
export const DIST = { km: 1000, m: 1 };
/** 1秒あたり何mか。 */
export const SPEED = { kmh: 1000 / 3600, mmin: 1 / 60, ms: 1 };

const pos = (v, name) => { if (!Number.isFinite(v) || v <= 0 || v > 1e12) throw new Error(`${name}は0より大きい数で入れてください`); };
export function seconds(h = 0, m = 0, s = 0) {
  for (const v of [h, m, s]) if (!Number.isFinite(v) || v < 0 || v > 1e8) throw new Error('時間は0以上の数で入れてください');
  return h * 3600 + m * 60 + s;
}
export function speed(dist, sec) { pos(dist, '距離'); pos(sec, '時間'); const ms = dist / sec; return { ms, mmin: ms * 60, kmh: ms * 3.6, pace: 1000 / ms }; }
export function time(dist, ms) { pos(dist, '距離'); pos(ms, '速さ'); return dist / ms; }
export function distance(ms, sec) { pos(ms, '速さ'); pos(sec, '時間'); return ms * sec; }
/** 秒 → 「1時間23分45秒」。1秒未満は四捨五入。 */
export function hms(sec) {
  const t = Math.round(sec), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return [h && `${h.toLocaleString('ja-JP')}時間`, m && `${m}分`, (s || !t) && `${s}秒`].filter(Boolean).join('');
}
