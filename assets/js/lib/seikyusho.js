// 見積書・請求書・納品書の合計。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月確認）: 国税庁 No.6625（適格請求書等の記載事項）、No.2792（消費税を分けて書いた請求書は、報酬の額だけを源泉徴収の対象にしてよい）
import { fromExcluded, fromIncluded, divRound } from './shohizei.js';
import { withholding } from './gensen.js';
/** 1行の金額。数量は小数第3位まで、単価は1円きざみ（値引きはマイナス）。1円未満は切り捨て。 */
export function lineAmount(qty, price) {
  if (!(qty >= 0 && qty <= 1e6) || Math.abs(qty * 1000 - Math.round(qty * 1000)) > 1e-6) throw new Error('数量は0〜100万で、小数第3位までにしてください');
  if (!Number.isInteger(price) || Math.abs(price) > 1e9) throw new Error('単価は整数で入れてください（値引きはマイナス）');
  const v = divRound(Math.round(qty * 1000) * Math.abs(price), 1000); return price < 0 ? -v || 0 : v;
}
/**
 * lines: [{ name, qty, price, food }]。mode: 'excl'（税抜で入れる）/ 'incl'（税込）/ 'none'（消費税を書かない）。
 * 消費税は明細ごとではなく、税率ごとの合計から1回だけ計算する。withhold なら源泉徴収（10.21%・100万円超は20.42%）を引く。
 */
export function bill({ lines, mode = 'excl', foodRate = 8, withhold = false, round = 'floor' }) {
  const items = lines.map((l) => ({ ...l, amount: lineAmount(l.qty, l.price) }));
  if (!items.length) throw new Error('品名と金額を入れてください');
  const sum = (f) => items.filter((l) => !!l.food === f).reduce((a, l) => a + l.amount, 0), groups = [];
  if (mode === 'none') { const v = items.reduce((a, l) => a + l.amount, 0); if (v < 0) throw new Error('値引きが大きすぎて、合計がマイナスになっています'); groups.push({ rate: 0, excl: v, tax: 0, incl: v }); }
  else for (const f of [false, true]) {
    if (!items.some((l) => !!l.food === f)) continue;
    const v = sum(f), rate = f ? foodRate : 10; if (v < 0) throw new Error(`値引きが大きすぎて、${rate}%の合計がマイナスになっています`);
    groups.push({ rate, food: f, ...(mode === 'incl' ? fromIncluded : fromExcluded)(v, rate, round) });
  }
  const t = (k) => groups.reduce((a, g) => a + g[k], 0), excl = t('excl'), incl = t('incl'), withheld = withhold ? withholding(excl) : 0;
  return { items, groups, excl, tax: t('tax'), incl, withheld, pay: incl - withheld };
}
