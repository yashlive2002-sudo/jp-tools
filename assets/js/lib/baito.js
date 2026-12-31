// バイト代（シフト制の1か月の給料）の計算。DOM に触らない純粋関数。時間は分、金額は円。
// 出典（2026年12月確認）: 労働基準法 第32条（1日8時間・週40時間）、第34条（休憩）、第37条（割増賃金）。割増率と端数処理は zangyo.js と同じ。
import { workTime, parseClock } from './jikan.js';

/** 1回の勤務。休憩は深夜（22時〜5時）以外の時間から先にとったものとして計算する。 */
export function shift({ start, end, rest = 0 }) {
  const w = workTime({ start, end, rest });
  return { ...w, night: Math.min(w.night, w.work), over: Math.max(0, w.work - 480) };
}

/** 1か月分の合計。shifts は { start, end, rest, days } の配列。wage は時給、transport は1日の交通費。 */
export function month({ wage, transport = 0, shifts }) {
  if (!(wage > 0 && wage <= 1e6)) throw new Error('時給を1円以上、100万円以下で入れてください');
  if (!(transport >= 0 && transport <= 1e6)) throw new Error('交通費は0円以上、100万円以下で入れてください');
  let days = 0, work = 0, night = 0, over = 0;
  const rows = shifts.map((s) => {
    if (!Number.isInteger(s.days) || s.days < 0 || s.days > 31) throw new Error('日数は0〜31の整数で入れてください');
    const r = shift(s);
    days += s.days; work += r.work * s.days; night += r.night * s.days; over += r.over * s.days;
    return { ...r, days: s.days };
  });
  if (!days) throw new Error('1か月に入る日数を入れてください');
  const pay = (min, percent) => Math.round((wage * min * percent) / 6000);
  const base = pay(work, 100), nightPay = pay(night, 25), overPay = pay(over, 25) + pay(Math.max(0, over - 3600), 25);
  const total = base + nightPay + overPay;
  return { rows, days, work, night, over, base, nightPay, overPay, total, transport: Math.round(transport * days), perDay: Math.round(total / days) };
}

/** 「18:00-23:00 60」の形の行を読む。先頭の日付（12/1 など）は読み飛ばす。最後の数字は休憩（分）。 */
export function parseShifts(text) {
  const lines = String(text).normalize('NFKC').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) throw new Error('勤務を1行に1日ずつ入れてください');
  if (lines.length > 100) throw new Error('一度に計算できるのは100行までです');
  return lines.map((raw, i) => {
    // 表計算ソフトからの貼り付け（始まりと終わりがタブ区切り）や、よくある書き足しをそろえる
    const l = raw.replace(/^(?:\d{4}|令和\d{1,2})[年/.\-](?=\d{1,2}[月/.\-]\d)/, '')
      .replace(/(\d{1,2}:\d{2})[ ]*\t\s*(?=(?:翌日?)?\d{1,2}:\d{2})/, '$1-')
      .replace(/(\d{1,2})時半/g, '$1時30分')
      .replace(/[(]\s*(休憩[^)]*)\)\s*$/, ' $1')
      .replace(/[、,]\s*(?=(?:休憩|\d{1,3}\s*分?$))/, ' ')
      .replace(/休憩\s*(?:なし|無し)/, '0')
      .replace(/休憩\s*:/, '休憩 ')
      .trim();
    const m = /^(?:(?:\d{1,2}月)?\d{1,2}(?:\/\d{1,2}|日)(?:\s*\([^)]*\)\s*|\s+))?(\d{1,2}(?::?\d{2})?|\d{1,2}時(?:\d{1,2}分)?)\s*[-~〜–—−ー→]\s*翌?日?\s*(\d{1,2}(?::?\d{2})?|\d{1,2}時(?:\d{1,2}分)?)(?:\s+(?:休憩)?\s*(?:(\d):([0-5]\d)|(?:(\d)時間)?\s*(?:(\d{1,3})\s*分?)?))?$/.exec(l);
    const clock = (s) => parseClock(/^\d{1,2}$/.test(s) ? `${s}:00` : s);
    const start = m && clock(m[1]), end = m && clock(m[2]);
    if (!m || start === null || end === null) throw new Error(`${i + 1}行目が読み取れません。「18:00-23:00 60」のように入れてください`);
    return { start, end, rest: Number(m[3] ?? m[5] ?? 0) * 60 + Number(m[4] ?? m[6] ?? 0), days: 1 };
  });
}

/** 目標の額に届くまでの時間（分。切り上げ）と回数。割増は考えない。 */
export function goal({ yen, wage, hours }) {
  if (!(yen > 0 && yen <= 1e8)) throw new Error('目標の額を1円以上、1億円以下で入れてください');
  if (!(wage > 0 && wage <= 1e6)) throw new Error('時給を1円以上、100万円以下で入れてください');
  if (!(hours > 0 && hours <= 24)) throw new Error('1回の時間は、0より大きく24以下で入れてください');
  const min = Math.ceil((yen * 60) / wage - 1e-9), per = Math.round(hours * 60);
  if (per < 1) throw new Error('1回の時間は1分以上で入れてください');
  return { min, times: Math.ceil(min / per), week: (min * 12) / (365 / 7) };
}

/** 週の時間から、1か月の平均の額（1年＝365日÷7週を12か月で割る）。 */
export const monthlyFromWeek = (wage, hours) => Math.round((wage * hours * 365) / 84);
