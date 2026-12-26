// 住宅ローンの借り換えの損得。DOM に触らない純粋関数。金額は円、金利は年利%。元利均等・ボーナス払いなし、金利は最後まで同じとして比べる。
import { loan } from './loan.js';

export function karikae({ balance, rate, months, newRate, newMonths = months, cost = 0 }) {
  if (!Number.isInteger(cost) || cost < 0 || cost > 1e8) throw new Error('諸費用は0円〜1億円で入れてください');
  const now = loan({ principal: balance, rate, months }), next = loan({ principal: balance, rate: newRate, months: newMonths });
  const save = now.total - next.total - cost, monthly = now.monthly.first - next.monthly.first;
  // 毎月の差だけで諸費用を取り戻すまでの月数（期間が同じ場合だけ意味がある）
  const back = monthly > 0 && newMonths === months ? Math.ceil(cost / monthly) : null;
  return { now: { month: now.monthly.first, total: now.total }, next: { month: next.monthly.first, total: next.total }, save, monthly, back: back !== null && back <= months ? back : null, limit: limitRate({ balance, total: now.total - cost, months: newMonths }) };
}
/** 諸費用を入れても損をしない、新しい金利の上限（0.001%きざみ）。0%でも損ならnull。 */
export function limitRate({ balance, total, months }) {
  const t = (milli) => loan({ principal: balance, rate: milli / 1000, months }).total;
  if (t(0) > total) return null;
  let lo = 0, hi = 10000;
  if (t(hi) <= total) return hi / 1000;
  while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (t(m) <= total) lo = m; else hi = m; }
  return lo / 1000;
}
