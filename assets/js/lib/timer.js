// タイマー・ストップウォッチ・カウントダウンの時間の表示と計算。DOM に触らない純粋関数。
const p2 = (n) => String(n).padStart(2, '0');
/** ミリ秒 → 「1:02:03」「02:03」。up なら切り上げ（タイマーの残り時間用）。 */
export function clock(ms, up = false) {
  const t = Math.max(0, up ? Math.ceil(ms / 1000) : Math.floor(ms / 1000)), h = Math.floor(t / 3600);
  return `${h ? `${h}:` : ''}${p2(Math.floor((t % 3600) / 60))}:${p2(t % 60)}`;
}
/** ストップウォッチ用。100分の1秒まで。 */
export const clockCs = (ms) => `${clock(ms)}.${p2(Math.floor((ms % 1000) / 10))}`;
export function duration(h, m, s) {
  for (const v of [h, m, s]) if (!Number.isFinite(v) || v < 0) throw new Error('時間は0以上の数で入れてください');
  const ms = Math.round((h * 3600 + m * 60 + s) * 1000);
  if (ms < 1000 || ms > 359999000) throw new Error('時間は1秒〜99時間59分59秒で入れてください');
  return ms;
}
/** 目標の時刻までの残り。過ぎていれば past が true で、過ぎた時間を返す。 */
export function until(target, now) {
  const past = target < now, t = Math.floor(Math.abs(target - now) / 1000);
  return { past, days: Math.floor(t / 86400), hours: Math.floor((t % 86400) / 3600), minutes: Math.floor((t % 3600) / 60), seconds: t % 60, total: t };
}
