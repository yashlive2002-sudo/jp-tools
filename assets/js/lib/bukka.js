// 物価の上がり方とお金の価値。DOM に触らない純粋関数。率は年%。
function chk(rate, years) {
  if (!Number.isFinite(rate) || rate < -10 || rate > 50) throw new Error('物価の上がり方は、−10〜50%で入れてください');
  if (!Number.isFinite(years) || years < 0 || years > 100) throw new Error('年数は0〜100年で入れてください');
}
const amt = (a) => { if (!Number.isFinite(a) || a < 0 || a > 1e13) throw new Error('金額は0円以上、10兆円以下で入れてください'); };
/** 今 amount 円で買えるものが、years 年後にいくらになるか（price）と、amount 円の years 年後の価値（worth）。 */
export function bukka(amount, rate, years) { amt(amount); chk(rate, years); const k = (1 + rate / 100) ** years; return { price: amount * k, worth: amount / k, k }; }
/** 利息をもらいながら持ち続けた場合の額（税引き後の金利で計算）と、今の価値に直した額。 */
export function keep({ amount, interest, rate, years, tax = true }) {
  amt(amount); chk(rate, years);
  if (!Number.isFinite(interest) || interest < -20 || interest > 30) throw new Error('金利は−20〜30%で入れてください');
  const net = tax && interest > 0 ? interest * (1 - 0.20315) : interest, face = amount * (1 + net / 100) ** years;
  return { net, face, real: face / (1 + rate / 100) ** years };
}
/** 2つの時点の値段から、1年あたりの上がり方（%）。 */
export function yearly(before, after, years) { if (!(before > 0 && after > 0)) throw new Error('値段は0より大きい数で入れてください'); if (!(years >= 0.1 && years <= 100)) throw new Error('年数は0.1〜100年で入れてください'); const r = ((after / before) ** (1 / years) - 1) * 100; if (!(r < 1e6)) throw new Error('値段の差が大きすぎます。2つの値段を確かめてください'); return r; }
/** 価値が半分になるまでの年数。 */
export const half = (rate) => Math.log(2) / Math.log1p(rate / 100);
