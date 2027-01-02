// 雇用保険の基本手当（失業給付）の日額・給付日数の目安。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）:
// - 厚労省「雇用保険の基本手当日額の変更」（令和8年7月31日発表、令和8年8月1日から）の計算式と上限・下限
//   https://www.mhlw.go.jp/content/11607000/001729233.pdf
// - 厚労省・ハローワーク「離職されたみなさまへ」（受給資格・給付日数・給付制限・高年齢求職者給付金）
//   https://www.mhlw.go.jp/content/11600000/000951119.pdf
// - 雇用保険に関する業務取扱要領（令和8年4月版）50301（雇止めの特定理由離職者の暫定措置は令和9年3月31日まで）
//   https://www.mhlw.go.jp/content/001689748.pdf
// 毎年8月1日に金額が変わる。2027年8月に LIMITS を更新する。

import { addDays, shiftMonths } from './dates.js';

export const WAGE_MIN = 3203;
export const BENEFIT_MIN = 2562;
const LOW = 5480;

/** 年齢区分ごとの賃金日額の上限と、50%（45%）になる境目。 */
export const AGE_BANDS = {
  u30: { label: '29歳以下', wageMax: 14900, benefitMax: 7450, high: 13490 },
  u45: { label: '30〜44歳', wageMax: 16540, benefitMax: 8270, high: 13490 },
  u60: { label: '45〜59歳', wageMax: 18220, benefitMax: 9110, high: 13490 },
  u65: { label: '60〜64歳', wageMax: 17400, benefitMax: 7830, high: 12120 },
  o65: { label: '65歳以上', wageMax: 14900, benefitMax: 7450, high: 13490 },
};

export function ageBand(age) {
  if (!Number.isInteger(age) || age < 15 || age > 100) throw new Error('離職したときの年齢は15〜100歳の整数で入れてください');
  return age < 30 ? 'u30' : age < 45 ? 'u45' : age < 60 ? 'u60' : age < 65 ? 'u65' : 'o65';
}

/** 賃金日額（直近6か月の賃金合計÷180）。monthly は6か月の平均月給。 */
export const wageDaily = (monthly) => Math.floor((monthly * 6) / 180);

/** 基本手当日額。1円未満切り捨て。整数で計算して誤差を出さない。 */
export function benefitDaily(wage, band) {
  const b = AGE_BANDS[band];
  const w = Math.min(Math.max(wage, WAGE_MIN), b.wageMax);
  if (w < LOW) return Math.floor((w * 8) / 10);
  if (band === 'u65') {
    if (w > b.high) return Math.floor((w * 45) / 100);
    const span = b.high - LOW; // 6640
    const a = Math.floor((w * (80 * span - 35 * (w - LOW))) / (100 * span));
    const c = Math.floor((5 * w + 40 * b.high) / 100); // 0.05w + 12120×0.4
    return Math.min(a, c);
  }
  if (w > b.high) return Math.floor(w / 2);
  const span = b.high - LOW; // 8010
  return Math.floor((w * (8 * span - 3 * (w - LOW))) / (10 * span));
}

/** 被保険者だった期間の区分。 */
export const PERIODS = ['1年未満', '1年以上5年未満', '5年以上10年未満', '10年以上20年未満', '20年以上'];

/** 離職理由。days: どの給付日数の表か。short: 離職前1年間に6か月で受給資格がとれるか。wait: 給付制限（月）。 */
export const REASONS = {
  self: { label: '自己都合（正当な理由なし）', days: 'general', short: false, wait: 1 },
  teinen: { label: '定年・契約期間の満了（更新を希望しなかった場合など）', days: 'general', short: false, wait: 0 },
  just: { label: 'やむを得ない理由の自己都合（病気・介護・通勤が困難になった など）', days: 'general', short: true, wait: 0 },
  yatoi: { label: '雇止め（更新を希望したのに、契約が更新されなかった）', days: 'tokutei', short: true, wait: 0 },
  kaiko: { label: '倒産・解雇など会社の都合', days: 'tokutei', short: true, wait: 0 },
  juseki: { label: '懲戒解雇（自分の重大な責任による解雇）', days: 'general', short: false, wait: 3 },
};

