// 日本の祝日・休日と、営業日の計算。日付は dates.js と同じく UTC の時刻値（ミリ秒）で扱う。
//
// 祝日データの出典:
//  - 内閣府「国民の祝日について」 https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html
//  - 春分の日・秋分の日は、国立天文台が前年2月に官報で公表する「暦要項」による
//    （2026年分は令和7年2月、2027年分は令和8年2月に公表）
//  - 振替休日・国民の休日のルールは「国民の祝日に関する法律」第3条（e-Gov法令検索）
// 2028年以降の春分・秋分は前年2月まで確定しないため、データは2026〜2027年だけ持つ。

import { formatISO, addDays } from './dates.js';

export const HOLIDAY_YEARS = { from: 2026, to: 2027 };

/** 2026〜2027年の「国民の祝日」と休日（内閣府の一覧と同じ内容）。 */
export const HOLIDAYS = {
  '2026-01-01': '元日',
  '2026-01-12': '成人の日',
  '2026-02-11': '建国記念の日',
  '2026-02-23': '天皇誕生日',
  '2026-03-20': '春分の日',
  '2026-04-29': '昭和の日',
  '2026-05-03': '憲法記念日',
  '2026-05-04': 'みどりの日',
  '2026-05-05': 'こどもの日',
  '2026-05-06': '休日（振替休日）',
  '2026-07-20': '海の日',
  '2026-08-11': '山の日',
  '2026-09-21': '敬老の日',
  '2026-09-22': '休日（国民の休日）',
  '2026-09-23': '秋分の日',
  '2026-10-12': 'スポーツの日',
  '2026-11-03': '文化の日',
  '2026-11-23': '勤労感謝の日',
  '2027-01-01': '元日',
  '2027-01-11': '成人の日',
  '2027-02-11': '建国記念の日',
  '2027-02-23': '天皇誕生日',
  '2027-03-21': '春分の日',
  '2027-03-22': '休日（振替休日）',
  '2027-04-29': '昭和の日',
  '2027-05-03': '憲法記念日',
  '2027-05-04': 'みどりの日',
  '2027-05-05': 'こどもの日',
  '2027-07-19': '海の日',
  '2027-08-11': '山の日',
  '2027-09-20': '敬老の日',
  '2027-09-23': '秋分の日',
  '2027-10-11': 'スポーツの日',
  '2027-11-03': '文化の日',
  '2027-11-23': '勤労感謝の日',
};

/** 暦要項で公表済みの春分日・秋分日（[月, 日]）。 */
const EQUINOX = {
  2026: { spring: 20, autumn: 23 },
  2027: { spring: 21, autumn: 23 },
};

const dow = (t) => new Date(t).getUTCDay();
const nthMonday = (y, m, n) => {
  const first = Date.UTC(y, m - 1, 1);
  const offset = (8 - dow(first)) % 7; // 最初の月曜まで
  return addDays(first, offset + (n - 1) * 7);
};

/**
 * 祝日法のルールから、その年の祝日・休日を組み立てる（テストでデータと突き合わせる用）。
 * 第2条の祝日 → 第3条第2項（振替休日）→ 第3条第3項（国民の休日）の順に決める。
 */
export function holidaysByRule(year) {
  const eq = EQUINOX[year];
  if (!eq) return null;
  const d = (m, day) => Date.UTC(year, m - 1, day);
  const base = new Map([
    [d(1, 1), '元日'],
    [nthMonday(year, 1, 2), '成人の日'],
    [d(2, 11), '建国記念の日'],
    [d(2, 23), '天皇誕生日'],
    [d(3, eq.spring), '春分の日'],
    [d(4, 29), '昭和の日'],
    [d(5, 3), '憲法記念日'],
    [d(5, 4), 'みどりの日'],
    [d(5, 5), 'こどもの日'],
    [nthMonday(year, 7, 3), '海の日'],
    [d(8, 11), '山の日'],
    [nthMonday(year, 9, 3), '敬老の日'],
    [d(9, eq.autumn), '秋分の日'],
    [nthMonday(year, 10, 2), 'スポーツの日'],
    [d(11, 3), '文化の日'],
    [d(11, 23), '勤労感謝の日'],
  ]);
  const all = new Map(base);
  // 第3条第2項: 祝日が日曜日のときは、その日以降で最も近い「祝日でない日」を休日とする。
  for (const t of base.keys()) {
    if (dow(t) !== 0) continue;
    let x = addDays(t, 1);
    while (all.has(x)) x = addDays(x, 1);
    all.set(x, '休日（振替休日）');
  }
  // 第3条第3項: 前日と翌日が祝日である日（祝日でないものに限る）は休日とする。
  for (const t of base.keys()) {
    const next = addDays(t, 1), after = addDays(t, 2);
    if (!all.has(next) && base.has(after) && dow(next) !== 0) all.set(next, '休日（国民の休日）');
  }
  const out = {};
  [...all.keys()].sort((a, b) => a - b).forEach((t) => { out[formatISO(t)] = all.get(t); });
  return out;
}

