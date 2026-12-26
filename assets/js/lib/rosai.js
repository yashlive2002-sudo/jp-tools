// 労災保険の休業（補償）等給付の目安。DOM に触らない純粋関数。日付は UTC のミリ秒、金額は円。
// 出典（2026年12月に原文を確認）
// - 厚労省「労災保険に関するQ＆A 3-5」：給付基礎日額の60%＋特別支給金20%、4日目から、日額は1円未満切り上げ、給付は1円未満切り捨て
//   https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000154476.html
// - 厚労省「スライド率等について」：最低保障額は2026年8月1日から4,350円（毎年8月に見直し）
export const MIN_BASE = 4350;
const DAY = 86400000;

/** 休み始めた月の前の3か月の日数（賃金の締め日が月末の場合）。 */
export function days3(start) { const d = new Date(start), y = d.getUTCFullYear(), m = d.getUTCMonth(); return Math.round((Date.UTC(y, m, 1) - Date.UTC(y, m - 3, 1)) / DAY); }

/** 給付基礎日額。total は3か月の賃金の合計、worked は働いた日数（日給・時給の人だけ。60%の最低保障がある）。 */
export function baseDaily({ total, days, worked = 0 }) {
  if (!Number.isFinite(total) || total <= 0 || total > 1e8) throw new Error('給料は0より大きく、3か月で1億円以下になるように入れてください');
  const sen = (x) => Math.floor(x * 100 + 1e-6) / 100; // 平均賃金は1銭未満を切り捨て
  let avg = sen(total / days), byWork = false;
  if (worked > 0) {
    if (!Number.isInteger(worked) || worked > days) throw new Error(`働いた日数は1〜${days}日で入れてください`);
    const low = sen((total / worked) * 0.6);
    if (low > avg) { avg = low; byWork = true; }
  }
  const raw = Math.ceil(avg - 1e-9);
  return { avg, byWork, base: Math.max(raw, MIN_BASE), raised: raw < MIN_BASE };
}
/** 1日あたりの給付。wage はその日に一部働いてもらった賃金。 */
export function perDay(base, wage = 0) { const b = Math.max(0, base - wage), main = Math.floor((b * 60) / 100 + 1e-9), extra = Math.floor((b * 20) / 100 + 1e-9); return { main, extra, sum: main + extra }; }

/** start から end まで続けて休む場合。commute は通勤中のケガ。 */
export function rosai({ total, start, end, worked = 0, commute = false }) {
  if (!Number.isFinite(start) || !Number.isFinite(end)) throw new Error('休む期間の日付を入れてください');
  if (end < start) throw new Error('休む最後の日は、休み始めた日以降にしてください');
  const all = Math.round((end - start) / DAY) + 1;
  if (all > 3660) throw new Error('休む期間は10年までで入れてください');
  const days = days3(start), b = baseDaily({ total, days, worked }), d = perDay(b.base), paid = Math.max(0, all - 3);
  return { ...b, ...d, days3: days, all, paid, total: d.sum * paid, month: d.sum * 30, wait: commute ? 0 : Math.ceil(b.avg * 0.6 * Math.min(all, 3) - 1e-9), long: all > 545 };
}
