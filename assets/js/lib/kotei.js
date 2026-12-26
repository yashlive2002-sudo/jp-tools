// 固定資産税・都市計画税。DOM に触らない純粋関数。金額は円、面積は㎡、率は%。
// 出典（2026年12月に確認）：西宮市「固定資産税・都市計画税とは」「税額算出について」（計算の順と端数）「固定資産税（土地）の税負担」（住宅用地の特例）「新築住宅に対する減額措置」。
// 家屋の免税点が2027年度から30万円になることは、さいたま市の資料（検索結果で確認）。土地の負担調整措置は入れない（評価額どおりの課税標準に達しているものとする）。
export const RATE = 1.4;
export const RATE_CITY = 0.3;
/** 免税点（課税標準額がこれより少なければ課税されない）。 */
export const MENZEI = { land: 300000, house: (year) => (year >= 2027 ? 300000 : 200000) };
const ok = (v, max, name) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}を確かめてください`); };

/** 土地の課税標準額。[固定資産税, 都市計画税]。住宅用地は1戸200㎡まで6分の1（3分の1）、超える分は3分の1（3分の2）、住宅の床面積の10倍まで。住宅がない土地は評価額の70%（上限）。 */
export function landBase({ value, area, home = true, units = 1, floor = Infinity }) {
  if (!value) return [0, 0];
  if (!home) return [(value * 7) / 10, (value * 7) / 10];
  if (!(area > 0)) throw new Error('土地の面積を入れてください');
  const live = Math.min(area, floor * 10), small = Math.min(live, 200 * units), mid = live - small, rest = area - live;
  return [value * (small / 6 + mid / 3 + rest * 0.7) / area, value * (small / 3 + (mid * 2) / 3 + rest * 0.7) / area];
}

/** 課税標準額の合計から税額（1,000円未満切り捨て → 率を掛ける → 軽減を引く → 100円未満切り捨て）。 */
export const taxOf = (base, rate, cut = 0) => Math.max(0, Math.floor((Math.floor(base / 1000 + 1e-9) * 1000 * Math.round(rate * 1000) / 100000 - cut + 1e-6) / 100) * 100);

/** 4回に分けて払う額。1,000円未満の端数は1回目にまとめる。 */
export function periods(total) { const each = Math.floor(total / 4000) * 1000; return [total - each * 3, each, each, each]; }

/** 新築の減額（固定資産税だけ、1戸120㎡まで2分の1）。floor は1戸あたりの床面積。 */
export const newCut = (house, floor, rate = RATE) => Math.floor(((house * rate) / 100) * Math.min(1, 120 / floor) / 2);

export function kotei({ land = 0, area = 0, home = true, house = 0, floor = 0, fresh = false, rate = RATE, city = RATE_CITY, year = 2027 }) {
  ok(land, 1e12, '土地の評価額'); ok(house, 1e12, '建物の評価額'); ok(area, 1e7, '土地の面積'); ok(floor, 1e6, '床面積'); ok(rate, 10, '固定資産税の税率'); ok(city, 10, '都市計画税の税率');
  if (fresh && house && !(floor >= 40 && floor <= 280)) throw new Error('新築の減額は、床面積がおよそ40〜280㎡の住宅が対象です。床面積を確かめてください');
  let [lk, lt] = landBase({ value: land, area, home, floor: home && floor ? floor : Infinity });
  let hk = house;
  const free = { land: land > 0 && lk < MENZEI.land, house: house > 0 && hk < MENZEI.house(year) };
  if (free.land) lk = lt = 0;
  if (free.house) hk = 0;
  const cut = fresh && hk ? newCut(hk, floor, rate) : 0;
  const koteiTax = taxOf(lk + hk, rate, cut), toshi = taxOf(lt + hk, city);
  return { kotei: koteiTax, toshi, total: koteiTax + toshi, cut, free, base: { land: Math.floor(lk), landCity: Math.floor(lt), house: hk }, after: cut ? taxOf(lk + hk, rate) + toshi : null, periods: periods(koteiTax + toshi) };
}
