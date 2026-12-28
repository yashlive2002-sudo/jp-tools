// 離婚したときの年金分割（厚生年金の報酬比例部分）の目安。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）: 日本年金機構「離婚時の年金分割」「離婚時の厚生年金の分割（3号分割制度）」「離婚時の年金分割について」（按分割合の上限50%、期限5年）。年金額の率 5.481/1000 は nenkingaku.js と同じ。
// 再評価率は入れない（今の賃金の水準での目安）。2003年3月以前の期間は、計算のしかたが違う。

export const RATE = 5.481;
/** 改正の日。これより前の離婚は2年、以後は5年。 */
export const KAISEI = '2026-04-01';

const rng = (v, lo, hi, name) => { if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`${name}は${lo}〜${hi}の数字で入れてください`); };

/**
 * high=年収の多い側、low=少ない側（どちらも結婚していた間の平均年収。円）。highYears・lowYears=結婚中に会社員だった年数。
 * type: 'goi'（合意分割。ratio は少ない側の持分の%）/ 'san'（3号分割だけ。sanYears は扶養に入っていた年数のうち2008年4月以後の分）
 */
export function bunkatsu({ high, low = 0, highYears, lowYears = 0, type = 'goi', ratio = 50, sanYears = 0 }) {
  rng(high / 10000, 0, 10000, '年収（万円）'); rng(low / 10000, 0, 10000, '年収（万円）');
  rng(highYears, 0, 54, '会社員の年数'); rng(lowYears, 0, 54, '会社員の年数');
  const yearly = (income, years) => (income / 12) * RATE / 1000 * years * 12; // 年金の年額
  const a = yearly(high, highYears), b = yearly(low, lowYears), sum = a + b;
  if (!sum) throw new Error('会社員だった年数と年収を入れてください');
  if (b > a) throw new Error('上の欄には、年収×年数の多いほうの人を入れてください');
  const share = (b / sum) * 100;
  let move;
  if (type === 'san') {
    rng(sanYears, 0, highYears, '扶養に入っていた年数');
    move = yearly(high, sanYears) / 2;
  } else {
    rng(ratio, 0, 50, '分ける割合（%）');
    if (ratio < share) throw new Error(`分ける割合は、${Math.ceil(share * 10) / 10}%〜50%で入れてください（もとの持分より減らせません）`);
    move = (sum * ratio) / 100 - b;
  }
  return { before: [Math.round(a), Math.round(b)], after: [Math.round(a - move), Math.round(b + move)], move: Math.round(move), monthly: Math.round(move / 12), share };
}

/** 離婚した日（YYYY-MM-DD）から、請求できる最後の日。翌日から起算して5年（2026年4月1日より前の離婚は2年）。 */
export function kigen(date) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date ?? ''), d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (!m || d.getUTCDate() !== +m[3] || +m[1] < 2007 || +m[1] > 2100) throw new Error('離婚した日を正しく入れてください');
  const years = date < KAISEI ? 2 : 5;
  d.setUTCDate(d.getUTCDate() + 1);
  const day = d.getUTCDate(), end = new Date(Date.UTC(d.getUTCFullYear() + years, d.getUTCMonth(), day));
  if (end.getUTCDate() === day) end.setUTCDate(day - 1); else end.setUTCDate(0); // 応当日の前日。応当日がなければ月の末日
  return { years, last: end.toISOString().slice(0, 10) };
}
