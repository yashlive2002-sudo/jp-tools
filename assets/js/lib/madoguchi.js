// 医療費の窓口負担割合（1割・2割・3割）の目安。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 厚生労働省「医療費の一部負担（自己負担）割合について」「後期高齢者の医療費の窓口負担割合の見直しについて」
/** 75歳以上。kazei は世帯の75歳以上の人でいちばん多い課税所得（住民税）、nenkin は「年金収入＋その他の合計所得」の合計、shunyu は収入の合計。
 * base は「賦課のもととなる所得金額」（所得 − 43万円）の世帯の合計。わからなければ null。昭和20年1月2日以後に生まれた人がいる世帯は、210万円以下なら3割にならない（中野区のページで確認）。 */
export function over75({ people = 1, kazei, nenkin, shunyu, base = null }) {
  for (const v of [kazei, nenkin, shunyu]) if (!Number.isFinite(v) || v < 0) throw new Error('金額は0円以上で入れてください');
  if (base !== null && (!Number.isFinite(base) || base < 0)) throw new Error('金額は0円以上で入れてください');
  const many = people > 1;
  if (kazei >= 1450000 && shunyu >= (many ? 5200000 : 3830000) && !(base !== null && base <= 2100000)) return { rate: 3, why: '課税所得が145万円以上で、収入も基準以上です' };
  if (kazei >= 280000 && nenkin >= (many ? 3200000 : 2000000)) return { rate: 2, why: '課税所得が28万円以上で、年金収入などの合計も基準以上です' };
  return { rate: 1, why: kazei < 280000 ? '課税所得が28万円未満です' : '年金収入などの合計が基準より少ないためです' };
}
/** 年齢だけで決まる割合。70〜74歳は現役並みなら3割、そうでなければ2割。 */
export const byAge = (group) => ({ child: 2, adult: 3, senior: 2 })[group];
/** 窓口で払う額（10円未満は四捨五入。月の上限を考えない額）。 */
export const pay = (total, rate) => { if (!Number.isFinite(total) || total < 0 || total > 1e9) throw new Error('医療費は0円以上で入れてください'); return Math.round((total * rate) / 100) * 10; };
