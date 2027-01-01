// 領収書の内訳と収入印紙。DOM に触らない純粋関数。
// 出典（2026年12月確認）: 国税庁 No.6625（適格請求書等の記載事項）、No.6498（登録番号は T＋13桁）、No.7105（受取書の印紙税）、
// No.7124（消費税額を区分して書いてあれば、印紙税の記載金額に含めない。免税事業者は含める）
import { foodRateOn, fromIncluded } from './shohizei.js';
import { inshi } from './inshi.js';
import { readKingaku } from './gensenhyo.js';
/** 金額の欄を読む。「33,000円」「¥1,100-」「金3,300円也（税込）」「3万3000」など。空欄は0、読めない形は NaN。 */
export function readAmount(text) {
  const t = String(text).normalize('NFKC').replace(/\s/g, '')
    .replace(/\(?税込み?\)?/g, '').replace(/^金/, '').replace(/(也|\.?[-−‐–—―ー])+$/, '');
  const v = readKingaku(t);
  return v === null ? 0 : v;
}
/**
 * std は10%の税込額、food は食品（お酒・外食を除く）の税込額、date は日付（YYYY-MM-DD）。
 * showTax は消費税額を分けて書くか（課税事業者だけ）。business は営業の領収書か（営業でなければ印紙税は非課税）。
 */
export function receipt({ std = 0, food = 0, date, showTax = true, business = true }) {
  for (const v of [std, food]) if (!Number.isInteger(v) || v < 0 || v > 1e10) throw new Error('金額は0以上の整数で入れてください');
  const total = std + food; if (!total) throw new Error('金額を入れてください');
  const lines = [[10, std], [foodRateOn(date), food]].filter(([, v]) => v).map(([rate, v]) => ({ rate, food: rate !== 10, ...fromIncluded(v, rate) }));
  const tax = lines.reduce((a, l) => a + l.tax, 0), base = showTax ? total - tax : total;
  return { total, tax, lines, base, stamp: business ? inshi({ doc: 'receipt', amount: base }).tax : 0 };
}
/** 登録番号。空なら空のまま。T と13桁の数字でなければエラー。 */
export function regNo(s) {
  const t = String(s).normalize('NFKC').toUpperCase().replace(/[\s-]/g, ''); if (!t) return '';
  if (!/^T\d{13}$/.test(t)) throw new Error('登録番号は、Tと13桁の数字で入れてください');
  return t;
}
