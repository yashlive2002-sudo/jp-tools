// 老齢年金の繰上げ・繰下げ受給。DOM に触らない純粋関数。金額は円、年齢・期間は月数。
//
// 出典（2026年12月に確認）:
// - 日本年金機構「年金の繰上げ受給」（減額率 0.4%/月。昭和37年4月1日以前生まれは 0.5%）
// - 日本年金機構「年金の繰下げ受給」（増額率 0.7%/月、66歳から75歳まで）
// - 日本年金機構「老齢基礎年金の受給要件・支給開始時期・年金額」（令和8年度の満額 847,300円）

/** 令和8年度の老齢基礎年金の満額（昭和31年4月2日以後生まれ）。 */
export const KISO_FULL_R8 = 847300;
const AGE65 = 65 * 12;

/** 受け取り始める年齢（月数）と 65歳との差。繰上げは負、繰下げは正。 */
export function offsetMonths(years, months = 0) {
  if (!Number.isInteger(years) || !Number.isInteger(months) || months < 0 || months > 11) throw new Error('受け取り始める年齢を選んでください');
  const m = years * 12 + months - AGE65;
  if (m < -60 || m > 120) throw new Error('受け取り始められるのは60歳0か月から75歳0か月までです');
  if (m > 0 && m < 12) throw new Error('繰下げは66歳0か月からです。65歳の間は増額されません');
  return m;
}

/** 増減率を0.1%単位の整数で返す（-240 は 24%減、420 は 42%増）。old は昭和37年4月1日以前生まれ。 */
export const adjustPermille = (m, old = false) => (m < 0 ? m * (old ? 5 : 4) : m * 7);

/** 増減後の年額（1円未満は四捨五入）。 */
export const adjusted = (annual, permille) => Math.round((annual * (1000 + permille)) / 1000);

/**
 * 65歳から受け取る場合と受給総額（税引き前）が並ぶ年齢（月数）。繰上げはこの年齢を過ぎると65歳開始の総額が上回り、
 * 繰下げはこの年齢から繰下げの総額が上回る。65歳開始なら null。
 * 式: 繰上げ n か月は 65歳から (1000/率 − n) か月、繰下げ n か月は (n + 1000/7) か月。割り切れないときは切り上げ。
 */
export function breakevenAge(m, old = false) {
  if (m === 0) return null;
  return AGE65 + (m < 0 ? 1000 / (old ? 5 : 4) + m : Math.ceil(m + 1000 / 7));
}

/** age 歳になるまでに受け取る総額（1円未満切り捨て）。 */
export const totalUntil = (annual, m, age) => Math.floor((annual * Math.max(0, age * 12 - AGE65 - m)) / 12);

/**
 * @param {object} p
 * @param {number} p.kiso 65歳から受け取る場合の老齢基礎年金の年額
 * @param {number} [p.kosei] 同じく老齢厚生年金の年額（加給年金を除く）
 * @param {number} p.years 受け取り始める年齢
 * @param {number} [p.months]
 * @param {boolean} [p.old] 昭和37年4月1日以前生まれ
 */
export function nenkinPlan({ kiso, kosei = 0, years, months = 0, old = false }) {
  if (![kiso, kosei].every((v) => Number.isFinite(v) && v >= 0 && v <= 1e7)) throw new Error('年金の年額は0円から1,000万円で入れてください');
  if (kiso + kosei <= 0) throw new Error('65歳から受け取る年金の年額を入れてください');
  const m = offsetMonths(years, months);
  const permille = adjustPermille(m, old);
  const k = adjusted(Math.round(kiso), permille), s = adjusted(Math.round(kosei), permille);
  const base = Math.round(kiso) + Math.round(kosei);
  return { offset: m, permille, kiso: k, kosei: s, annual: k + s, monthly: Math.floor((k + s) / 12), base, diff: k + s - base, breakeven: breakevenAge(m, old) };
}

export const ageText = (months) => `${Math.floor(months / 12)}歳${months % 12 ? `${months % 12}か月` : ''}`;
export const rateText = (permille) => (permille === 0 ? '増減なし' : `${(Math.abs(permille) / 10).toFixed(1)}%${permille > 0 ? '増' : '減'}`);
