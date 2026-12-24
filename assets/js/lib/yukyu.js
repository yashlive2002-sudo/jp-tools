// 年次有給休暇の付与日と付与日数（労働基準法39条の法定の最低基準）。DOM に触らない純粋関数。日付は UTC のミリ秒。
//
// 出典（2026年12月に確認）:
// - 厚労省リーフレット「年次有給休暇の付与日数は法律で決まっています」（付与日数の表、時効2年、継続勤務）
//   https://www.mhlw.go.jp/new-info/kobetu/roudou/gyousei/dl/140811-3.pdf
// - 厚労省「年5日の年次有給休暇の確実な取得 わかりやすい解説」（比例付与の条件、年5日、前倒し付与）
//   https://www.mhlw.go.jp/content/001140963.pdf

/** 継続勤務年数の列。7回目（6年6か月）以降は同じ日数。 */
export const SERVICE = ['6か月', '1年6か月', '2年6か月', '3年6か月', '4年6か月', '5年6か月', '6年6か月以上'];

/** 働き方ごとの付与日数。 */
export const TYPES = {
  full: { label: '週5日以上、または週30時間以上', week: null, year: '217日以上', days: [10, 11, 12, 14, 16, 18, 20] },
  d4: { label: '週4日で30時間未満', week: '4日', year: '169〜216日', days: [7, 8, 9, 10, 12, 13, 15] },
  d3: { label: '週3日で30時間未満', week: '3日', year: '121〜168日', days: [5, 6, 6, 8, 9, 10, 11] },
  d2: { label: '週2日で30時間未満', week: '2日', year: '73〜120日', days: [3, 4, 4, 5, 6, 6, 7] },
  d1: { label: '週1日で30時間未満', week: '1日', year: '48〜72日', days: [1, 2, 2, 2, 3, 3, 3] },
};

const DAY = 86400000;

/** 月を足す。応当日がない月は翌月1日（民法143条の数え方で、その月の末日に期間が満了するため）。 */
export function addMonths(t, months) {
  const d = new Date(t);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + months, day = d.getUTCDate();
  const r = Date.UTC(y, m, day);
  return new Date(r).getUTCDate() === day ? r : Date.UTC(y, m + 1, 1);
}

/** n回目（1から）の付与。初回は入社から6か月、以後は初回の付与日から1年ごと。 */
export function grant(hire, type, n) {
  const t = TYPES[type];
  if (!t) throw new Error('働き方を選んでください');
  const date = addMonths(addMonths(hire, 6), 12 * (n - 1));
  const days = t.days[Math.min(n, t.days.length) - 1];
  return {
    n,
    date,
    service: n <= 6 ? SERVICE[n - 1] : `${n - 1}年6か月`,
    days,
    // 時効は2年。
    until: addMonths(date, 24) - DAY,
    // 年10日以上付与される人は、付与日から1年以内に5日取る（2019年4月から）。
    fiveBy: days >= 10 && date >= Date.UTC(2019, 3, 1) ? addMonths(date, 12) - DAY : null,
  };
}

export const MIN_HIRE = Date.UTC(1970, 0, 1);

/**
 * 毎回8割以上出勤し、働き方が変わらないとした場合の付与の予定。
 * @param {object} p
 * @param {number} p.hire 入社日
 * @param {keyof TYPES} p.type
 * @param {number} p.on 確認する日
 */
export function yukyuPlan({ hire, type, on }) {
  if (!Number.isFinite(hire)) throw new Error('入社日を入れてください');
  if (!Number.isFinite(on)) throw new Error('確認する日を入れてください');
  if (hire < MIN_HIRE || on < MIN_HIRE || hire > Date.UTC(2100, 11, 31) || on > Date.UTC(2100, 11, 31)) {
    throw new Error('日付は1970年から2100年の間で入れてください');
  }
  // これまでに付与された回数。
  let count = 0;
  while (grant(hire, type, count + 1).date <= on) count += 1;
  const latest = count ? grant(hire, type, count) : null;
  const next = grant(hire, type, count + 1);
  // まだ時効になっていない付与（多くても直近の2回）。
  const active = [];
  for (let n = Math.max(1, count - 1); n <= count; n += 1) {
    const g = grant(hire, type, n);
    if (g.until >= on) active.push(g);
  }
  const from = Math.max(1, count - 2);
  const to = Math.max(count + 3, 7);
  const schedule = [];
  for (let n = from; n <= to; n += 1) schedule.push(grant(hire, type, n));
  return {
    count,
    latest,
    next,
    daysToNext: Math.round((next.date - on) / DAY),
    active,
    maxDays: active.reduce((s, g) => s + g.days, 0),
    schedule,
  };
}
