// 日付まわりの計算。タイムゾーンの影響を受けないよう、すべてUTCの日付として扱う。
const DAY = 86400000;
export const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export function parseISODate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s).trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const dt = new Date(t);
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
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
