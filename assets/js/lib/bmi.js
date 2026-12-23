// BMI・標準体重の計算。DOM に触らない純粋関数。
// 境目（ちょうど25など）で小数の誤差が出ないよう、身長は0.1cm、体重は0.01kgの整数にして比べる。
// 判定は四捨五入する前のBMIで行う。

/** 日本肥満学会の肥満度分類（18歳以上）。from 以上、次の from 未満。from10 はBMIの10倍。 */
export const BMI_CLASSES = [
  { from10: 0, name: '低体重（やせ）', range: '18.5未満' },
  { from10: 185, name: '普通体重', range: '18.5以上25未満' },
  { from10: 250, name: '肥満（1度）', range: '25以上30未満' },
  { from10: 300, name: '肥満（2度）', range: '30以上35未満' },
  { from10: 350, name: '肥満（3度）', range: '35以上40未満' },
  { from10: 400, name: '肥満（4度）', range: '40以上' },
];

/** 目標とするBMIの範囲（厚生労働省「日本人の食事摂取基準（2025年版）」、男女共通）。上限24.9は「25未満」として扱う。 */
export const BMI_TARGETS = {
  18: { label: '18〜49歳', from10: 185, text: '18.5〜24.9' },
  50: { label: '50〜64歳', from10: 200, text: '20.0〜24.9' },
  65: { label: '65歳以上', from10: 215, text: '21.5〜24.9' },
};
export const UPPER10 = 250;

function mm(cm) {
  if (!(cm >= 100 && cm <= 250)) throw new RangeError('身長は100〜250cm');
  return Math.round(cm * 10);
}
const reaches = (w, h, b10) => w * 100000 >= b10 * h * h; // w は10g単位、h はmm

/** BMIの表示。小数1桁に四捨五入する。それで判定の境目をまたいで見えるときだけ、小数2桁（切り捨て）にする。 */
function bmiText(w, h) {
  const bmi = (w * 10000) / (h * h);
  const r10 = Math.round(bmi * 10);
  const crosses = [185, 200, 215, 250, 300, 350, 400].some((b) => r10 >= b && !reaches(w, h, b));
  return crosses ? (Math.floor(bmi * 100) / 100).toFixed(2) : (r10 / 10).toFixed(1);
}

/** BMIが from10/10 以上 to10/10 未満になる体重（kg、0.1kgきざみ）の最小と最大。 */
export function weightRange(cm, from10, to10 = UPPER10) {
  const h = mm(cm);
  const least = (b10) => Math.ceil((b10 * h * h) / 1e6);
  return { min: least(from10) / 10, max: (least(to10) - 1) / 10 };
}

/** そのBMIになる体重（kg、小数1桁に四捨五入）。bmi は小数1桁まで。 */
export function weightForBmi(cm, bmi) {
  const h = mm(cm);
  if (!(bmi >= 10 && bmi <= 50)) throw new RangeError('BMIは10〜50');
  return Math.round((Math.round(bmi * 10) * h * h) / 1e6) / 10;
}

/** BMIと判定。ageKey は BMI_TARGETS のキー。 */
export function calcBmi(cm, kg, ageKey = 18) {
  const h = mm(cm);
  if (!(kg >= 20 && kg <= 300)) throw new RangeError('体重は20〜300kg');
  const target = BMI_TARGETS[ageKey];
  if (!target) throw new RangeError('年齢区分');
  const w = Math.round(kg * 100);
  const cls = BMI_CLASSES.findLast((c) => reaches(w, h, c.from10));
  const standard = weightForBmi(cm, 22);
  return {
    bmi: (w * 10000) / (h * h),
    text: bmiText(w, h),
    cls,
    standard,
    diff: (w - Math.round(standard * 100)) / 100,
    normal: weightRange(cm, 185),
    target: { ...target, ...weightRange(cm, target.from10), state: !reaches(w, h, target.from10) ? 'below' : reaches(w, h, UPPER10) ? 'above' : 'in' },
  };
}