/** 特定受給資格者・雇止めの給付日数。行は年齢、列は PERIODS の順。 */
export const TOKUTEI_DAYS = [
  { label: '30歳未満', max: 29, days: [90, 90, 120, 180, null] },
  { label: '30〜34歳', max: 34, days: [90, 120, 180, 210, 240] },
  { label: '35〜44歳', max: 44, days: [90, 150, 180, 240, 270] },
  { label: '45〜59歳', max: 59, days: [90, 180, 240, 270, 330] },
  { label: '60〜64歳', max: 64, days: [90, 150, 180, 210, 240] },
];
export const GENERAL_DAYS = [90, 90, 90, 120, 150];

/** 所定給付日数。65歳以上は高年齢求職者給付金の日数。受給資格がなければ 0。 */
export function benefitDays({ age, period, reason, difficult = false }) {
  ageBand(age);
  const r = REASONS[reason];
  if (!r) throw new Error('離職の理由を選んでください');
  if (!(Number.isInteger(period) && period >= 0 && period < PERIODS.length)) throw new Error('雇用保険に入っていた期間を選んでください');
  // 中学卒業（15歳）より前から働いた期間にはならない。
  if (age - 15 < [0, 1, 5, 10, 20][period]) throw new Error('年齢と雇用保険に入っていた期間の組み合わせを確認してください');
  if (age >= 65) return period === 0 ? 30 : 50;
  // 自己都合・定年などは離職前2年間に12か月以上が必要。
  if (period === 0 && !r.short) return 0;
  if (difficult) return period === 0 ? 150 : age < 45 ? 300 : 360;
  if (r.days === 'general') return GENERAL_DAYS[period];
  return TOKUTEI_DAYS.find((row) => age <= row.max).days[period];
}

export const MAX_MONTHLY = 10000000;

/**
 * @param {object} p
 * @param {number} p.monthly 離職前6か月の賃金（賞与を除く総支給）の月平均、円
 * @param {number} p.age 離職したときの満年齢
 * @param {number} p.period PERIODS の番号
 * @param {string} p.reason REASONS のキー
 * @param {boolean} [p.difficult] 障害者などの就職困難者
 * @param {boolean} [p.repeat] 過去5年間に2回以上、自己都合で離職して受給資格の決定を受けた
 */
export function shitsugyoPlan({ monthly, age, period, reason, difficult = false, repeat = false }) {
  if (!(Number.isInteger(monthly) && monthly > 0 && monthly <= MAX_MONTHLY)) throw new Error('月給を入れてください（1,000万円まで）');
  const band = ageBand(age);
  const days = benefitDays({ age, period, reason, difficult });
  const wage = wageDaily(monthly);
  const daily = benefitDaily(wage, band);
  const wait = reason === 'self' && repeat ? 3 : REASONS[reason].wait;
  return { band, wage, daily, days, total: daily * days, wait, lumpSum: age >= 65, monthly28: daily * 28 };
}

/**
 * 求職の申し込みをした日から、待期・給付制限が終わる日と、支給の対象になる最初の日。日付は UTC の時刻値。
 * 待期は、申し込みの日から失業している日が通算7日（途中で働いた日があると、その分だけ後ろにずれる）。
 * 給付制限は待期が終わった翌日から wait か月。応当日がない月は月末で終わる（民法143条の数え方）。
 * 出典: 厚労省・ハローワーク「離職されたみなさまへ」 https://www.mhlw.go.jp/content/11600000/000951119.pdf
 */
export function benefitStart(applied, wait) {
  if (!Number.isFinite(applied)) throw new Error('申し込む日を正しく入れてください');
  const taikiEnd = addDays(applied, 6);
  if (!wait) return { taikiEnd, limitEnd: null, start: addDays(taikiEnd, 1) };
  const from = addDays(taikiEnd, 1);
  const same = shiftMonths(from, wait);
  // 応当日があればその前日、なければ（月末に丸められたら）その月の末日で終わる。
  const limitEnd = new Date(same).getUTCDate() === new Date(from).getUTCDate() ? addDays(same, -1) : same;
  return { taikiEnd, limitEnd, start: addDays(limitEnd, 1) };
}
