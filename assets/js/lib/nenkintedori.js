// 65歳以上で年金だけの人の手取り（年金 − 介護保険料 − 医療の保険料 − 税金）。DOM に触らない純粋関数。金額は円。
// 介護保険料・国民健康保険料・後期高齢者医療・所得税・住民税は、それぞれのファイルの計算（2026年度・2026年分）を組み合わせる。毎年同じ年金額として計算する。
import { kaigohoken, CITIES as KAIGO } from './kaigohoken.js';
import { kokuho, CITIES as KOKUHO } from './kokuho.js';
import { kouki, PREFS } from './kouki.js';
import { nenkinTax, nenkinShotoku } from './shotokuzei.js';

export const PREF_OF = { nakano: 'tokyo', nishinomiya: 'hyogo' };

/** pension は本人（世帯主）、spouse は配偶者の年金（1人暮らしは null）。age は 'young'（65〜74歳）か 'old'（75歳以上）で、夫婦は同じ年代。spouse70 は配偶者が70歳以上か。 */
export function nenkinTedori({ pension, spouse = null, age = 'young', spouse70 = false, me70 = false, city = 'nakano' }) {
  const pens = spouse === null ? [pension] : [pension, spouse];
  for (const v of pens) if (!Number.isFinite(v) || v < 0 || v > 2e7) throw new Error('年金の額は、0円以上2,000万円以下で入れてください');
  const income = pens.map((v) => nenkinShotoku(v, true));
  // 年金が多い人が、少ない人を扶養する
  const top = pens.length === 2 && pens[1] > pens[0] ? 1 : 0, low = pens.length === 2 ? 1 - top : -1;
  // 介護保険料（2025年の所得で決まる。扶養の基準は58万円以下）
  const kaigoArg = (i) => ({ pension: pens[i], people: i === top && low >= 0 && income[low] <= 580000 ? 1 : 0, city: KAIGO[city] });
  const taxed = pens.map((_, i) => kaigohoken(kaigoArg(i)).taxed);
  const kaigo = pens.map((_, i) => kaigohoken({ ...kaigoArg(i), familyTaxed: taxed.some((t, j) => t && j !== i) }));
  const iryo = age === 'old'
    ? pens.map((v, i) => kouki({ me: { pension: v }, spouse: pens.length === 2 ? { pension: pens[1 - i] } : null, rates: PREFS[PREF_OF[city]] }).total)
    : pens.map((_, i) => (i === 0 ? kokuho({ people: pens.map((v) => ({ age: 'senior', pension: v })), rates: KOKUHO[city] }).year : 0)); // 国保は世帯主がまとめて払う
  const people = pens.map((v, i) => {
    const shakai = kaigo[i].year + iryo[i], s = low >= 0 ? income[low] : 0;
    const oldLow = age === 'old' || (low === 1 ? spouse70 : me70);
    const spouseArg = i === top && low >= 0 ? (s <= 620000 ? (oldLow ? 'old' : true) : { tokubetsu: s }) : false;
    const t = nenkinTax({ income: v, shakai, spouse: spouseArg });
    return { pension: v, kaigo: kaigo[i].year, stage: kaigo[i].stage, iryo: iryo[i], tax: t.tax, jumin: t.jumin, net: v - shakai - t.tax - t.jumin };
  });
  const sum = (k) => people.reduce((a, p) => a + p[k], 0);
  return { people, pension: sum('pension'), kaigo: sum('kaigo'), iryo: sum('iryo'), tax: sum('tax'), jumin: sum('jumin'), net: sum('net') };
}
