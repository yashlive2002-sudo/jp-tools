// ふるさと納税の「自己負担が2,000円ですむ上限」の目安。会社員（給与だけの人）向け。DOM に触らない純粋関数。金額は円。
// 社会保険料・所得・住民税の所得割は nenshu.js で求める。
//
// 出典（2026年12月に確認）:
// - 控除のしくみ（所得税・住民税の基本分10%・特例分、所得割額の20%が限度、所得税は総所得金額等の40%まで）: 国税庁 No.1155
// - 特例分の割合を決める区分: 住民税の課税総所得金額 − 人的控除差調整額。令和8年度の住民税からは、調整額に
//   「所得税の基礎控除額 − 48万円」を加える（総務省の通知、千代田区・川崎市の案内。検索結果の要約で確認）
// - 特例控除額の193万円の上限（2027年の寄附から）は、年収2,000万円までなら届かないので計算に入れていない
import { calcNenshu } from './nenshu.js';

/** 自己負担の下限。 */
export const SELF = 2000;

/** 所得税の税率（%）。kazei は課税される所得。 */
export function taxRate(kazei) {
  if (kazei <= 0) return 0;
  return kazei <= 1950000 ? 5 : kazei <= 3300000 ? 10 : kazei <= 6950000 ? 20 : kazei <= 9000000 ? 23 : kazei <= 18000000 ? 33 : kazei <= 40000000 ? 40 : 45;
}

/** 特例分の割合（10万分のいくつか）。100% − 10% − 所得税率 × 1.021。 */
export const tokureiRate = (rate) => 90000 - rate * 1021;

/** 端数処理をしない所得税（2.1%の付加税を含む）。寄附で減る額を求めるために使う。 */
function rawTax(kazei) {
  let tax = 0, low = 0;
  for (const [top, rate] of [[1950000, 5], [3300000, 10], [6950000, 20], [9000000, 23], [18000000, 33], [40000000, 40]]) {
    if (kazei > low) tax += (Math.min(kazei, top) - low) * rate;
    low = top;
  }
  return (tax * 1.021) / 100;
}

/** 上限の目安（1,000円未満切り捨て）と、その計算のもと。opts は calcNenshu と同じ。 */
export function furusatoLimit(opts) {
  const n = calcNenshu(opts);
  const shotokuwari = n.jumin.shotokuwari;
  const base = n.jumin.kazei ? n.jumin.kazei - n.diff - (n.kiso - 480000) : 0;
  const rate = taxRate(base), tokurei = tokureiRate(rate);
  const cap = Math.floor(shotokuwari / 5); // 特例分は所得割額の20%まで
  const limit = shotokuwari > 0 ? Math.floor((cap * 100000 / tokurei + SELF) / 1000) * 1000 : 0;
  return { limit, shotokuwari, cap, rate, tokurei, base, nenshu: n };
}

/** 寄附額 gift に対する控除と自己負担の目安（確定申告をした場合）。f は furusatoLimit の結果。 */
export function furusatoCost(gift, f) {
  if (!Number.isFinite(gift) || gift < 0) throw new Error('寄附する額は0円以上で入れてください');
  const { shotoku, kazei } = f.nenshu;
  const over = (max) => Math.max(0, Math.min(gift, max) - SELF);
  const shotokuzei = Math.round(rawTax(kazei) - rawTax(Math.max(0, kazei - over(shotoku * 0.4))));
  // 住民税から引けるのは所得割まで
  const kihon = Math.min(f.shotokuwari, Math.round(over(shotoku * 0.3) * 0.1));
  const tokurei = Math.min(f.shotokuwari - kihon, f.cap, Math.round((over(Infinity) * f.tokurei) / 100000));
  const back = shotokuzei + kihon + tokurei;
  // 円未満の端数で2,000円をわずかに割らないようにする
  return { shotokuzei, kihon, tokurei, back, cost: Math.max(Math.min(gift, SELF), gift - back) };
}
