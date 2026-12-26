// 児童手当（2024年10月分からの制度）。DOM に触らない純粋関数。金額は円。月は「年×12＋月−1」の通し番号で扱う。
// 出典（2026年12月に確認）：西宮市「児童手当」（3歳の誕生月まで15,000円、翌月分から10,000円、第3子以降30,000円、第3子の数え方、支給日の月）、
// 中野区「児童手当の制度改正(令和6年10月分以降)」（18歳年度末まで支給、22歳年度末までの子を数える例）。
import { elementaryEntryYear } from './dates.js';

export const ym = (y, m) => y * 12 + m - 1;
export const toYm = (i) => ({ y: Math.floor(i / 12), m: (i % 12) + 1 });
/** 制度が今の形になった最初の月。これより前の額は計算しない。 */
export const START = ym(2024, 10);

/** 1人の子の節目。first は最初にもらう月（生まれた月の翌月）、young は15,000円の最後の月、last は18歳の年度末、count は22歳の年度末。 */
export function childSpan(birth) {
  const d = new Date(birth), b = ym(d.getUTCFullYear(), d.getUTCMonth() + 1), e = elementaryEntryYear(birth);
  return { first: b + 1, young: b + 36, last: ym(e + 12, 3), count: ym(e + 16, 3) };
}

/** ある月の、子ごとの額。kids: [{ birth, care }]（care: 18歳の年度末を過ぎたあとも生活費を負担しているか） */
export function monthAmounts(kids, month) {
  let rank = 0;
  return kids.map((k, i) => ({ ...k, i, ...childSpan(k.birth) })).sort((a, b) => a.birth - b.birth || a.i - b.i).map((k) => {
    const counted = month >= k.first && (month <= k.last || (k.care !== false && month <= k.count));
    if (counted) rank += 1;
    const paid = month >= k.first && month <= k.last;
    return { i: k.i, rank: counted ? rank : 0, amount: !paid ? 0 : rank >= 3 ? 30000 : month <= k.young ? 15000 : 10000 };
  }).sort((a, b) => a.i - b.i);
}

/** from の月分から終わりまで。total は合計、each は子ごとの合計、steps は月額が変わる節目、end は最後の月。 */
export function jido({ kids, from }) {
  if (!kids.length || kids.length > 10) throw new Error('子どもの人数は1〜10人で入れてください');
  if (kids.some((k) => !Number.isFinite(k.birth))) throw new Error('生年月日を入れてください');
  if (!Number.isInteger(from) || from < START) throw new Error('2024年10月分から後の月を選んでください');
  const spans = kids.map((k) => childSpan(k.birth)), end = Math.max(...spans.map((s) => s.last)), begin = Math.max(from, Math.min(...spans.map((s) => s.first)));
  if (begin - from > 120 || end - from > 480) throw new Error('生年月日を確かめてください');
  const each = kids.map(() => 0), steps = [];
  let total = 0;
  for (let m = begin; m <= end; m++) {
    const a = monthAmounts(kids, m), sum = a.reduce((s, x) => s + x.amount, 0);
    a.forEach((x) => { each[x.i] += x.amount; }); total += sum;
    const key = a.map((x) => x.amount).join();
    if (!steps.length || steps.at(-1).key !== key) steps.push({ from: m, to: m, sum, amounts: a.map((x) => x.amount), key }); else steps.at(-1).to = m;
  }
  return { total, each, steps, begin, end: total ? end : null, now: monthAmounts(kids, from).reduce((s, x) => s + x.amount, 0) };
}
