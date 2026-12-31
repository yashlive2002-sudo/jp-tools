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

const MAX_CLOSED_ITEMS = 200;
const DATE = String.raw`(?:(\d{4})\s*[年/]\s*)?(\d{1,2})\s*[月/]\s*(\d{1,2})\s*日?`;
const WD = String.raw`(?:\s*\([日月火水木金土](?:曜日?)?\))?`;
// 日付に空白なしで続けて書いた名前（「8/13お盆」）。数字を含むものや、期間・別の日を表しそうな書き出しは名前とみなさない
const ATTACHED = String.raw`((?!から|まで|より|以|日|と|の|か|及|前|後)[^\d\s~〜\-–—−・/.,()][^\d]*)`;
const CLOSED = new RegExp(String.raw`^${DATE}${WD}(?:\s*(?:[~〜\-–—−]|から)\s*(?:${DATE}|(\d{1,2})\s*日?)${WD}(?:\s*まで)?)?(?:\s*[:：]?\s+(.*)|\s*\((.*)\)|\s*[:：]?\s*${ATTACHED})?$`);
const validDate = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.getTime() : null; };

/**
 * 会社独自の休みを読む。改行・「、」・カンマで区切り、1つに「8/13」「8/13〜8/16」「2026/12/29〜1/4」「8月13日 夏季休業」の形。
 * 年を書かないものは毎年の休みとする（「12/30〜1/3」のように年をまたいでもよい）。
 * 戻り値: [{ from, to, yearly, name }]。yearly なら from・to は月×100＋日、そうでなければ時刻値。
 */
export function parseClosedDays(text) {
  const items = String(text).normalize('NFKC').split(/[\n、,;]+/).map((x) => x.trim()).filter(Boolean);
  if (items.length > MAX_CLOSED_ITEMS) throw new Error(`会社の休みは${MAX_CLOSED_ITEMS}件までです`);
  return items.map((item) => {
    const bad = () => new Error(`会社の休み「${item.slice(0, 30)}」が読み取れません。1行に「8/13」や「8/13〜8/16」のように入れてください`);
    // 「2027-06-01」「2027.6.1」は、先に「2027/6/1」にそろえる（範囲の「-」と区別するため）
    const m = CLOSED.exec(item.replace(/(\d{4})[-.](\d{1,2})[-.](\d{1,2})/g, '$1/$2/$3').replace(/([~〜\-–—−]|から)\s*翌年?\s*(?=\d)/, '$1'));
    if (!m) throw bad();
    const name = (m[8] ?? m[9] ?? m[10] ?? '').trim();
    // 名前の部分に日付が残っていたら、2つの日を続けて書いたものとみなして止める（黙って無視しない）
    if (/\d\s*[/月]\s*\d/.test(name) || /^\d+日?(?:\s|$)/.test(name)) throw bad();
    // 「8/13(木)・14(金)」「8/13 と14日」は、2つめの日を名前として読み捨てないように止める
    if (/^[日月火水木金土](?:曜日?)?\)/.test(name) || /^(?:・|と|&|及び|および)\s*\d/.test(name)) throw bad();
    const y1 = m[1] ? Number(m[1]) : null, m1 = Number(m[2]), d1 = Number(m[3]);
    const hasEnd = m[5] !== undefined || m[7] !== undefined;
    let y2 = m[4] ? Number(m[4]) : null;
    const m2 = m[5] !== undefined ? Number(m[5]) : m1, d2 = m[7] !== undefined ? Number(m[7]) : hasEnd ? Number(m[6]) : d1;
    if (y1 === null) {
      // 2000年はうるう年なので、2/29 も毎年の休みとして受け付ける
      if (y2 !== null || validDate(2000, m1, d1) === null || validDate(2000, m2, d2) === null) throw bad();
      const from = m1 * 100 + d1, to = m2 * 100 + d2;
      if (m[7] !== undefined && to < from) throw bad();
      return { from, to, yearly: true, name };
    }
    y2 ??= m2 * 100 + d2 < m1 * 100 + d1 && m[7] === undefined ? y1 + 1 : y1;
    const from = validDate(y1, m1, d1), to = validDate(y2, m2, d2);
    if (from === null || to === null || to < from || to - from > 366 * 86400000) throw bad();
    return { from, to, yearly: false, name };
  });
}

/** 会社の休みに当たれば、その名前（なければ「会社の休み」）。 */
function customName(t, list) {
  const d = new Date(t), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  const hit = list.find((c) => (!c.yearly ? t >= c.from && t <= c.to : c.from <= c.to ? md >= c.from && md <= c.to : md >= c.from || md <= c.to));
  return hit ? hit.name || '会社の休み' : null;
}

/**
 * 休みの日かどうか。理由（'土曜' '日曜' 祝日名 '定休日（水曜）' '年末年始' 会社の休みの名前）を返し、営業日なら null。
 * opts: { saturday: 土曜を休みにする(既定 true), sunday: 日曜を休みにする(既定 true), weekly: ほかに毎週休む曜日（0=日〜6=土）の配列,
 *   holidays: 祝日を休みにする(既定 true), nenmatsu: 年末年始を休みにする(既定 false), custom: parseClosedDays の結果 }
 */
export function closedReason(t, opts = {}) {
  const { saturday = true, sunday = true, weekly = [], holidays = true, nenmatsu = false, custom = [] } = opts;
  const w = dow(t);
  if (holidays) { const h = holidayName(t); if (h) return h; }
  if (sunday && w === 0) return '日曜';
  if (saturday && w === 6) return '土曜';
  if (weekly.includes(w)) return `定休日（${'日月火水木金土'[w]}曜）`;
  if (nenmatsu && isNenmatsuNenshi(t)) return '年末年始';
  return customName(t, custom);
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
  let x = t, walked = 0;
  check(x);
  // 会社の休みに1年分まるごと入れると営業日がなくなるので、進みすぎたら止める
  const guard = () => { if (++walked > 40000) throw new Error('営業日がほとんどありません。休みの指定を確認してください'); };
  if (n === 0) {
    while (!isBusinessDay(x, opts)) { x = addDays(x, 1); check(x); guard(); }
    return { date: x, outOfRange };
  }
  const step = n > 0 ? 1 : -1;
  let left = Math.abs(n);
  while (left > 0) {
    x = addDays(x, step);
    check(x);
    guard();
    if (isBusinessDay(x, opts)) left -= 1;
  }
  return { date: x, outOfRange };
}
