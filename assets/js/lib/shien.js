// 年金生活者支援給付金（老齢・補足的老齢・障害・遺族）の額と、対象になるかの目安。DOM に触らない純粋関数。金額は円（月額）。
// 出典（2026年12月に確認。令和8年10月1日更新のページ）: 日本年金機構「老齢（補足的老齢）年金生活者支援給付金の概要」「障害…」「遺族…」、年金Q&A「金額はいくらですか」
import { parseISODate } from './dates.js';

export const BASE = 5620, SHOGAI_1 = 7025;
/** 昭和31年4月2日以後（after）と4月1日以前（before）に生まれた人の、所得の基準と免除期間に掛ける額。 */
export const RULES = {
  after: { full: 826500, max: 926500, exempt: 11768, quarter: 5884 },
  before: { full: 824100, max: 924100, exempt: 11734, quarter: 5867 },
};
export const LIMIT = 4918000, FUYO = { general: 380000, elder: 480000, teen: 630000 };

const int = (v, lo, hi, name) => { if (!Number.isInteger(v) || v < lo || v > hi) throw new Error(`${name}は${lo.toLocaleString('ja-JP')}〜${hi.toLocaleString('ja-JP')}の整数で入れてください`); };
export const ruleOf = (born) => (born >= '1956-04-02' ? 'after' : 'before');
/** 計算の分母になる月数。昭和16年4月1日以前に生まれた人は、1年ごとに12か月ずつ短い（最短180か月）。 */
export function fullMonths(born) {
  const start = Number(born.slice(0, 4)) - (born.slice(5) >= '04-02' ? 0 : 1);
  return Math.max(180, Math.min(480, 480 - 12 * (1941 - start)));
}
/** 端数は50銭未満切り捨て、50銭以上切り上げ。整数どうしの割り算で行い、小数の誤差を避ける。 */
const div = (a, b) => Math.floor((2 * a + b) / (2 * b));

/** paid=納付した月数、exempt=全額・4分の3・半額の免除の月数、quarter=4分の1免除の月数、pension=前年の年金の収入（遺族・障害年金は除く）、other=ほかの所得。 */
export function rourei({ born, paid, exempt = 0, quarter = 0, pension, other = 0, hikazei = true }) {
  if (!parseISODate(born) || born < '1900-01-01') throw new Error('生年月日を入れてください');
  const total = fullMonths(born);
  int(paid, 0, 480, '保険料を納めた月数'); int(exempt, 0, 480, '免除の月数'); int(quarter, 0, 480, '4分の1免除の月数');
  int(pension, 0, 1e8, '年金の収入'); int(other, 0, 1e9, 'ほかの所得');
  if (paid + exempt + quarter > total) throw new Error(`納めた月数と免除の月数は、合わせて${total}か月までで入れてください`);
  const r = RULES[ruleOf(born)], income = pension + other;
  const out = { kind: 'none', monthly: 0, paidPart: 0, exemptPart: 0, income, rule: r, total, reason: '' };
  if (!hikazei) return { ...out, reason: '世帯に住民税がかかる人が1人でもいると、対象になりません' };
  if (income > r.max) return { ...out, reason: `前の年の年金とほかの所得の合計が、${r.max.toLocaleString('ja-JP')}円を超えています` };
  if (income > r.full) { const monthly = div(BASE * paid * (r.max - income), total * 100000); return { ...out, kind: 'hosoku', monthly, paidPart: monthly, rate: (r.max - income) / 100000 }; }
  const paidPart = div(BASE * paid, total), exemptPart = div(r.exempt * exempt + r.quarter * quarter, total);
  return { ...out, kind: 'rourei', monthly: paidPart + exemptPart, paidPart, exemptPart };
}
/** 障害・遺族。shotoku=前年の所得（障害年金・遺族年金は除く）、kids=遺族基礎年金を受け取る子の数（配偶者が受け取るときは1）。 */
export function shogaiIzoku({ type, grade = 2, kids = 1, shotoku, general = 0, elder = 0, teen = 0 }) {
  int(shotoku, 0, 1e9, '前の年の所得'); int(kids, 1, 10, '受け取る子の人数');
  for (const [v, n] of [[general, '扶養している人数'], [elder, '70歳以上の人数'], [teen, '16〜22歳の人数']]) int(v, 0, 10, n);
  const limit = LIMIT + general * FUYO.general + elder * FUYO.elder + teen * FUYO.teen;
  if (type !== 'shogai' && type !== 'izoku') throw new Error('種類を選んでください');
  const ok = shotoku <= limit;
  return { ok, limit, monthly: !ok ? 0 : type === 'shogai' ? (grade === 1 ? SHOGAI_1 : BASE) : div(BASE, kids) };
}
/** 65歳に達するのは誕生日の前日。 */
export const under65 = (born, today) => { const [y, m, d] = born.split('-').map(Number); return new Date(Date.UTC(y + 65, m - 1, d - 1)).toISOString().slice(0, 10) > today; };
