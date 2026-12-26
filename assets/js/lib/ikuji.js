// 育児休業給付金と出生後休業支援給付金の目安。DOM に触らない純粋関数。日付は UTC のミリ秒。
//
// 出典（2026年12月に確認）:
// - 厚労省「育児休業等給付の内容と支給申請手続」（2026年8月1日改訂版）
//   https://www.mhlw.go.jp/content/11600000/001461102.pdf
// - 厚労省「Q&A～育児休業等給付～」（令和8年8月版）
//   https://www.mhlw.go.jp/content/11600000/001551858.pdf
import { addMonths } from './yukyu.js';

const DAY = 86400000;

/** 休業開始時賃金日額の上限・下限（令和9年7月31日までの額）。 */
export const DAILY_MAX = 16540;
export const DAILY_MIN = 3203;

/** 休む期間の選び方。 */
export const LENGTHS = { w2: '2週間', m1: '1か月', m3: '3か月', m6: '6か月', y1: '子が1歳になる前まで', y15: '延長して1歳6か月になる前まで', y2: '延長して2歳になる前まで', plus: 'パパ・ママ育休プラス（1歳2か月になる前まで）' };
// 誕生日から数えて何か月後の前々日までか（「○歳○か月に達する日の前日」まで。達する日は応当日の前日）
const UNTIL = { y1: 12, y15: 18, y2: 24 };

/** 開始日から n か月後の応当日。応当日がない月は、その月の末日（厚労省の手引きの支給単位期間の数え方）。 */
export function monthlyDay(start, n) {
  const d = new Date(start);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + n;
  return Math.min(Date.UTC(y, m, d.getUTCDate()), Date.UTC(y, m + 1, 0));
}

/** 賃金日額。6か月の賃金（賞与を除く）÷180 を上限・下限の範囲にする。 */
export function wageDaily(monthly) {
  return Math.min(DAILY_MAX, Math.max(DAILY_MIN, Math.floor((monthly * 6) / 180)));
}

/** 賃金日額×日数×率（%）。1円未満は切り捨て。 */
export const amount = (daily, days, rate) => Math.floor((daily * days * rate) / 100);

/** 育休の開始日。母親は産後休業（8週間）の後なので、出生日から起算して58日目。 */
export const startDate = (birth, who) => birth + (who === 'mother' ? 57 * DAY : 0);

/**
 * パパ・ママ育休プラスの期間（厚労省の手引き「パパ・ママ育休プラス制度」）。
 * 最後の日は1歳2か月に達する日の前日まで。ただし1人あたり最大1年
 * （母親は出産日と産後休業の57日を含む。taken はこれより前に取った育休の日数）。
 * 配偶者の条件（配偶者が先に育休を取っている・1歳の誕生日の前日以前に取っている）は入力できないので、満たすものとする。
 */
export function plusPeriod(birth, who, start, taken = 0) {
  if (!Number.isFinite(start)) throw new Error('育休を始める日を入れてください');
  if (!Number.isInteger(taken) || taken < 0 || taken > 366) throw new Error('すでに取った育休の日数は0〜366の整数で入れてください');
  if (start < startDate(birth, who)) throw new Error(who === 'mother' ? '育休を始める日は、産後休業が終わった後（出産日の57日後以降）にしてください' : '育休を始める日は、出産日以降にしてください');
  const birthday = addMonths(birth, 12);
  if (start > birthday) throw new Error('パパ・ママ育休プラスは、子の1歳の誕生日までに育休を始める場合が対象です');
  const rest = Math.round((birthday - birth) / DAY) - (who === 'mother' ? 57 : 0) - taken;
  if (rest <= 0) throw new Error('育休は1人あたり最大1年です。すでに取った日数を確認してください');
  const byAge = addMonths(birth, 14) - 2 * DAY;
  const byYear = start + (rest - 1) * DAY;
  return { end: Math.min(byAge, byYear), limitedByYear: byYear < byAge };
}

/** 育休の最後の日。1歳まで取る場合は1歳の誕生日の前々日。延長（1歳6か月・2歳）も同じ数え方。 */
export function endDate(birth, who, length) {
  const start = startDate(birth, who);
  if (length === 'w2') return start + 13 * DAY;
  if (UNTIL[length]) return addMonths(birth, UNTIL[length]) - 2 * DAY;
  const months = { m1: 1, m3: 3, m6: 6 }[length];
  if (!months) throw new Error('休む期間を選んでください');
  return addMonths(start, months) - DAY;
}

