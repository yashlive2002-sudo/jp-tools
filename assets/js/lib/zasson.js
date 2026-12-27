// 雑損控除と、災害減免法による所得税の軽減・免除。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認。令和8年4月1日現在法令等）：国税庁 No.1110（雑損控除）、No.1902（災害減免法）。
import { incomeTax } from './shotokuzei.js';

const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e12) throw new Error(`${name}は0円以上で入れてください`); return Math.floor(v); };

/**
 * 雑損控除の額。cause は 'saigai'（災害・害虫など）か 'tonan'（盗難・横領）。
 * loss は損害を受けた直前の時価で計算した損害額、expense は関連する支出、insurance は保険金など、income は総所得金額等。
 */
export function zassonKojo({ cause = 'saigai', loss, expense = 0, insurance = 0, income }) {
  if (cause !== 'saigai' && cause !== 'tonan') throw new Error('損害の原因を選んでください');
  const l = yen(loss, '損害額'), e = yen(expense, '支出した金額'), h = yen(insurance, '保険金などの額'), inc = yen(income, '所得金額');
  if (l + e === 0) throw new Error('損害額か、支出した金額を入れてください');
  const net = Math.max(0, l + e - h);
  // 保険金は損害額から先に引き、余った分を支出から引く。(2)は災害のときの取壊し・除去などの支出だけ
  const rest = cause === 'saigai' ? Math.max(0, e - Math.max(0, h - l)) : 0;
  const a = Math.max(0, net - Math.floor(inc / 10)), b = Math.max(0, rest - 50000);
  const kojo = Math.max(a, b);
  return { net, rest, a, b, kojo, by: kojo === 0 ? null : b > a ? 'b' : 'a', used: Math.min(kojo, inc), carry: Math.max(0, kojo - inc) };
}

/** 災害減免法で減る割合。所得が1,000万円を超えると使えない（0）。 */
export const genmenRate = (income) => (income <= 5000000 ? 1 : income <= 7500000 ? 0.5 : income <= 10000000 ? 0.25 : 0);

/**
 * 今年分の所得税がいくら減るか。kojoOther は雑損控除のほかの所得控除の合計（基礎控除も入れる）。
 * half は「住宅や家財の損害が価額の2分の1以上」（災害減免法の条件）。
 */
export function zasson({ kojoOther, half = false, ...o }) {
  const r = zassonKojo(o), other = yen(kojoOther, '所得控除の合計'), inc = Math.floor(o.income);
  const before = incomeTax(Math.max(0, inc - other)), after = incomeTax(Math.max(0, inc - other - r.kojo));
  let genmen = null;
  if (half && (o.cause ?? 'saigai') === 'saigai' && genmenRate(inc) > 0) {
    const base = before.base - Math.floor(before.base * genmenRate(inc));
    const tax = Math.floor((base + Math.floor((base * 21) / 1000)) / 100) * 100;
    genmen = { rate: genmenRate(inc), tax, saved: before.total - tax };
  }
  // 住民税の所得割は10%。引けるのは、課税される所得の分まで（住民税は控除が少ないので、実際はもう少し多いことがある）
  const jumin = Math.floor(Math.min(r.kojo, Math.max(0, inc - other)) / 10);
  return { ...r, before: before.total, after: after.total, saved: before.total - after.total, jumin, genmen };
}