/** 祝日・休日ならその名前、そうでなければ null。 */
export function holidayName(t) {
  return HOLIDAYS[formatISO(t)] ?? null;
}

/** その日の祝日データを持っているか。 */
export function hasHolidayData(t) {
  const y = new Date(t).getUTCFullYear();
  return y >= HOLIDAY_YEARS.from && y <= HOLIDAY_YEARS.to;
}

/** 年末年始（12月29日〜1月3日。行政機関の休日に関する法律 第1条と同じ範囲）。 */
export function isNenmatsuNenshi(t) {
  const dt = new Date(t), m = dt.getUTCMonth() + 1, day = dt.getUTCDate();
  return (m === 12 && day >= 29) || (m === 1 && day <= 3);
}

/**
 * 休みの日かどうか。理由（'土曜' '日曜' 祝日名 '年末年始'）を返し、営業日なら null。
 * opts: { saturday: 土曜を休みにする(既定 true), holidays: 祝日を休みにする(既定 true), nenmatsu: 年末年始を休みにする(既定 false) }
 */
export function closedReason(t, opts = {}) {
  const { saturday = true, holidays = true, nenmatsu = false } = opts;
  const w = dow(t);
  if (holidays) { const h = holidayName(t); if (h) return h; }
  if (w === 0) return '日曜';
  if (saturday && w === 6) return '土曜';
  if (nenmatsu && isNenmatsuNenshi(t)) return '年末年始';
  return null;
}

export const isBusinessDay = (t, opts) => closedReason(t, opts) === null;

/**
 * a から b までの営業日数。両端を含めて数える（includeStart=false で開始日を除く）。
 * a > b のときは a と b を入れ替えて数える。
 * 戻り値: { business, calendar, closed: [{date, reason}], outOfRange }
 *  outOfRange は、祝日を休みにしているのに祝日データのない年が含まれていたら true。
 */
export function countBusinessDays(a, b, opts = {}) {
  let [s, e] = a <= b ? [a, b] : [b, a];
  if (opts.includeStart === false) s = addDays(s, 1);
  let business = 0, calendar = 0, outOfRange = false;
  const closed = [];
  for (let t = s; t <= e; t = addDays(t, 1)) {
    calendar += 1;
    if (opts.holidays !== false && !hasHolidayData(t)) outOfRange = true;
    const r = closedReason(t, opts);
    if (r) closed.push({ date: formatISO(t), reason: r });
    else business += 1;
  }
  return { business, calendar, closed, outOfRange };
}

/**
 * t から n 営業日後（n が負なら前）の日付。t 自身は数えない（翌営業日が1営業日目）。
 * n = 0 のときは t が休みなら次の営業日、営業日なら t を返す。
 * 戻り値: { date, outOfRange }
 */
export function addBusinessDays(t, n, opts = {}) {
  if (!Number.isInteger(n)) throw new Error('営業日数は整数で指定してください');
  if (Math.abs(n) > 3650) throw new Error('営業日数が大きすぎます');
  let outOfRange = false;
  const check = (x) => { if (opts.holidays !== false && !hasHolidayData(x)) outOfRange = true; };
  let x = t;
  check(x);
  if (n === 0) {
    while (!isBusinessDay(x, opts)) { x = addDays(x, 1); check(x); }
    return { date: x, outOfRange };
  }
  const step = n > 0 ? 1 : -1;
  let left = Math.abs(n);
  while (left > 0) {
    x = addDays(x, step);
    check(x);
    if (isBusinessDay(x, opts)) left -= 1;
  }
  return { date: x, outOfRange };
}
