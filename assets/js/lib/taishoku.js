// 退職金（退職手当）にかかる所得税・住民税と手取り。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）:
// - 国税庁 No.1420「退職金を受け取ったとき」、No.2732「退職手当等に対する源泉徴収」（令和8年4月1日現在法令等）
// - 国税庁 No.2737（特定役員退職手当等）、No.2740（短期退職手当等）、No.2260（所得税の税率）
// - 住民税: 市町村民税6%・道府県民税4%、それぞれ100円未満切り捨て（総務省・自治体の案内を検索で確認）
// 対象は、その年に受ける退職金が1つで、前に退職金を受けたことがない（控除の調整がない）場合。

export const MAX_AMOUNT = 300000000;

/** 勤続年数。1年に満たない端数は1年に切り上げる。 */
export function serviceYears(years, months = 0) {
  if (!Number.isInteger(years) || years < 0 || years > 60) throw new Error('勤続年数は0〜60年の整数で入れてください');
  if (!Number.isInteger(months) || months < 0 || months > 11) throw new Error('勤続の月数は0〜11か月で入れてください');
  if (years === 0 && months === 0) throw new Error('勤続期間を入れてください');
  return years + (months > 0 ? 1 : 0);
}

/** 退職所得控除額。n は切り上げ後の勤続年数。disability は障害者になったことが直接の原因の退職。 */
export function taishokuKojo(n, disability = false) {
  const base = n <= 20 ? Math.max(400000 * n, 800000) : 8000000 + 700000 * (n - 20);
  return base + (disability ? 1000000 : 0);
}

const floor1000 = (x) => Math.floor(x / 1000) * 1000;

/** 課税退職所得金額（1,000円未満切り捨て）と区分。 */
export function kazeiTaishoku(amount, n, kojo, officer = false) {
  const rest = Math.max(0, amount - kojo);
  if (n <= 5 && officer) return { type: 'officer', kazei: floor1000(rest) };
  if (n <= 5 && rest > 3000000) return { type: 'short', kazei: floor1000(1500000 + (rest - 3000000)) };
  return { type: n <= 5 ? 'short' : 'general', kazei: floor1000(rest / 2) };
}

/** 所得税と復興特別所得税（令和9年分からは防衛特別所得税を含む。合計の率は同じ102.1%）。1円未満切り捨て。 */
export function shotokuzeiTaishoku(kazei) {
  const [rate, sub] = kazei < 1950000 ? [5, 0] : kazei < 3300000 ? [10, 97500] : kazei < 6950000 ? [20, 427500]
    : kazei < 9000000 ? [23, 636000] : kazei < 18000000 ? [33, 1536000] : kazei < 40000000 ? [40, 2796000] : [45, 4796000];
  return Math.floor((((kazei * rate) / 100 - sub) * 1021) / 1000);
}

/** 住民税。市町村民税6%と道府県民税4%を、それぞれ100円未満切り捨て。 */
export function juminzeiTaishoku(kazei) {
  const part = (rate) => Math.floor((kazei * rate) / 10000) * 100;
  const shi = part(6), ken = part(4);
  return { shi, ken, total: shi + ken };
}

/**
 * @param {object} p
 * @param {number} p.amount 退職金（税引き前、円）
 * @param {number} p.years 勤続の年
 * @param {number} [p.months] 勤続の端数の月
 * @param {boolean} [p.officer] 役員等としての退職金（役員等勤続年数5年以下なら2分の1がない）
 * @param {boolean} [p.disability] 障害による退職
 */
export function taishokuPlan({ amount, years, months = 0, officer = false, disability = false }) {
  if (!(Number.isInteger(amount) && amount > 0 && amount <= MAX_AMOUNT)) throw new Error('退職金の額を入れてください（3億円まで）');
  const n = serviceYears(years, months);
  const kojo = taishokuKojo(n, disability);
  const { type, kazei } = kazeiTaishoku(amount, n, kojo, officer);
  const shotokuzei = shotokuzeiTaishoku(kazei);
  const jumin = juminzeiTaishoku(kazei);
  const tax = shotokuzei + jumin.total;
  // 「退職所得の受給に関する申告書」を出さない場合の所得税の源泉徴収（20.42%）。確定申告で精算できる。
  const noForm = Math.floor((amount * 2042) / 10000);
  return { amount, n, kojo, type, kazei, shotokuzei, jumin, tax, tedori: amount - tax, noForm };
}
