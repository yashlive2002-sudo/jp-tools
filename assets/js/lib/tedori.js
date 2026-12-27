// 会社員（月給）の手取り計算。社会保険料と源泉所得税（月額表甲欄・電算機計算の特例）を求める。
// 数値の出典（すべて2026年12月に原文を確認）:
// - 協会けんぽ「令和8年度保険料率」「令和8年度保険料額表」（令和8年3月分〜。子ども・子育て支援金は令和8年4月分〜）
// - 日本年金機構「厚生年金保険料額表（令和8年度版）」
// - 厚生労働省「令和8年度 雇用保険料率のご案内」（令和8年4月1日〜令和9年3月31日）
// - 国税庁「月額表の甲欄を適用する給与等に対する税額の電算機計算の特例について」（令和8年分・令和9年分）
// - 健康保険法（厚生労働省 法令等データベース）第160条（料率の範囲）・第161条（折半）・第162条（組合は規約で会社の負担を増やせる）

/** 協会けんぽの都道府県別 健康保険料率（令和8年度、単位: 0.01%）。介護保険料・子ども・子育て支援金は含まない。 */
export const KENPO_RATES_R8 = {
  北海道: 1028, 青森県: 985, 岩手県: 951, 宮城県: 1010, 秋田県: 1001, 山形県: 975, 福島県: 950,
  茨城県: 952, 栃木県: 982, 群馬県: 968, 埼玉県: 967, 千葉県: 973, 東京都: 985, 神奈川県: 992,
  新潟県: 921, 富山県: 959, 石川県: 970, 福井県: 971, 山梨県: 955, 長野県: 963, 岐阜県: 980,
  静岡県: 961, 愛知県: 993, 三重県: 977, 滋賀県: 988, 京都府: 989, 大阪府: 1013, 兵庫県: 1012,
  奈良県: 991, 和歌山県: 1006, 鳥取県: 986, 島根県: 994, 岡山県: 1005, 広島県: 978, 山口県: 1015,
  徳島県: 1024, 香川県: 1002, 愛媛県: 998, 高知県: 1005, 福岡県: 1011, 佐賀県: 1055, 長崎県: 1006,
  熊本県: 1008, 大分県: 1008, 宮崎県: 977, 鹿児島県: 1013, 沖縄県: 944,
};
/** 介護保険料率（40〜64歳、全国一律）・子ども・子育て支援金率・厚生年金保険料率（単位: 0.01%）。 */
export const KAIGO_RATE = 162;
export const SHIENKIN_RATE = 23;
export const KOSEI_NENKIN_RATE = 1830;
/** 雇用保険の労働者負担（令和8年度、単位: 1/1000）。 */
export const KOYO_RATES_R8 = { general: 5, agri: 6, construction: 6 };

// 健康保険の標準報酬月額（50等級）。[報酬月額の下限, 標準報酬月額]
export const STEPS = [
  [0, 58000], [63000, 68000], [73000, 78000], [83000, 88000], [93000, 98000], [101000, 104000],
  [107000, 110000], [114000, 118000], [122000, 126000], [130000, 134000], [138000, 142000],
  [146000, 150000], [155000, 160000], [165000, 170000], [175000, 180000], [185000, 190000],
  [195000, 200000], [210000, 220000], [230000, 240000], [250000, 260000], [270000, 280000],
  [290000, 300000], [310000, 320000], [330000, 340000], [350000, 360000], [370000, 380000],
  [395000, 410000], [425000, 440000], [455000, 470000], [485000, 500000], [515000, 530000],
  [545000, 560000], [575000, 590000], [605000, 620000], [635000, 650000], [665000, 680000],
  [695000, 710000], [730000, 750000], [770000, 790000], [810000, 830000], [855000, 880000],
  [905000, 930000], [955000, 980000], [1005000, 1030000], [1055000, 1090000], [1115000, 1150000],
  [1175000, 1210000], [1235000, 1270000], [1295000, 1330000], [1355000, 1390000],
];

/** 報酬月額から健康保険の等級と標準報酬月額を求める。 */
export function kenpoGrade(pay) {
  let i = 0;
  while (i + 1 < STEPS.length && pay >= STEPS[i + 1][0]) i++;
  return { grade: i + 1, standard: STEPS[i][1] };
}
/** 報酬月額から厚生年金の等級と標準報酬月額を求める（健康保険の4〜35等級が厚生年金の1〜32等級）。 */
export function nenkinGrade(pay) {
  const k = kenpoGrade(pay).grade;
  const g = Math.min(Math.max(k, 4), 35);
  return { grade: g - 3, standard: STEPS[g - 1][1] };
}

