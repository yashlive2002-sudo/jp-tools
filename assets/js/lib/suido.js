// 水道代・ガス代。DOM に触らない純粋関数。水は L、水道とガスの単価は 1m³ あたりの円。
const num = (v, name, min, max) => { if (!(v >= min && v <= max)) throw new Error(`${name}は${min.toLocaleString('ja-JP')}〜${max.toLocaleString('ja-JP')}で入れてください`); };
/** 1m³ を燃やして出る熱（MJ）。都市ガスは13Aの標準熱量。プロパンは資料で少し違うので100とする。 */
export const GAS = { city: 45, lp: 100, none: null };
/** お湯 liters を from℃ から to℃ まで温めて使う費用。eff は給湯器の効率（%）。 */
export function hotWater({ liters, from, to, water, gas, price = 0, eff = 80 }) {
  num(liters, '水の量', 0, 100000); num(water, '水道の単価', 0, 10000);
  const waterYen = liters / 1000 * water;
  if (gas === 'none') return { liters, waterYen, gasM3: 0, gasYen: 0, total: waterYen };
  num(from, '水の温度', 0, 40); num(to, 'お湯の温度', 0, 80); num(price, 'ガスの単価', 0, 10000); num(eff, '給湯器の効率', 30, 100);
  if (to < from) throw new Error('お湯の温度は、水の温度以上にしてください');
  const gasM3 = liters * (to - from) * 4.186 / 1000 / (eff / 100) / GAS[gas], gasYen = gasM3 * price;
  return { liters, waterYen, gasM3, gasYen, total: waterYen + gasYen };
}
/** 請求書から、平均の単価・1か月の額・1人1日の量。base は使わなくてもかかる基本料金。 */
export function bill({ yen, m3, months, people = 1, base = 0 }) {
  num(yen, '請求の額', 0, 10000000); num(base, '基本料金', 0, 10000000); num(people, '人数', 1, 100); num(months, '月数', 1, 12);
  if (!(m3 > 0 && m3 <= 100000)) throw new Error('使用量は0より大きい数で入れてください');
  if (base > yen) throw new Error('基本料金が、請求の額より大きくなっています');
  return { avg: yen / m3, unit: (yen - base) / m3, month: yen / months, liters: m3 * 1000 / (months * 365 / 12) / people };
}
/** 段階の料金表。tiers は [ここまで, 1m³の円] の並び（最後は Infinity）。税抜。 */
export function tariff(m3, base, tiers) {
  let sum = base, prev = 0;
  for (const [upto, yen] of tiers) { if (m3 <= prev) break; sum += (Math.min(m3, upto) - prev) * yen; prev = upto; }
  return sum;
}
export const withTax = (yen) => Math.floor(yen * 11 / 10);
/** 西宮市・口径20mm・一般用・2か月分（税抜）。出典：西宮市「水道料金・下水道使用料」 */
export const NISHINOMIYA = {
  water: [1910, [[20, 14], [40, 155], [60, 179], [200, 258], [Infinity, 320]]],
  sewer: [1252, [[20, 10], [60, 89], [100, 99], [200, 110], [400, 115], [Infinity, 132]]],
};
export function nishinomiya(m3) {
  const water = withTax(tariff(m3, ...NISHINOMIYA.water)), sewer = withTax(tariff(m3, ...NISHINOMIYA.sewer));
  return { water, sewer, total: water + sewer };
}
