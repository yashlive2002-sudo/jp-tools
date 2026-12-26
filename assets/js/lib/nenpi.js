// ガソリン代と燃費の計算。DOM に触らない純粋関数。距離は km、量は L、金額は円。
// ガソリンの単価は時期と地域で変わるので、必ず入力で受け取る。
//
// 出典: 国税庁 No.2585「マイカー・自転車通勤者の通勤手当」（2026年12月に確認）

const need = (v, name, max) => {
  if (!Number.isFinite(v) || v <= 0) throw new Error(`${name}を0より大きい数で入れてください`);
  if (v > max) throw new Error(`${name}が大きすぎます。入力を確かめてください`);
};

/** 燃費（km/L）。 */
export function fuelEconomy(km, liters) {
  need(km, '走った距離', 1e6); need(liters, '給油した量', 1e5);
  return km / liters;
}

/** ガソリン代。extra は高速代・駐車場代など、people で割った1人分も出す。 */
export function tripCost({ km, economy, price, extra = 0, people = 1 }) {
  need(km, '距離', 1e6); need(economy, '燃費', 1000); need(price, 'ガソリンの単価', 10000);
  if (!Number.isFinite(extra) || extra < 0 || extra > 1e8) throw new Error('高速代などは0円以上で入れてください');
  if (!Number.isInteger(people) || people < 1 || people > 100) throw new Error('人数は1〜100人の整数で入れてください');
  const liters = km / economy, fuel = liters * price, total = fuel + extra;
  // 1人分は1円未満を切り上げる。小数の計算の誤差（250.00000000000003 など）で1円増えないようにする
  return { liters, fuel, total, each: total / people, eachUp: Math.ceil(total / people - 1e-6), perKm: price / economy };
}

/** 通勤手当の非課税限度額（1か月）。[片道の距離の下限 km, 円]。 */
export const COMMUTE_LIMITS = [
  [0, 0], [2, 4200], [10, 7300], [15, 13500], [25, 19700], [35, 25900], [45, 32300], [55, 38700], [65, 45700], [75, 52700], [85, 59600], [95, 66400],
];
export const commuteLimit = (km) => COMMUTE_LIMITS.findLast(([from]) => km >= from)[1];

/** 車通勤の1か月のガソリン代と、通勤手当の非課税限度額。 */
export function commute({ oneWay, days, economy, price }) {
  need(oneWay, '片道の距離', 500);
  if (!Number.isFinite(days) || days <= 0 || days > 31) throw new Error('1か月の出勤日数は31日以内で入れてください');
  const km = oneWay * 2 * days;
  const { liters, fuel } = tripCost({ km, economy, price });
  return { km, liters, month: fuel, year: fuel * 12, limit: commuteLimit(oneWay) };
}
