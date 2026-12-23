// 基礎代謝量と1日に必要なエネルギーの計算。DOM に触らない純粋関数。
// 数値はすべて厚生労働省「日本人の食事摂取基準（2025年版）」策定検討会報告書のエネルギーの章
// （表2 推定式、表3 基礎代謝量基準値、表4 身体活動レベル基準値、参考表2 推定エネルギー必要量）。

export const SEXES = { male: '男性', female: '女性' };
export const LEVELS = { low: '低い', mid: 'ふつう', high: '高い' };

/**
 * 年齢区分ごとの値。min 歳以上、次の min 歳未満。
 * ref は [基礎代謝量基準値 kcal/kg体重/日, 参照体重 kg]、eer は参考表2の [低い, ふつう, 高い]（kcal/日、null は設定なし）。
 */
export const AGE_GROUPS = [
  { min: 1, label: '1〜2歳', pal: [null, 1.35, null], male: { ref: [61.0, 11.5], eer: [null, 950, null] }, female: { ref: [59.7, 11.0], eer: [null, 900, null] } },
  { min: 3, label: '3〜5歳', pal: [null, 1.45, null], male: { ref: [54.8, 16.5], eer: [null, 1300, null] }, female: { ref: [52.2, 16.1], eer: [null, 1250, null] } },
  { min: 6, label: '6〜7歳', pal: [1.35, 1.55, 1.75], male: { ref: [44.3, 22.2], eer: [1350, 1550, 1750] }, female: { ref: [41.9, 21.9], eer: [1250, 1450, 1650] } },
  { min: 8, label: '8〜9歳', pal: [1.40, 1.60, 1.80], male: { ref: [40.8, 28.0], eer: [1600, 1850, 2100] }, female: { ref: [38.3, 27.4], eer: [1500, 1700, 1900] } },
  { min: 10, label: '10〜11歳', pal: [1.45, 1.65, 1.85], male: { ref: [37.4, 35.6], eer: [1950, 2250, 2500] }, female: { ref: [34.8, 36.3], eer: [1850, 2100, 2350] } },
  { min: 12, label: '12〜14歳', pal: [1.50, 1.70, 1.90], male: { ref: [31.0, 49.0], eer: [2300, 2600, 2900] }, female: { ref: [29.6, 47.5], eer: [2150, 2400, 2700] } },
  { min: 15, label: '15〜17歳', pal: [1.55, 1.75, 1.95], male: { ref: [27.0, 59.7], eer: [2500, 2850, 3150] }, female: { ref: [25.3, 51.9], eer: [2050, 2300, 2550] } },
  { min: 18, label: '18〜29歳', pal: [1.50, 1.75, 2.00], male: { ref: [23.7, 63.0], eer: [2250, 2600, 3000] }, female: { ref: [22.1, 51.0], eer: [1700, 1950, 2250] } },
  { min: 30, label: '30〜49歳', pal: [1.50, 1.75, 2.00], male: { ref: [22.5, 70.0], eer: [2350, 2750, 3150] }, female: { ref: [21.9, 53.3], eer: [1750, 2050, 2350] } },
  { min: 50, label: '50〜64歳', pal: [1.50, 1.75, 2.00], male: { ref: [21.8, 69.1], eer: [2250, 2650, 3000] }, female: { ref: [20.7, 54.0], eer: [1700, 1950, 2250] } },
  { min: 65, label: '65〜74歳', pal: [1.50, 1.70, 1.90], male: { ref: [21.6, 64.4], eer: [2100, 2350, 2650] }, female: { ref: [20.7, 52.6], eer: [1650, 1850, 2050] } },
  { min: 75, label: '75歳以上', pal: [1.40, 1.70, null], male: { ref: [21.5, 61.0], eer: [1850, 2250, null] }, female: { ref: [20.7, 49.3], eer: [1450, 1750, null] } },
];

export const ageGroup = (age) => AGE_GROUPS.findLast((g) => age >= g.min);

/** 国立健康・栄養研究所の式を使える年齢（妥当性が確認されている範囲）。 */
export const FORMULA_MAX_AGE = 79;

/** 国立健康・栄養研究所の式（kcal/日）。W は体重kg、H は身長cm、A は年齢。 */
export function formulaBmr(sex, age, cm, kg) {
  const c = sex === 'male' ? 0.4235 : 0.9708;
  return ((0.0481 * kg + 0.0234 * cm - 0.0138 * age - c) * 1000) / 4.186;
}

/**
 * 18歳以上の基礎代謝量と推定エネルギー必要量（kcal/日、四捨五入する前の値）。
 * bmr は18〜79歳なら国立健康・栄養研究所の式、80歳以上は基準値×体重。
 */
export function calcEnergy({ sex, age, cm, kg, level = 'mid' }) {
  if (!(sex in SEXES)) throw new RangeError('性別を選んでください');
  if (!Number.isInteger(age) || age < 18 || age > 120) throw new RangeError('年齢は18〜120歳の整数で入れてください（18歳未満は下の年齢別の表を見てください）');
  if (!(cm >= 100 && cm <= 250)) throw new RangeError('身長は100〜250cmの範囲で、cmで入れてください');
  if (!(kg >= 20 && kg <= 300)) throw new RangeError('体重は20〜300kgの範囲で入れてください');
  if (!(level in LEVELS)) throw new RangeError('身体活動レベルを選んでください');
  const group = ageGroup(age);
  const pal = group.pal[Object.keys(LEVELS).indexOf(level)];
  if (pal === null) throw new RangeError('75歳以上の身体活動レベルは「低い」か「ふつう」から選んでください');
  const byRef = group[sex].ref[0] * kg;
  const useFormula = age <= FORMULA_MAX_AGE;
  const bmr = useFormula ? formulaBmr(sex, age, cm, kg) : byRef;
  // 極端な身長・体重の組み合わせでは式がおかしな値になるので、答えを出さない。
  if (!(bmr >= 400)) throw new RangeError('この身長と体重の組み合わせでは計算できません。入力を確かめてください');
  return { group, pal, bmr, useFormula, byRef, energy: bmr * pal };
}
