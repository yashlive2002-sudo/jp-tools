// 残業代（割増賃金）の計算。DOM に触らない純粋関数。金額は円、時間は時間（分単位に丸めて整数で計算）。
//
// 出典（2026年12月に確認）:
// - 厚生労働省「モデル就業規則」令和8年12月版 第37条と解説（割増率、月給制の計算式、1か月平均所定労働時間）
// - 厚生労働省 確かめよう労働条件Q&A「割増賃金を計算する際の基礎となる賃金は何か」「深夜は割増に…」
// - 端数処理: 昭和63年3月14日 基発第150号（1時間あたりの賃金額・各割増賃金の総額の1円未満は、50銭未満切り捨て・50銭以上切り上げ）

/** 割増率（％。法律の下限）。深夜はほかの割増に上乗せする分。 */
export const RATES = { inLaw: 100, over: 125, over60: 150, holiday: 135, night: 25 };

/** 1か月平均所定労働時間 ＝（365日 − 年間休日）× 1日の所定労働時間 ÷ 12 */
export function monthlyHours(holidays, hoursPerDay) {
  if (!Number.isInteger(holidays) || holidays < 0 || holidays > 364) throw new Error('年間休日は0〜364日の整数で入れてください');
  if (!(hoursPerDay > 0 && hoursPerDay <= 24)) throw new Error('1日の所定労働時間は24時間以内で入れてください');
  const dayMin = Math.round(hoursPerDay * 60);
  if (dayMin < 1) throw new Error('1日の所定労働時間を入れてください');
  return ((365 - holidays) * dayMin) / 720;
}

/** 月給（割増の基礎になる賃金）を1時間あたりにする（1円未満は四捨五入）。 */
export function hourlyFromMonthly(pay, holidays, hoursPerDay) {
  if (!(Number.isFinite(pay) && pay > 0 && pay <= 1e8)) throw new Error('月給を入れてください（1億円まで）');
  return Math.round(pay / monthlyHours(holidays, hoursPerDay));
}

/** 所定労働時間が、法定の週40時間を年平均で超える設定かどうか。 */
export const exceedsLegalHours = (holidays, hoursPerDay) =>
  hoursPerDay > 8 || (365 - holidays) * hoursPerDay * 7 > 40 * 365;

const toMinutes = (h, name) => {
  if (!(Number.isFinite(h) && h >= 0 && h <= 400)) throw new Error(`${name}は0〜400時間で入れてください`);
  return Math.round(h * 60);
};

/**
 * 1か月の残業代。
 * @param {object} p
 * @param {number} p.wage 1時間あたりの賃金（円の整数）
 * @param {number} [p.over] 法定時間外労働（1日8時間・週40時間を超える分。法定休日の労働は含めない）
 * @param {number} [p.holiday] 法定休日の労働
 * @param {number} [p.night] 22時〜5時の労働の合計（ほかの欄と重なる分も含む）
 * @param {number} [p.inLaw] 法定内残業（所定時間は超えるが法定時間内）
 */
export function zangyoPay({ wage, over = 0, holiday = 0, night = 0, inLaw = 0 }) {
  if (!(Number.isInteger(wage) && wage > 0 && wage <= 1e7)) throw new Error('1時間あたりの賃金を1円以上で入れてください');
  const o = toMinutes(over, '時間外労働'), h = toMinutes(holiday, '法定休日の労働');
  const n = toMinutes(night, '深夜労働'), i = toMinutes(inLaw, '法定内残業');
  const rows = [
    ['over', '時間外（月60時間まで）', Math.min(o, 3600)],
    ['over60', '時間外（月60時間超）', Math.max(0, o - 3600)],
    ['holiday', '法定休日', h],
    ['night', '深夜の上乗せ', n],
    ['inLaw', '法定内残業（割増なし）', i],
  ].filter(([, , min]) => min > 0).map(([key, label, min]) => ({
    key, label, hours: min / 60, percent: RATES[key], amount: Math.round((wage * RATES[key] * min) / 6000),
  }));
  const warnings = [];
  if (o + h >= 6000) warnings.push('時間外と法定休日の労働の合計が月100時間以上です。原則として法律の上限を超えています。');
  else if (o > 2700) warnings.push('時間外労働が月45時間を超えています。36協定の原則の上限を超えるため、特別条項が必要です（年6か月まで）。');
  return { wage, rows, total: rows.reduce((s, r) => s + r.amount, 0), warnings };
}