/**
 * @param {object} p
 * @param {number} p.monthly 休業前の月給（総支給・賞与を除く）
 * @param {number} p.birth 出産日
 * @param {'mother'|'father'} p.who
 * @param {keyof LENGTHS} p.length
 * @param {boolean} [p.support] 出生後休業支援給付金の条件を満たすか
 * @param {number} [p.start] パパ・ママ育休プラスのときの育休開始日
 * @param {number} [p.taken] パパ・ママ育休プラスのときの、これより前に取った育休の日数（180日と1年の上限に数える）
 * @param {number} [p.wage] 育休中に会社から出る給料（30日あたり。短い期間は日数で割る）
 */
export function ikujiPlan({ monthly, birth, who, length, support = true, start: from0, taken = 0, wage = 0 }) {
  if (!Number.isFinite(monthly) || monthly <= 0) throw new Error('月給を入れてください');
  if (!Number.isFinite(birth)) throw new Error('出産日（予定日）を入れてください');
  if (birth < Date.UTC(2025, 3, 1) || birth > Date.UTC(2035, 11, 31)) throw new Error('出産日は2025年4月1日から2035年の間で入れてください');
  const daily = wageDaily(monthly);
  if (!Number.isFinite(wage) || wage < 0 || wage > 1e8) throw new Error('育休中の給料は0円以上（1億円まで）で入れてください');
  const plus = length === 'plus' ? plusPeriod(birth, who, from0, taken) : null;
  const start = plus ? from0 : startDate(birth, who);
  const end = plus ? plus.end : endDate(birth, who, length);
  const before = plus ? taken : 0;
  // 支給単位期間（開始日から1か月ごと）。最後だけ実際の日数、ほかは30日。
  const periods = [];
  let used = 0;
  for (let n = 0; ; n += 1) {
    const from = monthlyDay(start, n);
    if (from > end) break;
    const next = monthlyDay(start, n + 1);
    const last = next > end;
    const to = last ? end : next - DAY;
    const days = last ? Math.round((to - from) / DAY) + 1 : 30;
    // 67% は通算180日まで。181日目からは50%。
    const high = Math.max(0, Math.min(days, 180 - before - used));
    used += days;
    const full = amount(daily, high, 67) + amount(daily, days - high, 50);
    // 給料が出る場合：給付金と給料の合計が賃金日額×日数の80%を超える分を減らす（80%以上の給料なら不支給）。
    const paid = Math.floor((wage * Math.min(days, 30)) / 30);
    const pay = Math.max(0, Math.min(full, amount(daily, days, 80) - paid));
    periods.push({ from, to, days, high, full, paid, pay });
  }
  // 出生後休業支援給付金は出生直後の育休が対象（父親は出生後8週、母親は16週の範囲）。減額はないが、育児休業給付金が出ない期間には出ない。
  // 数えるのは対象期間の中の日だけで、通算14日に満たなければ出ない（手引きの12〜14ページ）。
  const windowDays = before === 0 ? Math.round((Math.min(end, birth + (who === 'mother' ? 112 : 56) * DAY) - start) / DAY) + 1 : 0;
  const inWindow = windowDays >= 14;
  let supportLeft = support && inWindow ? Math.min(28, windowDays) : 0;
  let supportDays = 0;
  for (const p of periods) {
    const n = Math.min(supportLeft, p.days);
    supportLeft -= n;
    if (p.pay > 0) supportDays += n;
  }
  const supportPay = amount(daily, supportDays, 13);
  const benefit = periods.reduce((s, p) => s + p.pay, 0);
  return {
    daily,
    start,
    end,
    periods,
    month67: amount(daily, 30, 67),
    month50: amount(daily, 30, 50),
    supportDays,
    supportPay,
    benefit,
    total: benefit + supportPay,
    reduced: periods.reduce((s, p) => s + p.full - p.pay, 0),
    wageTotal: periods.reduce((s, p) => s + p.paid, 0),
    limitedByYear: plus?.limitedByYear ?? false,
    supportOutside: Boolean(support) && !inWindow,
    capped: Math.floor((monthly * 6) / 180) > DAILY_MAX,
  };
}