/** 被保険者負担分（折半額）を、給与から控除するときの端数処理（50銭以下切り捨て、50銭超切り上げ）で円にする。 */
export function halfPremium(standard, rate) {
  // standard × rate(0.01%単位) ÷ 10000 ÷ 2 を整数で計算する
  const n = standard * rate, d = 20000;
  const yen = Math.floor(n / d), rest = n % d;
  return rest * 2 > d ? yen + 1 : yen;
}

/** 健康保険組合の一般保険料率の上限（%、健康保険法第160条第1項・第13項）。本人負担はその半分まで（第161条・第162条）。 */
export const KUMIAI_MAX = 13, KUMIAI_MIN = 3;
// 調整保険料率（附則第2条）が別に加わることがあるので、上限を少し超えた率までは注意つきで計算する
const KUMIAI_LIMIT = 15;

/**
 * 健康保険組合の料率を確かめる。本人負担の率と、会社と合わせた全体の率の取り違えに気づけるようにする。
 * @param {{basis:'self'|'total', kenko:number, kaigo?:number}} k 率は%。kaigo は介護保険料がかかる人だけ
 * @returns {{error?: string, note?: string}}
 */
export function checkKumiai({ basis, kenko, kaigo = 0 }) {
  const self = basis === 'self', share = self ? 2 : 1;
  if (!Number.isFinite(kenko) || kenko <= 0) return { error: '健康保険料率は、0より大きい数字（%）で入れてください。' };
  if (!Number.isFinite(kaigo) || kaigo < 0) return { error: '介護保険料率は、0以上の数字（%）で入れてください。' };
  if (kenko > KUMIAI_LIMIT) return { error: `健康保険料率が高すぎます。「1,000分の○」で書かれている率は、10で割って%にしてください（1,000分の${kenko} → ${Number((kenko / 10).toFixed(4))}%）。` };
  if (kenko * share > KUMIAI_LIMIT) return { error: `本人負担の率として${kenko}%は高すぎます（法律の上限は全体で${KUMIAI_MAX}%、本人はその半分の${KUMIAI_MAX / 2}%）。会社の分も含む率なら「全体の率」を選んでください。` };
  if (kaigo * share > 5) return { error: '介護保険料率が高すぎます。%で入れているか、本人負担の率と全体の率を取り違えていないか確かめてください。' };
  if (kenko * share > KUMIAI_MAX) return { note: `法律の上限（全体で${KUMIAI_MAX}%、本人負担は${KUMIAI_MAX / 2}%）を超えています。率を確かめてください。` };
  if (!self && kenko <= KUMIAI_MAX / 2) return { note: `全体の率としては低めです。${kenko}%が本人負担の率なら、「本人負担の率」を選んでください。` };
  return {};
}

/** 健康保険組合の本人負担額。率は%（小数第4位まで）。端数は50銭以下切り捨て・50銭超切り上げ。 */
export function kumiaiPremium(standard, percent, basis) {
  const n = standard * Math.round(percent * 10000), d = 1000000 * (basis === 'self' ? 1 : 2);
  const yen = Math.floor(n / d), rest = n % d;
  return rest * 2 > d ? yen + 1 : yen;
}

/**
 * 健康保険組合の料率（%）。介護保険料がかかる人は介護保険料率を足す。入力がおかしければ理由を投げる。
 * 月給と賞与の両方で使う。
 */
export function kumiaiRate(kumiai, withKaigo) {
  const k = { ...kumiai, kaigo: withKaigo ? kumiai.kaigo ?? NaN : 0 }, { error } = checkKumiai(k);
  if (error) throw new Error(error);
  return (Math.round(k.kenko * 10000) + Math.round(k.kaigo * 10000)) / 10000;
}

/** 雇用保険料（労働者負担）。賃金総額 × 料率、端数は50銭以下切り捨て・50銭超切り上げ。 */
export function koyoPremium(wage, perMille) {
  const n = Math.round(wage) * perMille, d = 1000;
  const yen = Math.floor(n / d), rest = n % d;
  return rest * 2 > d ? yen + 1 : yen;
}

/** 源泉所得税の電算機計算の特例（月額表甲欄）。年分ごとの給与所得控除の最低額・基礎控除の額。 */
export const GENSEN_TABLES = {
  2026: { minKyuyo: [158333, 54167], kiso: 48334 },
  2027: { minKyuyo: [169444, 57500], kiso: 51667 },
};

