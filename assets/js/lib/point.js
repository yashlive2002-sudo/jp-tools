// ポイント還元の計算。DOM に触らない純粋関数。金額は円、率は%。1ポイント＝1円として扱う。
const check = (v, max, msg) => { if (!(v >= 0 && v <= max)) throw new Error(msg); return v; };
const fix = (v) => Math.round(v * 1e6) / 1e6;

/** 1回の買い物。unit 円ごとに計算し、1ポイント未満は切り捨てる。off は会計のときの割引（%）。
 *  discount は、もらったポイントも買い物に使うとしたときの割引率（paid 円で price＋points 円分を買う）。 */
export function once({ price, rate, unit = 1, off = 0 }) {
  if (!(price > 0 && price <= 1e9)) throw new Error('値段を1円以上、10億円以下で入れてください');
  check(rate, 100, '還元率は0〜100%で入れてください'); check(off, 100, '割引は0〜100%で入れてください');
  if (!(Number.isInteger(unit) && unit >= 1 && unit <= 1e6)) throw new Error('「○円ごと」は1以上の整数で入れてください');
  const paid = Math.round(fix(price * (1 - off / 100))), points = Math.floor(fix((Math.floor(paid / unit) * unit * rate) / 100));
  return { paid, points, real: paid - points, discount: (1 - paid / (price + points)) * 100 };
}

/** もらったポイントを使い切ったとき、何%引きと同じか（100円払って r 円分もらう ＝ 100＋r 円分の買い物を100円でする）。 */
export const equalOff = (rate) => (rate / (100 + rate)) * 100;

/** 1年でもらえる額と、年会費を引いた残り。 */
export function yearly({ monthly, rate, fee = 0 }) {
  check(monthly, 1e8, '1か月に使う額は0円以上、1億円以下で入れてください'); check(rate, 100, '還元率は0〜100%で入れてください');
  check(fee, 1e7, '年会費は0円以上、1,000万円以下で入れてください');
  const points = Math.floor(fix((monthly * 12 * rate) / 100));
  return { points, fee, net: points - fee };
}

/** 2枚のカードが同じ得になる、1か月に使う額（切り上げ）。いつもどちらかが得なら null。 */
export function breakeven(a, b) {
  const dr = b.rate - a.rate, df = b.fee - a.fee;
  if (dr === 0 || df / dr <= 0) return null;
  return Math.ceil(fix((df / dr) * 100 / 12));
}
