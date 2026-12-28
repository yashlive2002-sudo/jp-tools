// 平均賃金と、解雇予告手当・休業手当。DOM に触らない純粋関数。日付は UTC の0時のミリ秒、金額は円。
// 出典（2026年12月に原文を確認）：労働基準法 第12条（平均賃金）・第20条（解雇の予告）・第26条（休業手当）、
// 厚生労働省「リーフレットシリーズ労基法20条」（予告日は日数に入れない。締め日15日の計算例）、「モデル就業規則」令和8年12月版 第41条。
// 端数：平均賃金は1銭未満を切り捨て（労災の計算と同じ）、手当は1円未満を四捨五入（労働局の資料の扱い。会社の定めがあればそれによる）。
const DAY = 864e5;
export const CLOSES = [0, 5, 10, 15, 20, 25];
/** t の直前の締め日から前3か月の期間。締め日の当日は、1つ前の締め日を使う。 */
export function periods(t, close = 0) {
  if (!Number.isFinite(t)) throw new Error('日付を入れてください'); if (!CLOSES.includes(close)) throw new Error('締め日を選んでください');
  const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth(), end = (k) => (close ? Date.UTC(y, m + k, close) : Date.UTC(y, m + k + 1, 0)), k = end(0) < t ? 0 : -1;
  return [k - 2, k - 1, k].map((i) => ({ from: end(i - 1) + DAY, to: end(i) }));
}
/**
 * 平均賃金。pays は3つの期間の賃金（額面）。type は 'month'（月給）か 'hour'（日給・時給・出来高）。
 * worked は3か月に働いた日数、fixed は日給・時給の人の賃金のうち、毎月決まった額で払われる分の合計。days は日数の上書き。
 */
export function average({ t, close = 0, pays, type = 'month', worked = 0, fixed = 0, days = null }) {
  const ps = periods(t, close), auto = (ps[2].to - ps[0].from) / DAY + 1, n = days ?? auto;
  if (!Array.isArray(pays) || pays.length !== 3 || pays.some((v) => !Number.isFinite(v) || v < 0 || v > 1e8)) throw new Error('3か月分の賃金を、0円〜1億円で入れてください');
  const total = pays.reduce((a, v) => a + Math.floor(v), 0); if (!total) throw new Error('3か月分の賃金を入れてください');
  if (!Number.isInteger(n) || n < 1 || n > auto) throw new Error(`期間の日数は1〜${auto}日で入れてください`);
  const main = Math.floor(total * 100 / n); let low = 0;
  if (type === 'hour') {
    if (!Number.isInteger(worked) || worked < 1 || worked > n) throw new Error(`働いた日数は1〜${n}日で入れてください`);
    if (!Number.isFinite(fixed) || fixed < 0 || fixed > total) throw new Error('毎月決まった額の分は、賃金の合計までの額で入れてください');
    const f = Math.floor(fixed); low = Math.floor(((total - f) * 60 * n + f * 100 * worked) / (worked * n)); // 第12条第1項の1号・2号
  } else if (type !== 'month') throw new Error('給料の種類を選んでください');
  return { periods: ps, days: n, total, main: main / 100, low: low / 100, byLow: low > main, sen: Math.max(main, low), avg: Math.max(main, low) / 100 };
}
const yen = (sen, k = 1) => Math.floor((sen * k * 2 + 100) / 200); // 1円未満を四捨五入
/** 解雇予告手当。notice は予告した日、leave は解雇する日。 */
export function yokoku({ notice, leave, ...o }) {
  if (!Number.isFinite(notice) || !Number.isFinite(leave)) throw new Error('予告した日と解雇の日を入れてください');
  if (leave < notice) throw new Error('解雇の日は、予告した日と同じか、それよりあとの日にしてください');
  const a = average({ t: notice, ...o }), given = Math.round((leave - notice) / DAY), short = Math.max(0, 30 - given);
  return { ...a, given, short, pay: yen(a.sen, short) };
}
/** 休業手当。off は休みになった日数（働くはずだった日だけ）。 */
export function kyugyo({ start, off, ...o }) {
  if (!Number.isInteger(off) || off < 1 || off > 366) throw new Error('休みになった日数は1〜366日の整数で入れてください');
  const a = average({ t: start, ...o }); return { ...a, off, day: a.sen * 0.6 / 100, pay: Math.floor((a.sen * off * 60 * 2 + 10000) / 20000) };
}
