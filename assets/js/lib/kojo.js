// 所得金額調整控除・配偶者特別控除・生命保険料控除。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）:
// - 所得金額調整控除: 国税庁 No.1411
// - 配偶者特別控除（所得税・令和8年分）: 国税庁 No.1195
// - 生命保険料控除（所得税）: 国税庁 No.1140（23歳未満の扶養親族がいる場合の拡充は令和8年分・令和9年分）。
//   1円未満の端数は、年末調整の扱いに合わせて切り上げ
// - iDeCoの掛金: 国税庁 No.1135（払った全額）、上限は厚生労働省「2025年の制度改正」（2026年12月1日施行）
// - 住民税の配偶者特別控除・生命保険料控除の額: 西宮市「所得控除」（令和9年度）の原文で確認。
//   配偶者特別控除の人的控除差は令和8年度の住民税からない（西宮市「住民税と所得税の人的控除額の差」の原文で確認）

/** iDeCoの掛金の年額の上限（会社員など第2号の加入者）。月6万2,000円（2026年12月分から。会社の企業年金などの掛金との合計）× 12。 */
export const IDECO_MAX = 744000;
/** iDeCoの掛金（年額）の控除。小規模企業共済等掛金控除で、払った全額が所得税・住民税とも引かれる。 */
export function idecoKojo(paid) {
  if (!Number.isFinite(paid) || paid < 0) throw new Error('iDeCoの掛金は0円以上で入れてください');
  if (paid > IDECO_MAX) throw new Error('会社員のiDeCoの掛金は、年74万4,000円（月6万2,000円）までです');
  return Math.floor(paid);
}

/** 所得金額調整控除（子ども・特別障害者等）。給与が850万円を超え、条件に当てはまる人。 */
export const choseiKojo = (income, applies) => (applies && income > 8500000 ? Math.ceil((Math.min(income, 10000000) - 8500000) / 10) : 0);

// 配偶者の合計所得金額の上限と、[本人900万円以下, 950万円以下, 1,000万円以下] の控除額（万円）
const TOKUBETSU = [
  [950000, [38, 26, 13], [33, 22, 11]],
  [1000000, [36, 24, 12], [33, 22, 11]],
  [1050000, [31, 21, 11], [31, 21, 11]],
  [1100000, [26, 18, 9], [26, 18, 9]],
  [1150000, [21, 14, 7], [21, 14, 7]],
  [1200000, [16, 11, 6], [16, 11, 6]],
  [1250000, [11, 8, 4], [11, 8, 4]],
  [1300000, [6, 4, 2], [6, 4, 2]],
  [1330000, [3, 2, 1], [3, 2, 1]],
];
/** 配偶者の合計所得が62万円を超え133万円以下の場合の配偶者特別控除。[所得税, 住民税] */
export function haigushaTokubetsu(shotoku, spouseShotoku) {
  const row = TOKUBETSU.find(([top]) => spouseShotoku <= top);
  if (!row || spouseShotoku <= 620000 || shotoku > 10000000) return [0, 0];
  const i = shotoku <= 9000000 ? 0 : shotoku <= 9500000 ? 1 : 2;
  return [row[1][i] * 10000, row[2][i] * 10000];
}

// 支払った保険料 x に対する控除額。[全額の上限, 半額+a の上限, a, 4分の1+b の上限, b, 限度額]
const step = ([t1, t2, a, t3, b, max]) => (x) => Math.ceil(x <= t1 ? x : x <= t2 ? x / 2 + a : x <= t3 ? x / 4 + b : max);
const INCOME = {
  new: step([20000, 40000, 10000, 80000, 20000, 40000]),
  child: step([30000, 60000, 15000, 120000, 30000, 60000]),
  old: step([25000, 50000, 12500, 100000, 25000, 50000]),
};
const RESIDENT = {
  new: step([12000, 32000, 6000, 56000, 14000, 28000]),
  old: step([15000, 40000, 7500, 70000, 17500, 35000]),
};

/**
 * 生命保険料控除の区分ごとの額（全体の限度をかける前）。引数は seimeiKojo と同じ。
 * @returns {{general:[number,number], care:[number,number], pension:[number,number]}} 各 [所得税, 住民税]
 */
export function seimeiKubun({ general = 0, oldGeneral = 0, care = 0, pension = 0, oldPension = 0 } = {}, under23 = false) {
  for (const v of [general, oldGeneral, care, pension, oldPension]) {
    if (!Number.isFinite(v) || v < 0) throw new Error('生命保険料は0円以上で入れてください');
  }
  // 新旧の両方があるときは、新だけ・旧だけ・合計（新の限度まで）のうち、いちばん大きい額
  const both = (n, o, nf, of, cap) => Math.max(nf(n), of(o), Math.min(nf(n) + of(o), cap));
  return {
    general: [
      both(general, oldGeneral, under23 ? INCOME.child : INCOME.new, INCOME.old, under23 ? 60000 : 40000),
      both(general, oldGeneral, RESIDENT.new, RESIDENT.old, 28000),
    ],
    care: [INCOME.new(care), RESIDENT.new(care)],
    pension: [both(pension, oldPension, INCOME.new, INCOME.old, 40000), both(pension, oldPension, RESIDENT.new, RESIDENT.old, 28000)],
  };
}

/**
 * 生命保険料控除。支払った保険料の年額（剰余金などを引いた額）から求める。
 * general・care・pension は新契約（2012年以後）、oldGeneral・oldPension は旧契約。
 * under23 は23歳未満の扶養親族がいるか（所得税の一般の生命保険料だけ限度が上がる）。[所得税, 住民税]
 */
export function seimeiKojo(paid = {}, under23 = false) {
  const k = seimeiKubun(paid, under23), sum = (i) => k.general[i] + k.care[i] + k.pension[i];
  return [Math.min(sum(0), 120000), Math.min(sum(1), 70000)];
}
