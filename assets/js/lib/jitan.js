// 時短勤務の給料と、育児時短就業給付金の目安。DOM に触らない純粋関数。金額は円（1か月）。
//
// 出典（2026年12月に原文を確認）: 厚生労働省「育児時短就業給付の内容と支給申請手続」（令和8年8月1日時点版）
//   https://www.mhlw.go.jp/content/11600000/001395102.pdf
// 金額は 2027年7月31日まで。毎年8月1日に変わる。
export const LIMITS = { wageMax: 496200, wageMin: 96090, payMax: 484121, min: 2562 };

/** 給付金。before は時短を始めたときの賃金月額（上限・下限をかける前）、now はその月に払われた賃金。 */
export function kyufu(before, now) {
  for (const v of [before, now]) if (!Number.isInteger(v) || v < 0 || v > 1e8) throw new Error('給料は0円以上で入れてください');
  const base = Math.min(LIMITS.wageMax, Math.max(LIMITS.wageMin, before)), x = Math.round((now * 10000) / base); // 賃金率（0.01%単位）
  const none = (reason) => ({ base, x, rate: 0, pay: 0, reason });
  if (now === 0) return none('賃金が払われていません');
  if (now >= base) return none(before > base ? '給料が、計算に使う上限の額より下がっていません' : '給料が下がっていません');
  if (now >= LIMITS.payMax) return none(`給料が支給限度額（${LIMITS.payMax.toLocaleString('ja-JP')}円）以上です`);
  // 支給率（0.01%単位）。90%以下は10%、90%超は 9,000÷賃金率−90 を小数第2位まで
  const rate = now * 10 <= base * 9 ? 1000 : Math.round((900000 / x - 90) * 100);
  let pay = Math.floor((now * rate) / 10000), capped = false;
  if (now + pay > LIMITS.payMax) { pay = LIMITS.payMax - now; capped = true; }
  if (pay <= LIMITS.min) return none(`計算した額が${LIMITS.min.toLocaleString('ja-JP')}円以下です`);
  return { base, x, rate, pay, capped };
}

/** 時短にしたあとの給料。basic は時間に応じて減る分、fixed は減らない手当。 */
export function jitan({ basic, fixed = 0, from, to }) {
  if (!Number.isInteger(basic) || basic <= 0 || basic > 1e7) throw new Error('今の月給を入れてください（1,000万円まで）');
  if (!Number.isInteger(fixed) || fixed < 0 || fixed > 1e7) throw new Error('減らない手当は0円以上で入れてください');
  if (!(from > 0 && from <= 12 && to > 0)) throw new Error('1日の労働時間を確認してください');
  if (to >= from) throw new Error('時短の時間は、今の時間より短くしてください');
  const before = basic + fixed, now = Math.round((basic * to) / from) + fixed;
  return { before, now, kyufu: kyufu(before, now) };
}
