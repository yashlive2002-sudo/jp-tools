// 金種計算：1人分ずつ、お札と硬貨の枚数を出して合計する。DOM に触らない純粋関数。
export const DENOMS = [10000, 5000, 2000, 1000, 500, 100, 50, 10, 5, 1];
export const MAX_AMOUNT = 100_000_000, MAX_COUNT = 10_000;

/** 使う金種。max はいちばん大きいお札。2,000円札は use2000 のときだけ使う。 */
export function denoms({ max = 10000, use2000 = false } = {}) {
  return DENOMS.filter((d) => d <= max && (d !== 2000 || use2000));
}

/** 1つの金額を、大きい金種から順に分ける（日本の金種は、この順で枚数がいちばん少なくなる）。 */
export function breakdown(amount, opts) {
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_AMOUNT) throw new Error('金額は1円〜1億円の整数で入れてください');
  const out = [];
  let rest = amount;
  for (const d of denoms(opts)) {
    const n = Math.floor(rest / d);
    if (n) out.push([d, n]);
    rest -= n * d;
  }
  return out;
}

/** rows は [{ amount, count }]。count は同じ金額を渡す人数。 */
export function kinshu(rows, opts) {
  if (!rows.length) throw new Error('金額と人数を入れてください');
  const counts = new Map(denoms(opts).map((d) => [d, 0]));
  let total = 0, people = 0;
  const list = rows.map(({ amount, count }) => {
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) throw new Error('人数は1〜1万の整数で入れてください');
    const each = breakdown(amount, opts);
    for (const [d, n] of each) counts.set(d, counts.get(d) + n * count);
    total += amount * count;
    people += count;
    return { amount, count, each };
  });
  const sheets = [...counts].filter(([, n]) => n > 0);
  return { list, total, people, sheets, pieces: sheets.reduce((a, [, n]) => a + n, 0) };
}

export const denomName = (d) => `${d.toLocaleString('ja-JP')}円${d >= 1000 ? '札' : '玉'}`;
