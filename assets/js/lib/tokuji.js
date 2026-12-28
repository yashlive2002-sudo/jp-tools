// 特別児童扶養手当・特別障害者手当・障害児福祉手当の額と、所得制限の目安。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）: 厚生労働省「特別児童扶養手当について」「特別障害者手当について」「障害児福祉手当について」（額は令和8年4月から、所得の表は令和8年8月以降）、
// 西宮市「特別児童扶養手当」、中野区「各所得限度額表」「特別障害者手当」（所得の計算・加算）。2025年の所得を、2026年8月分〜2027年7月分に使う。
import { kyuyoR7 } from './kokuho.js';

export const AMOUNT = { grade1: 58450, grade2: 38930, tokusho: 30450, shoji: 16560 };
/** 所得の限度額（扶養0人）と、1人ふえるごとの額。家族は1人目だけ249,000円。 */
export const LIMITS = { parent: 4596000, person: 3758000, per: 380000, family: 6287000, family1: 249000, familyPer: 213000, teen: 250000, elder: 100000 };
const int = (v, lo, hi, name) => { if (!Number.isInteger(v) || v < lo || v > hi) throw new Error(`${name}は${lo.toLocaleString('ja-JP')}〜${hi.toLocaleString('ja-JP')}の整数で入れてください`); };

export const selfLimit = (kind, people, teen = 0, elder = 0) => (kind === 'tokuji' ? LIMITS.parent : LIMITS.person) + LIMITS.per * people + LIMITS.teen * teen + LIMITS.elder * elder;
export const familyLimit = (people) => LIMITS.family + (people ? LIMITS.family1 + LIMITS.familyPer * (people - 1) : 0);
/** 給与の年収から所得へ。10万円を引き、特別児童扶養手当では社会保険料相当の8万円も引く。 */
export const fromSalary = (salary, kind, cut = 0) => Math.max(0, Math.max(0, kyuyoR7(salary) - 100000) - (kind === 'tokuji' ? 80000 : 0) - cut);

/** kind: tokuji=特別児童扶養手当 / tokusho=特別障害者手当 / shoji=障害児福祉手当。
 * tokuji は salary（受け取る親の給与の年収）、ほかは shotoku（障害のある本人の所得。特別障害者手当では障害年金なども足す）を使う。 */
export function teate({ kind, grade1 = 0, grade2 = 0, salary = 0, cut = 0, shotoku = 0, people = 0, teen = 0, elder = 0, famSalary = 0, famPeople = 0 }) {
  if (!['tokuji', 'tokusho', 'shoji'].includes(kind)) throw new Error('手当の種類を選んでください');
  int(people, 0, 15, '扶養の人数'); int(teen, 0, 15, '16〜22歳の人数'); int(elder, 0, 15, '70歳以上の人数'); int(famPeople, 0, 15, '家族の扶養の人数');
  for (const [v, n] of [[salary, '年収'], [cut, '控除の合計'], [shotoku, '本人の所得'], [famSalary, '家族の年収']]) int(v, 0, 1e9, n);
  if (teen + elder > people) throw new Error('16〜22歳と70歳以上の人数は、合わせて扶養の人数までで入れてください');
  if (kind === 'tokuji') { int(grade1, 0, 10, '1級の子の人数'); int(grade2, 0, 10, '2級の子の人数'); if (grade1 + grade2 === 0) throw new Error('1級か2級の子の人数を入れてください'); }
  const self = kind === 'tokuji' ? fromSalary(salary, kind, cut) : Math.max(0, shotoku - cut), limit = selfLimit(kind, people, teen, elder);
  const family = fromSalary(famSalary, kind), famLimit = familyLimit(famPeople);
  // 特別児童扶養手当は限度額「以上」で止まる。ほかの2つは、本人が「超えるとき」、家族は「以上」
  const selfOver = kind === 'tokuji' ? self >= limit : self > limit, famOver = family >= famLimit;
  const full = kind === 'tokuji' ? AMOUNT.grade1 * grade1 + AMOUNT.grade2 * grade2 : AMOUNT[kind];
  return { ok: !selfOver && !famOver, selfOver, famOver, self, limit, family, famLimit, month: selfOver || famOver ? 0 : full, full };
}
/** 給与だけの人が、限度額に届かずに受け取れるいちばん高い年収（1,000円単位）。 */
export function salaryMax(limit, kind) {
  let lo = 0, hi = 30000;
  while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (fromSalary(m * 1000, kind) < limit) lo = m; else hi = m; }
  return lo * 1000;
}
