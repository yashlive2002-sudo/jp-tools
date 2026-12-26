// 児童扶養手当（2026年4月分から）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：西宮市「児童扶養手当」（額・計算式・限度額）、中野区「児童扶養手当」「各所得限度額表」（所得の計算と控除）。
// 所得は2025年分（2026年11月分〜2027年10月分の手当に使う）。
import { kyuyoR7 } from './kokuho.js';

export const FULL = [48050, 11350];
export const PART = [48040, 11340];
export const RATE = [264029, 40719]; // 1,000万分の1
/** 全部支給・一部支給・同居の家族の限度額（扶養0人）。1人ふえるごとに38万円。 */
export const LIMITS = { full: 690000, part: 2080000, family: 2360000, per: 380000 };
/** 一律に引く8万円と、給与・年金の所得から引く10万円。 */
const YEN = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e8) throw new Error(`${name}を確かめてください`); return Math.floor(v); };
export const shotokuOf = ({ salary = 0, other = 0, support = 0, cut = 0 }) => Math.max(0, Math.max(0, kyuyoR7(YEN(salary, '給与の年収')) - 100000) + YEN(other, 'ほかの所得') + Math.round(YEN(support, '養育費') * 0.8) - 80000 - YEN(cut, '控除の額'));
const cutBy = (over, i) => Math.round((over * RATE[i]) / 1e8) * 10; // 10円未満を四捨五入

/** 所得が over（全部支給の限度額を超えた分。0以上）のときの一部支給の月額。 */
export const partial = (over, kids) => PART[0] - cutBy(over, 0) + (kids - 1) * (PART[1] - cutBy(over, 1));

/** people は税の扶養の人数、student は16〜22歳（特定扶養）の人数、family は同居の親や兄弟姉妹のうち所得が多い人 { salary, people }。 */
export function jifu({ kids, people = kids, student = 0, salary = 0, other = 0, support = 0, cut = 0, family = null }) {
  if (!Number.isInteger(kids) || kids < 1 || kids > 10) throw new Error('子どもの人数は1〜10人で入れてください');
  for (const v of [people, student, family?.people ?? 0]) if (!Number.isInteger(v) || v < 0 || v > 15) throw new Error('扶養の人数を確かめてください');
  if (student > people) throw new Error('16〜22歳の人数は、扶養の人数までで入れてください');
  const shotoku = shotokuOf({ salary, other, support, cut }), add = LIMITS.per * people + 150000 * student;
  const full = LIMITS.full + add, part = LIMITS.part + add;
  const fam = family ? { shotoku: shotokuOf({ salary: family.salary }), limit: LIMITS.family + LIMITS.per * family.people } : null;
  const stopped = Boolean(fam && fam.shotoku >= fam.limit);
  const kind = stopped || shotoku >= part ? 'none' : shotoku >= full ? 'part' : 'full';
  const month = kind === 'none' ? 0 : kind === 'full' ? FULL[0] + FULL[1] * (kids - 1) : partial(shotoku - full, kids);
  return { kind, month, year: month * 12, pay: month * 2, shotoku, full, part, stopped };
}

/** 給与だけの人で、kind の支給が続くいちばん高い年収（1,000円単位）。 */
export function salaryLimit(kids, kind) {
  let lo = 0, hi = 20000;
  while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2), k = jifu({ kids, salary: m * 1000 }).kind; if (kind === 'full' ? k === 'full' : k !== 'none') lo = m; else hi = m; }
  return lo * 1000;
}
