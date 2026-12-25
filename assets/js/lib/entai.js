// 国税の延滞税の目安。DOM に触らない純粋関数。金額は円、日付は YYYY-MM-DD。
//
// 出典（2026年12月に確認）: 国税庁 No.9205「延滞税について」（年ごとの割合）、「延滞税の計算方法」
// 端数: 本税は1万円未満切り捨て（1万円未満なら延滞税なし）、期間ごとの額は1円未満切り捨て、合計は100円未満切り捨て、1,000円未満なら0円。

/** [年, 納期限の翌日から2か月まで, その後]（%を10倍した整数）。 */
export const RATES = { 2021: [25, 88], 2022: [24, 87], 2023: [24, 87], 2024: [24, 87], 2025: [24, 87], 2026: [28, 91], 2027: [32, 95] };
const DAY = 86400000;
const parse = (s, name) => {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(s ?? '') ? Date.parse(`${s}T00:00:00Z`) : NaN;
  if (Number.isNaN(t)) throw new Error(`${name}を入れてください`);
  return t;
};
export const iso = (t) => new Date(t).toISOString().slice(0, 10);

/** 納期限の翌日から2か月を経過する日。応当日の前日。応当日がなければ月末。 */
export function twoMonths(due) {
  const s = new Date(due + DAY), y = s.getUTCFullYear(), m = s.getUTCMonth(), d = s.getUTCDate();
  const last = new Date(Date.UTC(y, m + 3, 0)).getUTCDate();
  return d > last ? Date.UTC(y, m + 2, last) : Date.UTC(y, m + 2, d) - DAY;
}
/** 期間のリスト（[開始, 終了]、両端を含む）を年ごとに区切って、割合×日数を合計する。col は 0＝低い割合、1＝高い割合。 */
function part(base, spans, col) {
  const rows = [];
  let sum = 0;
  for (const [from, to] of spans) {
    for (let a = from; a <= to;) {
      const y = new Date(a).getUTCFullYear(), b = Math.min(to, Date.UTC(y, 11, 31)), days = (b - a) / DAY + 1;
      if (!RATES[y]) throw new Error('2021年1月1日〜2027年12月31日の期間で計算できます');
      sum += base * RATES[y][col] * days;
      rows.push({ from: iso(a), to: iso(b), days, rate: RATES[y][col] / 10 });
      a = b + DAY;
    }
  }
  return { rows, amount: Math.floor(sum / 365000) };
}
/**
 * @param {number} p.tax 納める本税（修正申告なら、追加で納める額）
 * @param {string} p.legal 法定納期限
 * @param {string} p.paid 納める日
 * @param {'normal'|'late'|'fix'} p.kind 期限内に申告／期限後に申告／期限内に申告したあと修正申告
 * @param {string} [p.filed] 期限後申告・修正申告をした日（この日が納期限になる）
 */
export function entai({ tax, legal, paid, kind = 'normal', filed }) {
  if (!Number.isFinite(tax) || tax < 0 || tax > 1e12) throw new Error('納める税金を0円以上で入れてください');
  const l = parse(legal, '法定納期限'), p = parse(paid, '納める日');
  const due = kind === 'normal' ? l : parse(filed, '申告した日');
  if (due < l) throw new Error('申告した日は、法定納期限より後にしてください');
  if (kind !== 'normal' && p < due) throw new Error('納める日は、申告した日と同じか後にしてください');
  const base = Math.floor(tax / 10000) * 10000, split = twoMonths(due), end = Math.min(p, split);
  // 期限内申告から1年を過ぎて修正申告したときは、1年を経過する日の翌日〜申告日を数えない（重加算税の場合を除く）
  const d = new Date(l), year1 = Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate());
  const skip = kind === 'fix' && due > year1;
  const low = part(base, skip ? [[l + DAY, year1], [due + DAY, end]] : [[l + DAY, end]], 0), high = part(base, [[split + DAY, p]], 1);
  const days = [...low.rows, ...high.rows].reduce((a, r) => a + r.days, 0);
  const raw = Math.floor((low.amount + high.amount) / 100) * 100;
  return { base, days, split: iso(split), low, high, raw, total: raw < 1000 ? 0 : raw, skip };
}
