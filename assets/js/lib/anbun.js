// 按分（あんぶん）：合計を比率で分け、端数を配って合計をぴったり合わせる。DOM に触らない純粋関数。
export const METHODS = { largest: '端数の大きい順に1円ずつ配る', first: '端数を1番目にまとめる', round: '四捨五入するだけ（合計がずれることがある）' };

/** 小数の比率を、同じ倍率をかけた整数（BigInt）にそろえる。 */
function toInts(ratios) {
  const s = ratios.map((r) => {
    if (!Number.isFinite(r) || r < 0) throw new Error('比率は0以上の数で入れてください');
    if (r > 1e12) throw new Error('比率は1兆までの数で入れてください');
    const t = String(r);
    if (t.includes('e')) throw new Error('比率は小数6けたまでで入れてください');
    return t.split('.');
  });
  const k = Math.max(...s.map(([, f = '']) => f.length));
  if (k > 6) throw new Error('比率は小数6けたまでで入れてください');
  return s.map(([i, f = '']) => BigInt(i + f.padEnd(k, '0')));
}
/** 戻り値は { shares:[{ amount, percent }], sum, diff }。diff は合計とのずれ（round のときだけ0以外になりうる）。 */
export function anbun(total, ratios, method = 'largest') {
  if (!Number.isInteger(total) || total < 0 || total > 1e13) throw new Error('分ける合計は0以上の整数（10兆まで）で入れてください');
  if (ratios.length < 2) throw new Error('分ける先を2つ以上入れてください');
  if (!(method in METHODS)) throw new Error('端数の扱いを選んでください');
  const w = toInts(ratios), W = w.reduce((a, b) => a + b, 0n), T = BigInt(total);
  if (W === 0n) throw new Error('比率を1つ以上、0より大きくしてください');
  const amount = w.map((x) => T * x / W), rest = w.map((x) => T * x % W);
  if (method === 'round') rest.forEach((r, i) => { if (r * 2n >= W) amount[i] += 1n; });
  else {
    const left = Number(T - amount.reduce((a, b) => a + b, 0n));
    if (method === 'first') amount[w.findIndex((x) => x > 0n)] += BigInt(left);
    else [...w.keys()].sort((a, b) => (rest[b] > rest[a] ? 1 : rest[b] < rest[a] ? -1 : a - b)).slice(0, left).forEach((i) => { amount[i] += 1n; });
  }
  const sum = Number(amount.reduce((a, b) => a + b, 0n));
  return { shares: amount.map((a, i) => ({ amount: Number(a), percent: Number(w[i] * 1000000n / W) / 10000 })), sum, diff: sum - total };
}
