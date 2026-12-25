// 通勤手当の非課税限度額（1か月）。DOM に触らない純粋関数。金額は円、距離は片道の km。
// 出典: 国税庁 No.2582・No.2585、「通勤手当の非課税限度額の改正について」（令和8年4月）とそのＱ＆Ａ。
// 令和8年4月1日以後に支払われるべき通勤手当に適用。
import { commuteLimit } from './nenpi.js';

export const TOTAL_CAP = 150000;
export const PARKING_CAP = 5000;

const money = (v, name) => {
  if (!Number.isInteger(v) || v < 0 || v > 1e7) throw new Error(`${name}は0円以上の整数で入れてください`);
};

/**
 * @param {object} p
 * @param {number} [p.km] 車・バイク・自転車で通勤する片道の距離。使わなければ0
 * @param {number} [p.parking] 勤務先や駅の周辺の駐車場・駐輪場の料金（1か月分）
 * @param {number} [p.fare] 電車・バスの定期代など（1か月分）
 * @param {number} [p.toll] 有料道路の料金（1か月分）
 * @param {number|null} [p.paid] 支給される通勤手当（1か月分）。わからなければ null
 */
export function tsukinLimit({ km = 0, parking = 0, fare = 0, toll = 0, paid = null } = {}) {
  if (!Number.isFinite(km) || km < 0 || km > 500) throw new Error('片道の距離は0〜500kmで入れてください');
  money(parking, '駐車場代'); money(fare, '定期代'); money(toll, '有料道路の料金');
  if (paid !== null) money(paid, '支給される通勤手当');
  if (!km && !fare && !toll) throw new Error('片道の距離か、定期代を入れてください');
  const car = commuteLimit(km);
  const park = km >= 2 ? Math.min(parking, PARKING_CAP) : 0; // 片道2km未満は駐車場代も対象外
  const sum = car + park + fare + toll, limit = Math.min(sum, TOTAL_CAP);
  return {
    car, park, fare, toll, sum, limit, capped: sum > TOTAL_CAP,
    taxable: paid === null ? null : Math.max(0, paid - limit),
    free: paid === null ? null : Math.min(paid, limit),
  };
}
