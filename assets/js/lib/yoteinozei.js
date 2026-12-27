// 所得税の予定納税と、個人事業主の消費税の中間申告。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：国税庁 No.2040「予定納税」、「令和8年分 予定納税について」、減額申請書の書き方（令和8年分）、No.6609「中間申告の方法」。
// 端数：1回分は100円未満切り捨て（所得税法104条。検索結果で確認）。
import { nextOpen } from './okuyami.js';

const down = (v) => Math.floor(v / 100) * 100;
const need = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(`${name}は、0円〜100億円で入れてください`); return Math.floor(v); };
export const LINE = 150000;

/** 納期限と減額申請の期限（休みの日なら次の平日）。 */
export const dates = (year) => ({ first: nextOpen(Date.UTC(year, 6, 31)), second: nextOpen(Date.UTC(year, 10, 30)), cutJuly: nextOpen(Date.UTC(year, 6, 15)), cutNov: nextOpen(Date.UTC(year, 10, 15)), final: nextOpen(Date.UTC(year + 1, 2, 15)) });

/** base は前の年の申告納税額（予定納税基準額）、now は今年の見込みの税額（なければ null）。 */
export function yotei(base, now = null) {
  const b = need(base, '前の年の税額'), one = b >= LINE ? down(b / 3) : 0, total = one * 2;
  if (now === null) return { due: b >= LINE, one, total, rest: null, july: null, nov: null };
  const n = need(now, '今年の税額'), cut = one > 0 && n < b;
  const j = down(n / 3), second = down(Math.max(0, n - one) / 2);
  return { due: b >= LINE, one, total, rest: n - total, july: cut ? { one: j, total: j * 2, rest: n - j * 2 } : null, nov: cut ? { first: one, second, total: one + second, rest: n - one - second } : null };
}

/** 消費税の中間申告（個人）。tax は前の年の消費税の年税額のうち、国の分（地方消費税を除く）。 */
export function chukan(tax, year = 2027) {
  const t = need(tax, '消費税の年税額'), times = t <= 480000 ? 0 : t <= 4000000 ? 1 : t <= 48000000 ? 3 : 11;
  if (!times) return { times, national: 0, local: 0, one: 0, total: 0, dues: [] };
  const national = down((t * { 1: 6, 3: 3, 11: 1 }[times]) / 12), local = down((national * 22) / 78), one = national + local;
  const end = (m) => nextOpen(Date.UTC(year, m, 0)); // 月末
  const dues = times === 1 ? [end(8)] : times === 3 ? [end(5), end(8), end(11)] : [5, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(end);
  return { times, national, local, one, total: one * times, dues };
}
