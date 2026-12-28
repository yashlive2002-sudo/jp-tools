// 欠勤・遅刻で引かれる給料と、途中入社・退職の日割り給料。DOM に触らない純粋関数。金額は円、日付は UTC の0時のミリ秒。
// 出典（2026年12月に原文を確認）：厚生労働省「モデル就業規則」令和8年12月版。第42条（欠勤等の扱い。月給 ÷ 1か月平均所定労働時間数）、
// 第43条第2項（途中の採用・退職は、計算期間の所定労働日数を基準に日割り）。1円未満は、働く人に不利にならないように丸める。
import { countBusinessDays } from './holidays.js';

export const WAYS = { avg: '年の平均の働く日数', month: 'その月の働く日数', cal: 'カレンダーの日数' };
const DAY = 864e5;
/** t をふくむ給料の計算期間。close は締め日（0 は月末）。 */
export function period(t, close = 0) {
  if (!Number.isFinite(t)) throw new Error('日付を入れてください'); if (![0, 10, 15, 20, 25].includes(close)) throw new Error('締め日を選んでください');
  const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth();
  if (!close) return { from: Date.UTC(y, m, 1), to: Date.UTC(y, m + 1, 0) };
  const k = d.getUTCDate() > close ? 1 : 0; return { from: Date.UTC(y, m + k - 1, close + 1), to: Date.UTC(y, m + k, close) };
}
/** 土日・祝日を除いた日数。祝日のデータがない年は止める。 */
export function workdays(from, to) {
  const r = countBusinessDays(from, to); if (r.outOfRange) throw new Error('祝日のデータがあるのは2026〜2027年です。ほかの年は、働く日数を入れてください');
  return r.business;
}
const int = (v, lo, hi, msg) => { if (!Number.isInteger(v) || v < lo || v > hi) throw new Error(msg); };
const money = (v) => { if (!Number.isFinite(v) || v < 1 || v > 1e8) throw new Error('月給を入れてください（1億円まで）'); return Math.floor(v); };
/** 3通りの分母を [分子, 分母] で返す（1日分 ＝ 月給 × 分子 ÷ 分母）。 */
function bases(p, holidays, days) {
  int(holidays, 0, 300, '年間休日は0〜300日の整数で入れてください');
  const cal = Math.round((p.to - p.from) / DAY) + 1, month = days ?? workdays(p.from, p.to);
  int(month, 1, cal, `その月の働く日数は1〜${cal}日で入れてください`);
  return { avg: [12, 365 - holidays], month: [1, month], cal: [1, cal] };
}
/** 欠勤・遅刻・早退で引かれる額。absent は欠勤の日数（0.5日きざみ）、minutes は遅刻・早退の合計（分）、hours は1日の働く時間。 */
export function kekkin({ pay, absent = 0, minutes = 0, hours = 8, holidays = 120, t, close = 0, days = null }) {
  pay = money(pay); const p = period(t, close), dm = Math.round(hours * 60);
  if (!(dm >= 60 && dm <= 1440)) throw new Error('1日の働く時間は1〜24時間で入れてください');
  if (!(absent >= 0 && absent <= 31 && Number.isInteger(absent * 2))) throw new Error('欠勤の日数は0〜31日（半日は0.5）で入れてください');
  int(minutes, 0, 20000, '遅刻・早退の時間を確かめてください');
  const b = bases(p, holidays, days), off = absent * dm + minutes;
  const rows = Object.entries(b).map(([key, [n, d]]) => {
    const cut = Math.floor((pay * n * off) / (d * dm));
    return { key, basis: d / n, day: Math.floor((pay * n) / d), hour: Math.floor((pay * n * 60) / (d * dm)), cut: Math.min(cut, pay), paid: Math.max(0, pay - cut) };
  });
  return { ...p, month: b.month[1], rows, all: off >= b.month[1] * dm };
}
/** 途中入社（kind: 'in'、t が初日）・退職（'out'、t が最後の日）の日割り。worked は働く日数（null なら土日・祝日を除いて数える）。 */
export function hiwari({ pay, kind, t, close = 0, holidays = 120, days = null, worked = null }) {
  pay = money(pay); if (kind !== 'in' && kind !== 'out') throw new Error('入社か退職を選んでください');
  const p = period(t, close), from = kind === 'in' ? t : p.from, to = kind === 'in' ? p.to : t, b = bases(p, holidays, days);
  const w = worked ?? workdays(from, to), cal = Math.round((to - from) / DAY) + 1; int(w, 0, cal, `働く日数は0〜${cal}日で入れてください`);
  if (w > b.month[1]) throw new Error('在籍した間の働く日数が、その月の働く日数より多くなっています');
  const rows = Object.entries(b).map(([key, [n, d]]) => ({ key, basis: d / n, count: key === 'cal' ? cal : w, paid: Math.min(pay, Math.ceil((pay * n * (key === 'cal' ? cal : w)) / d)) }));
  return { ...p, start: from, end: to, month: b.month[1], worked: w, cal, rows };
}
