// 高年齢雇用継続給付（60〜65歳未満で給料が下がった人の給付金）。DOM に触らない純粋関数。
// 出典（2026年12月に確認）: 厚労省「高年齢雇用継続給付の内容及び支給申請手続について」（令和8年8月版 PL080801保05）https://www.mhlw.go.jp/content/11600000/001741882.pdf
/** 令和9年7月31日までの額。毎年8月1日に変わる。base: 60歳時点の賃金月額の上限・下限、limit: 支給限度額、min: この額以下なら支給なし。 */
export const LIMITS = { max: 522000, low: 96090, limit: 397369, min: 2562 };
/** 率の区分。new: 令和7年4月1日以後に条件を満たした人、old: 令和7年3月31日以前の人。支給率は (b − a×低下率) ÷ c × 100 ÷ 低下率。 */
export const RATES = { new: { flat: 64, top: 1000, a: 64, b: 4800, c: 110 }, old: { flat: 61, top: 1500, a: 183, b: 13725, c: 280 } };

const round2 = (v) => Math.round(v * 100 + 1e-7) / 100;
/** 低下率（%）から支給率（%。小数第3位を四捨五入）。 */
export function rate(x, kind = 'new') {
  const r = RATES[kind];
  if (x >= 75) return 0;
  return x <= r.flat ? r.top / 100 : round2(((r.b - r.a * x) / r.c) * (100 / x));
}

/** before: 60歳になる前6か月の平均の月給、now: 今の月給。 */
export function keizoku({ before, now, kind = 'new' }) {
  if (!(before > 0 && before <= 1e8)) throw new Error('60歳までの月給を1円以上、1億円以下で入れてください');
  if (!(now >= 0 && now <= 1e8)) throw new Error('今の月給は0円以上、1億円以下で入れてください');
  const base = Math.min(LIMITS.max, Math.max(LIMITS.low, before)), x = round2((now / base) * 100), y = rate(x, kind);
  let pay = Math.floor((now * Math.round(y * 100)) / 10000), why = '';
  if (now >= LIMITS.limit) { pay = 0; why = 'limit'; }
  else if (y === 0) { pay = 0; why = 'rate'; }
  else if (now + pay > LIMITS.limit) { pay = LIMITS.limit - now; why = 'cut'; }
  if (pay <= LIMITS.min && why !== 'limit' && why !== 'rate') { pay = 0; why = 'min'; }
  return { base, capped: before > LIMITS.max, x, y, pay, why, total: now + pay };
}
