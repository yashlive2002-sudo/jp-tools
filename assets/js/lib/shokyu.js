// 昇給の計算。DOM に触らない純粋関数。金額は円、率は%。
import { calcNenshu } from './nenshu.js';

const check = (v, min, max, name) => { if (!Number.isFinite(v) || v < min || v > max) throw new Error(`${name}は${min.toLocaleString('ja-JP')}〜${max.toLocaleString('ja-JP')}で入れてください`); return v; };

/** 今の月給と、率・額・新しい月給のどれか1つから、残りを出す。 */
export function raise({ now, rate, amount, next }) {
  check(now, 1, 1e8, '今の月給');
  // 1.1倍などの誤差で1円ずれないように、小数第6位で丸めてから切り捨てる
  const n = next !== undefined ? check(next, 1, 1e8, '昇給後の月給')
    : amount !== undefined ? now + check(amount, -now + 1, 1e8, '昇給額')
    : Math.floor(Number(((now * (100 + check(rate, -99, 1000, '昇給率'))) / 100).toFixed(6)));
  return { now, next: n, amount: n - now, rate: ((n - now) / now) * 100 };
}

/** 年間の額面と手取りの差。bonusMonths は賞与が月給の何か月分か（年間。前後で同じ月数とする）。 */
export function yearly({ now, next, bonusMonths = 0, pref, age, times = 2 }) {
  check(bonusMonths, 0, 12, '賞与の月数');
  const one = (pay) => {
    const bonus = Math.floor(pay * bonusMonths), income = Math.floor(pay) * 12 + bonus;
    if (income < 1000000 || income > 20000000) return { income, net: null };
    const r = calcNenshu({ income, bonus, times, pref, age });
    return { income, net: r.tedori, shakai: r.shakai, zei: r.tax + r.jumin.total };
  };
  const a = one(now), b = one(next);
  return { before: a, after: b, gross: b.income - a.income, net: a.net === null || b.net === null ? null : b.net - a.net };
}

/** 同じ率で毎年昇給したときの、n年後の月給。 */
export const after = (now, rate, years) => Math.floor(Number((now * (1 + rate / 100) ** years).toFixed(6)));

/** 物価の上昇を引いた、実質の昇給率（%）。 */
export const real = (rate, price) => ((1 + rate / 100) / (1 + check(price, -50, 100, '物価の上昇率') / 100) - 1) * 100;