/**
 * 月額表甲欄の税額を電算機計算の特例で求める。
 * @param {number} a その月の社会保険料等控除後の給与等の金額
 * @param {number} dependents 源泉控除対象配偶者と源泉控除対象親族の合計人数
 * @param {2026|2027} year 年分
 */
export function gensenTax(a, dependents, year) {
  const t = GENSEN_TABLES[year];
  if (!t) throw new Error(`${year}年分の税額表はありません`);
  a = Math.floor(a);
  if (a <= 0) return 0;
  let kyuyo;
  if (a <= t.minKyuyo[0]) kyuyo = t.minKyuyo[1];
  else if (a <= 299999) kyuyo = Math.ceil((a * 30) / 100 + 6667);
  else if (a <= 549999) kyuyo = Math.ceil((a * 20) / 100 + 36667);
  else if (a <= 708330) kyuyo = Math.ceil((a * 10) / 100 + 91667);
  else kyuyo = 162500;
  let kiso;
  if (a <= 2120833) kiso = t.kiso;
  else if (a <= 2162499) kiso = 40000;
  else if (a <= 2204166) kiso = 26667;
  else if (a <= 2245833) kiso = 13334;
  else kiso = 0;
  const b = a - kyuyo - 31667 * dependents - kiso;
  if (b <= 0) return 0;
  // 税率は 0.001% 単位の整数で持ち、誤差を避ける
  const [rate, sub] = b <= 162500 ? [5105, 0] : b <= 275000 ? [10210, 8296] : b <= 579166 ? [20420, 36374]
    : b <= 750000 ? [23483, 54113] : b <= 1500000 ? [33693, 130688] : b <= 3333333 ? [40840, 237893] : [45945, 408061];
  const tax = b * rate - sub * 100000; // 1/100000円単位
  if (tax <= 0) return 0;
  return Math.floor((tax + 500000) / 1000000) * 10; // 10円未満四捨五入
}

/**
 * 月給の手取りを計算する。
 * @param {object} p
 * @param {number} p.pay 総支給額（通勤手当を含む）
 * @param {number} [p.commute] うち非課税の通勤手当
 * @param {string} [p.pref] 都道府県（協会けんぽ。kumiai を渡すときは不要）
 * @param {{basis:'self'|'total', kenko:number, kaigo?:number}} [p.kumiai] 健康保険組合の料率（%）。介護保険料率は40〜64歳だけ使う
 * @param {'under40'|'40to64'|'65to69'|'70over'} p.age 年齢区分
 * @param {'general'|'agri'|'construction'} [p.koyo] 雇用保険の事業の種類
 * @param {number} [p.dependents] 源泉控除対象配偶者・親族の数
 * @param {2026|2027} p.year 所得税の年分
 * @param {number} [p.juminzei] 住民税（月額、特別徴収）
 */
export function calcTedori(p) {
  const pay = Math.floor(p.pay), commute = Math.floor(p.commute || 0);
  const { kumiai } = p, kenpoRate = KENPO_RATES_R8[p.pref];
  if (!kumiai && kenpoRate === undefined) throw new Error(`都道府県が不明: ${p.pref}`);
  const kg = kenpoGrade(pay);
  const withKaigo = p.age === '40to64';
  let rate, kenko; // rate は 0.01% 単位の、会社と本人を合わせた率（組合で本人負担の率を入れたときは、本人の率）
  if (kumiai) {
    const percent = kumiaiRate(kumiai, withKaigo);
    rate = percent * 100;
    kenko = kumiaiPremium(kg.standard, percent, kumiai.basis);
  } else {
    rate = kenpoRate + (withKaigo ? KAIGO_RATE : 0);
    kenko = halfPremium(kg.standard, rate);
  }
  const shienkin = halfPremium(kg.standard, SHIENKIN_RATE);
  const ng = nenkinGrade(pay);
  const nenkin = p.age === '70over' ? 0 : halfPremium(ng.standard, KOSEI_NENKIN_RATE);
  const koyo = koyoPremium(pay, KOYO_RATES_R8[p.koyo || 'general']);
  const shakai = kenko + shienkin + nenkin + koyo;
  const taxable = Math.max(0, pay - commute - shakai);
  const shotoku = gensenTax(taxable, p.dependents || 0, p.year);
  const jumin = Math.max(0, Math.floor(p.juminzei || 0));
  const total = shakai + shotoku + jumin;
  return {
    kenpo: { ...kg, rate, withKaigo, basis: kumiai ? kumiai.basis : 'total' },
    nenkin: { ...ng, applies: p.age !== '70over' },
    kenko, shienkin, nenkinPremium: nenkin, koyo, shakai, taxable, shotoku, jumin, total,
    tedori: pay - total,
  };
}
