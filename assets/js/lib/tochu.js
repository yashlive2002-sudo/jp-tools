// 年の途中で退職し、年末調整を受けていない人の所得税の還付の目安（2026年分）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）: 国税庁 No.1910（中途退職で年末調整を受けていないとき）、No.2030（還付申告）、No.1130（社会保険料控除）。税額は nencho.js、毎月の天引きは tedori.js（令和8年分の源泉徴収税額表）。
import { nencho } from './nencho.js';
import { calcTedori } from './tedori.js';

/** 月給と、その年に給料を受け取った月数から、1年の給料・引かれた所得税・社会保険料の目安。ボーナスなし、東京都の協会けんぽ、40歳未満。 */
export function fromMonthly(pay, months, dependents = 0) {
  if (!Number.isFinite(pay) || pay < 50000 || pay > 1500000) throw new Error('月給は5万〜150万円で入れてください');
  if (!Number.isInteger(months) || months < 1 || months > 12) throw new Error('給料を受け取った月数は1〜12で入れてください');
  const t = calcTedori({ pay: Math.floor(pay), pref: '東京都', age: 'under40', year: 2026, dependents });
  return { income: Math.floor(pay) * months, withheld: t.shotoku * months, shakai: t.shakai * months };
}

/** jibun は退職後に自分で納めた国民年金・国民健康保険など。戻る額は、引かれた所得税までに限られる。 */
export function tochu({ income, withheld, shakai = 0, jibun = 0, other = 0, spouse = false, general = 0, student = 0 }) {
  if (!Number.isFinite(jibun) || jibun < 0) throw new Error('自分で納めた保険料は0円以上で入れてください');
  if (withheld > income) throw new Error('引かれた所得税は、給料より少ない額で入れてください');
  const r = nencho({ income, withheld, shakai: shakai + jibun, other, spouse, general, student });
  const without = nencho({ income, withheld, shakai, other, spouse, general, student });
  return { ...r, refund: Math.max(0, r.refund), short: Math.max(0, -r.refund), byJibun: Math.max(0, r.refund) - Math.max(0, without.refund) };
}

/** 還付申告ができる最後の年（その年の翌年1月1日から5年間）。 */
export const lastYear = (year) => year + 5;
