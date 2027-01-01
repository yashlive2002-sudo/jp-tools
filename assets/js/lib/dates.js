// 日付まわりの計算。タイムゾーンの影響を受けないよう、すべてUTCの日付として扱う。
const DAY = 86400000;
export const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export function parseISODate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s).trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const dt = new Date(t);
  // 年が0〜99だと Date.UTC は1900年代にしてしまう（日付の欄に年を打っている途中の「0026」など）。
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return t;
}

export function formatISO(t) {
  return new Date(t).toISOString().slice(0, 10);
}

export function weekday(t) {
  return WEEKDAYS[new Date(t).getUTCDay()];
}

/** a から b までの日数（b - a）。inclusive なら両端を含める。 */
export function daysBetween(a, b, inclusive = false) {
  const diff = Math.round((b - a) / DAY);
  if (!inclusive) return diff;
  return diff >= 0 ? diff + 1 : diff - 1;
}

export function addDays(t, n) {
  return t + n * DAY;
}

/** t がその年の何日目か（1月1日が1日目）と、大みそかまでの残り日数（その日は含めない）。 */
export function yearDay(t) {
  const y = new Date(t).getUTCFullYear(), start = Date.UTC(y, 0, 1), end = Date.UTC(y, 11, 31);
  return { year: y, n: daysBetween(start, t, true), left: daysBetween(t, end), total: daysBetween(start, end, true) };
}

/** 誕生日 birth 時点から on の日の満年齢。 */
export function age(birth, on) {
  const b = new Date(birth), o = new Date(on);
  let a = o.getUTCFullYear() - b.getUTCFullYear();
  const bm = b.getUTCMonth(), bd = b.getUTCDate();
  const om = o.getUTCMonth(), od = o.getUTCDate();
  if (om < bm || (om === bm && od < bd)) a -= 1;
  return a;
}

/** 数え年（生まれた年を1歳、元日ごとに1つ加える）。 */
export function kazoeAge(birth, on) {
  return new Date(on).getUTCFullYear() - new Date(birth).getUTCFullYear() + 1;
}

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ANIMALS = ['ねずみ', 'うし', 'とら', 'うさぎ', 'たつ', 'へび', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'いのしし'];

const STEM_YOMI = ['きのえ', 'きのと', 'ひのえ', 'ひのと', 'つちのえ', 'つちのと', 'かのえ', 'かのと', 'みずのえ', 'みずのと'];
const BRANCH_YOMI = ['ね', 'うし', 'とら', 'う', 'たつ', 'み', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'い'];
/** 干支の読み（例：2027年は「ひのとひつじ」）。 */
export const etoYomi = (year) => STEM_YOMI[((year - 4) % 10 + 10) % 10] + BRANCH_YOMI[((year - 4) % 12 + 12) % 12];

/** 年の干支（十干十二支と動物）。 */
export function eto(year) {
  const s = ((year - 4) % 10 + 10) % 10;
  const b = ((year - 4) % 12 + 12) % 12;
  return { kanshi: STEMS[s] + BRANCHES[b], branch: BRANCHES[b], animal: ANIMALS[b] };
}

/**
 * 4月1日始まりの学年。日本の学校では4月1日生まれは前の学年（早生まれ扱い）。
 * 返すのは、その人が小学校に入学する西暦年。
 */
export function elementaryEntryYear(birth) {
  const b = new Date(birth);
  const y = b.getUTCFullYear(), m = b.getUTCMonth() + 1, d = b.getUTCDate();
  const early = m < 4 || (m === 4 && d === 1);
  return early ? y + 6 : y + 7;
}

/** t から n か月後（前は負の数）。同じ日がない月は、その月の末日（1月31日の1か月後は2月28日か29日）。 */
export function shiftMonths(t, n) {
  const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth() + n;
  return Math.min(Date.UTC(y, m, d.getUTCDate()), Date.UTC(y, m + 1, 0));
}

/** 生まれてからの年・月・日と、次の誕生日。同じ日がない月は翌月1日に1か月進むとして、age() とそろえる。 */
export function ageDetail(birth, on) {
  const d = new Date(birth), day = d.getUTCDate();
  const at = (n) => { const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, t = Date.UTC(y, m, day); return new Date(t).getUTCDate() === day ? t : Date.UTC(y, m + 1, 1); };
  const o = new Date(on);
  let months = (o.getUTCFullYear() - d.getUTCFullYear()) * 12 + o.getUTCMonth() - d.getUTCMonth();
  if (at(months) > on) months -= 1;
  const years = Math.floor(months / 12), next = at((years + 1) * 12);
  return { years, months: months % 12, days: Math.round((on - at(months)) / DAY), totalMonths: months, next, left: Math.round((next - on) / DAY), birthday: at(years * 12) === on };
}

/** 早見表に出す「○日後・○か月後」の区切り。unit は d（日）か m（か月）。 */
export const RELATIVE_STEPS = [
  ...[7, 10, 14, 30, 60, 90, 100, 180, 200, 365, 1000].map((n) => ({ n, unit: 'd', label: `${n.toLocaleString('ja-JP')}日` })),
  ...[[1, '1か月'], [3, '3か月'], [6, '6か月'], [12, '1年']].map(([n, label]) => ({ n, unit: 'm', label })),
];

/** today（その日を0日目とする）から見た、区切りごとの後と前の日付。 */
export function relativeDates(today) {
  return RELATIVE_STEPS.map((s) => {
    const at = (k) => (s.unit === 'd' ? addDays(today, s.n * k) : shiftMonths(today, s.n * k));
    return { ...s, after: at(1), before: at(-1) };
  });
}
