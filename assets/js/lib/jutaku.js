// 住宅ローン控除（住宅借入金等特別控除）の目安。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）: 国税庁 No.1211-1（新築等）、No.1211-2（買取再販）、No.1211-3（中古住宅）、No.1211-4（増改築）。居住年は2022〜2030年。
// 各年の控除額 ＝ 年末残高（取得対価が少なければその額。限度額まで）× 0.7%、100円未満切り捨て。
// 住民税から引ける額の上限は、国税庁のページに載っていないため計算に入れない。
import { schedule } from './loan.js';

export const KINDS = { nintei: '認定住宅（長期優良・低炭素）', zeh: 'ZEH水準省エネ住宅', shoene: '省エネ基準適合住宅', other: 'そのほかの住宅' };
const MAN = 10000;

/** 借入限度額と控除期間。young は特例対象個人（子育て世帯・若者夫婦）、small は床面積40〜50㎡、early は建築確認などの期限に間に合っている住宅。 */
export function limits({ house, kind, year, young = false, small = false, early = false }) {
  if (!Number.isInteger(year) || year < 2022 || year > 2030) throw new Error('住み始める年は2022〜2030年で選んでください');
  if (!(kind in KINDS)) throw new Error('住宅の種類を選んでください');
  const r = (limit, years) => ({ limit: limit * MAN, years });
  if (house === 'zokai') return r(2000, 10); // 増改築は、家の性能や年によらない
  if (house === 'used') {
    if (year <= 2025) return r(kind === 'other' ? 2000 : 3000, 10);
    const up = young && !small;
    return { nintei: r(up ? 4500 : 3500, 13), zeh: r(up ? 4500 : 3500, 13), shoene: r(up ? 3000 : 2000, 13), other: r(2000, 10) }[kind];
  }
  if (year <= 2023) return r({ nintei: 5000, zeh: 4500, shoene: 4000, other: 3000 }[kind], 13);
  // 2026年以後に40〜50㎡の住宅に住み始めた場合は、上乗せの対象外
  const up = young && !(small && year >= 2026);
  if (kind === 'nintei') return r(up ? 5000 : 4500, 13);
  if (kind === 'zeh') return r(up ? 4500 : 3500, 13);
  if (kind === 'shoene' && year <= 2025) return r(up ? 4000 : 3000, 13);
  if (kind === 'shoene' && (year <= 2027 || house === 'kaitori')) return r(up ? 3000 : 2000, 13);
  return early || house === 'kaitori' ? r(2000, 10) : r(0, 0);
}

/** その年の控除額（所得税額で頭打ちにする前）。 */
export const credit = (balance, limit, price = Infinity) => Math.floor((Math.min(balance, limit, price) * 7) / 1000 / 100) * 100;

/**
 * 年ごとの控除額。元利均等・ボーナス払いなし。借りた翌月から返済が始まるとみなす。
 * @param {number} p.month 住み始める（借りる）月
 * @param {number} [p.price] 住宅の取得対価。省略したら残高だけで計算
 * @param {number} [p.tax] 1年の所得税額。入れると、所得税から引ける額を出す
 */
export function jutaku({ principal, rate, years, month = 1, price = Infinity, tax, ...house }) {
  if (!Number.isInteger(principal) || principal < 1000000 || principal > 1e9) throw new Error('借入額は100万円〜10億円で入れてください');
  if (!Number.isFinite(rate) || rate < 0 || rate > 10) throw new Error('金利は0〜10%で入れてください');
  if (!Number.isInteger(years) || years < 10 || years > 50) throw new Error('返済期間は10〜50年で入れてください（10年未満のローンは控除の対象外です）');
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error('住み始める月は1〜12で入れてください');
  if (!(price > 0)) throw new Error('住宅の価格は0より大きい数で入れてください');
  if (tax !== undefined && (!Number.isFinite(tax) || tax < 0)) throw new Error('所得税は0円以上で入れてください');
  const lim = limits(house);
  // 1か月ごとの残高を年末で拾う
  const milli = Math.round(rate * 1000), n = years * 12, pay = schedule(principal, rate, n).first;
  const rows = [];
  let balance = principal;
  for (let k = 0; k < lim.years; k++) {
    for (let i = 0; i < (k === 0 ? 12 - month : 12) && balance > 0; i++) balance = Math.max(0, balance - (pay - Math.floor((balance * milli) / 1200000)));
    const c = credit(balance, lim.limit, price);
    rows.push({ year: house.year + k, balance, credit: c, used: tax === undefined ? c : Math.min(c, tax) });
  }
  const sum = (key) => rows.reduce((a, r) => a + r[key], 0);
  return { ...lim, max: credit(Infinity, lim.limit), rows, total: sum('credit'), used: sum('used') };
}
