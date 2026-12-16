// 時給・月給・年収の換算と、地域別最低賃金との比較。金額は円、時間は時間。
//
// 月給 → 時給 は、最低賃金の確認と同じ「月給 ÷ 1か月平均所定労働時間」で計算する。
// 1か月平均所定労働時間 ＝ 1日の所定労働時間 × 年間所定労働日数 ÷ 12
// （厚生労働省「最低賃金額以上かどうかを確認する方法」の計算例と同じ）。

/** 労働日数の入力の単位。年間の所定労働日数に直す。週は1年＝52週として数える。 */
export const DAY_UNITS = {
  month: { label: '日／月', toYear: (d) => d * 12 },
  week: { label: '日／週', toYear: (d) => d * 52 },
  year: { label: '日／年', toYear: (d) => d },
  holidays: { label: '年間休日（日）', toYear: (d) => 365 - d },
};

/** 1日の労働時間と労働日数から、年間・1か月平均の労働時間を出す。 */
export function workHours(hoursPerDay, days, unit = 'month') {
  if (!Number.isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) throw new Error('1日の労働時間は0より大きく24以下で入れてください');
  const u = DAY_UNITS[unit];
  if (!u) throw new Error('労働日数の単位が正しくありません');
  if (!Number.isFinite(days) || days < 0) throw new Error('労働日数が正しくありません');
  const daysPerYear = u.toYear(days);
  if (!(daysPerYear > 0) || daysPerYear > 365) throw new Error('年間の労働日数が1〜365日になるように入れてください');
  const yearHours = hoursPerDay * daysPerYear;
  return { daysPerYear, daysPerMonth: daysPerYear / 12, yearHours, monthHours: yearHours / 12 };
}

/**
 * 時給・月給・年収のどれか1つから、ほかを出す。
 * from: 'hourly' | 'monthly' | 'annual'。amount はその金額。
 * bonus は賞与の年額（年収に含める。時給換算には含めない＝最低賃金の確認と同じ扱い）。
 * 結果は丸めない（表示側で丸める）。
 */
export function convertPay(from, amount, hours, bonus = 0) {
  if (!Number.isFinite(amount) || amount < 0) throw new Error('金額が正しくありません');
  if (!Number.isFinite(bonus) || bonus < 0) throw new Error('賞与が正しくありません');
  const { monthHours } = hours;
  let monthly;
  if (from === 'hourly') monthly = amount * monthHours;
  else if (from === 'monthly') monthly = amount;
  else if (from === 'annual') {
    if (bonus > amount) throw new Error('賞与が年収より多くなっています');
    monthly = (amount - bonus) / 12;
  } else throw new Error('換算のもとが正しくありません');
  const hourly = monthly / monthHours;
  return {
    hourly,
    daily: hourly * (hours.yearHours / hours.daysPerYear),
    monthly,
    annual: monthly * 12 + bonus,
    annualWithoutBonus: monthly * 12,
  };
}

/** 時給の表示用：1円未満は小数1桁で切り捨て（最低賃金と比べるときに、表示と判定がずれないように）。 */
export function floor1(n) { return Math.floor(n * 10 + 1e-9) / 10; }

// 厚生労働省「令和8年度 地域別最低賃金 全国一覧」より。
// [改定後の時間額, 発効日, 改定前（令和7年度）の時間額]
export const MIN_WAGE_FISCAL = '令和8年度';
export const MIN_WAGE_R8 = {
  北海道: [1131, '2026-10-01', 1075], 青森県: [1090, '2026-10-29', 1029], 岩手県: [1090, '2026-12-01', 1031],
  宮城県: [1098, '2026-10-01', 1038], 秋田県: [1090, '2026-10-14', 1031], 山形県: [1092, '2026-10-30', 1032],
  福島県: [1094, '2026-10-16', 1033], 茨城県: [1136, '2026-10-18', 1074], 栃木県: [1125, '2026-10-01', 1068],
  群馬県: [1120, '2026-10-03', 1063], 埼玉県: [1196, '2026-10-01', 1141], 千葉県: [1195, '2026-10-01', 1140],
  東京都: [1280, '2026-10-01', 1226], 神奈川県: [1279, '2026-10-01', 1225], 新潟県: [1108, '2026-10-01', 1050],
  富山県: [1119, '2026-10-01', 1062], 石川県: [1113, '2026-10-03', 1054], 福井県: [1112, '2026-10-04', 1053],
  山梨県: [1113, '2026-11-01', 1052], 長野県: [1117, '2026-10-02', 1061], 岐阜県: [1121, '2026-10-01', 1065],
  静岡県: [1154, '2026-10-15', 1097], 愛知県: [1195, '2026-10-01', 1140], 三重県: [1143, '2026-10-01', 1087],
  滋賀県: [1136, '2026-10-03', 1080], 京都府: [1180, '2026-11-16', 1122], 大阪府: [1231, '2026-10-01', 1177],
  兵庫県: [1172, '2026-10-01', 1116], 奈良県: [1107, '2026-10-04', 1051], 和歌山県: [1101, '2026-10-03', 1045],
  鳥取県: [1090, '2026-10-03', 1030], 島根県: [1092, '2026-10-10', 1033], 岡山県: [1104, '2026-10-02', 1047],
  広島県: [1141, '2026-10-11', 1085], 山口県: [1101, '2026-10-08', 1043], 徳島県: [1103, '2026-11-01', 1046],
  香川県: [1092, '2026-10-01', 1036], 愛媛県: [1093, '2026-11-01', 1033], 高知県: [1086, '2026-10-29', 1023],
  福岡県: [1114, '2026-10-04', 1057], 佐賀県: [1095, '2026-11-15', 1030], 長崎県: [1087, '2026-11-02', 1031],
  熊本県: [1092, '2026-12-01', 1034], 大分県: [1096, '2026-11-01', 1035], 宮崎県: [1085, '2026-10-24', 1023],
  鹿児島県: [1090, '2026-10-25', 1026], 沖縄県: [1086, '2026-12-02', 1023],
};
export const MIN_WAGE_AVG_R8 = 1177; // 全国加重平均（改定前 1,121円）

/** その日に適用される最低賃金（時間額）。isoDate は 'YYYY-MM-DD'。発効日より前なら改定前の額。 */
export function minimumWage(pref, isoDate) {
  const r = MIN_WAGE_R8[pref];
  if (!r) throw new Error('都道府県が正しくありません');
  const [amount, from, prev] = r;
  return isoDate >= from ? { amount, from, revised: true } : { amount: prev, from, revised: false, next: amount };
}

/** 時給（換算後）が最低賃金以上か。 */
export function checkMinimumWage(hourly, pref, isoDate) {
  const m = minimumWage(pref, isoDate);
  return { ...m, ok: hourly >= m.amount, diff: hourly - m.amount };
}
