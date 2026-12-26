// データ量・通信速度・時間。DOM に触らない純粋関数。1GB＝1,000MB、1バイト＝8ビットで計算する。
export const UNITS = { KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12 };
const pos = (v, name) => { if (!Number.isFinite(v) || v <= 0 || v > 1e9) throw new Error(`${name}は0より大きく、10億以下の数で入れてください`); };
/** size と unit のファイルを、mbps の速さで送るのにかかる秒数。 */
export function seconds(size, unit, mbps) { pos(size, 'データ量'); pos(mbps, '通信速度'); return (size * UNITS[unit] * 8) / (mbps * 1e6); }
/** その時間で終えるのに必要な速さ（Mbps）。 */
export function speedFor(size, unit, sec) { pos(size, 'データ量'); pos(sec, '時間'); return (size * UNITS[unit] * 8) / (sec * 1e6); }
/** mbps の動画や音声を hours 時間流したときのデータ量（GB）。 */
export function usage(mbps, hours) { pos(mbps, '1秒あたりのデータ量'); pos(hours, '時間'); return (mbps * 3600 * hours) / 8000; }
/** gb で何時間使えるか。 */
export function hoursFor(gb, mbps) { pos(gb, '使えるデータ量'); pos(mbps, '1秒あたりのデータ量'); return (gb * 8000) / (mbps * 3600); }
export function timeText(sec) {
  if (sec < 1) return '1秒未満';
  if (sec < 60) return `約${sec < 10 ? Math.round(sec * 10) / 10 : Math.round(sec)}秒`;
  const m = Math.round(sec / 60);
  if (sec < 600) { const s = Math.round(sec); return `約${Math.floor(s / 60)}分${s % 60 ? `${s % 60}秒` : ''}`; }
  if (m < 60) return `約${m}分`;
  if (m < 1440) return `約${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}`;
  const h = Math.round(sec / 3600);
  return `約${Math.floor(h / 24).toLocaleString('ja-JP')}日${h % 24 ? `${h % 24}時間` : ''}`;
}
