// リボ払い・分割払いの手数料。DOM に触らない純粋関数。金額は円。
// 手数料は「残高 × 年率 ÷ 12」を毎月かけ、1円未満は切り捨てる（日割りで計算する会社とは少し違う）。
import { annuity, schedule } from './loan.js';

export const METHODS = { gankin: '元金定額（毎月の額＋手数料）', ganri: '元利定額（毎月の額に手数料を含む）' };
const LIMIT = 1200;

function check(balance, rate) {
  if (!Number.isInteger(balance) || balance <= 0 || balance > 1e8) throw new Error('利用額を入れてください（1億円まで）');
  if (!Number.isFinite(rate) || rate < 0 || rate > 20) throw new Error('手数料率（年率）は0〜20%で入れてください');
}
const fee = (balance, rate) => Math.floor((balance * Math.round(rate * 1000)) / 1200000);

/** リボ払い。pay は毎月の額。途中で新しい買い物はしない前提。 */
export function ribo({ balance, rate, pay, method = 'gankin' }) {
  check(balance, rate);
  if (!(method in METHODS)) throw new Error('支払い方式を選んでください');
  if (!Number.isInteger(pay) || pay < 1000 || pay > 1e9) throw new Error('毎月の額は1,000円以上で入れてください');
  const first = fee(balance, rate);
  if (method === 'ganri' && pay <= first) throw new Error(`毎月の額が手数料（${first.toLocaleString('ja-JP')}円）以下なので、残高が減りません`);
  let rest = balance, total = 0, interest = 0;
  const rows = [];
  while (rest > 0) {
    if (rows.length >= LIMIT) throw new Error('払い終わるまで100年を超えます。毎月の額を増やしてください');
    const f = fee(rest, rate);
    const part = Math.min(rest, method === 'gankin' ? pay : pay - f);
    rest -= part; total += part + f; interest += f;
    rows.push({ pay: part + f, fee: f, balance: rest });
  }
  return { months: rows.length, interest, total, rows };
}

/** 分割払い（毎月同じ額）。 */
export function bunkatsu({ balance, rate, times }) {
  check(balance, rate);
  if (!Number.isInteger(times) || times < 2 || times > 120) throw new Error('回数は2〜120回で入れてください');
  const r = schedule(balance, rate, times);
  return { monthly: annuity(balance, rate, times), interest: r.interest, total: r.total, last: r.last };
}
