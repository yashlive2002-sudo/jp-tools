// 単価の比較（どっちが安い）と、割引の重ねがけ。DOM に触らない純粋関数。

/** 割引後の価格。「30%引き」の後に「200円引き」の順。1円未満は切り捨て。 */
export function discounted(price, percent = 0, off = 0) {
  if (!Number.isFinite(price) || price <= 0 || price > 1e9) throw new Error('値段を入れてください（10億円まで）');
  if (!(percent >= 0 && percent < 100)) throw new Error('割引率は0以上100未満で入れてください');
  if (!(off >= 0)) throw new Error('値引きの金額を確認してください');
  const p = Math.floor((price * Math.round((100 - percent) * 100)) / 10000 + 1e-9) - off;
  if (p <= 0) throw new Error('値引きが値段より大きくなっています');
  return p;
}

/**
 * 商品を1単位あたりの値段で比べる。安い順の順位と、いちばん安いものとの差（%）を付ける。
 * @param {{price:number, amount:number, count?:number, percent?:number, off?:number}[]} items
 */
export function compare(items) {
  if (items.length < 2) throw new Error('2つ以上の商品の値段と量を入れてください');
  const rows = items.map((x) => {
    const amount = x.amount * (x.count ?? 1);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('量と個数は0より大きい数を入れてください');
    const pay = discounted(x.price, x.percent ?? 0, x.off ?? 0);
    return { pay, amount, unit: pay / amount };
  });
  const min = Math.min(...rows.map((r) => r.unit));
  const same = (a, b) => Math.abs(a - b) <= b * 1e-9;
  return rows.map((r) => ({ ...r, best: same(r.unit, min), more: same(r.unit, min) ? 0 : (r.unit / min - 1) * 100, rank: 1 + rows.filter((o) => o.unit < r.unit && !same(o.unit, r.unit)).length }));
}

/** 割引の重ねがけ。list は順番にかける割引率。total は合わせた割引率。 */
export function stack(price, list) {
  const steps = [];
  let p = price;
  for (const x of list) { p = discounted(p, x); steps.push(p); }
  return { pay: p, steps, total: (1 - list.reduce((a, x) => a * (1 - x / 100), 1)) * 100, plain: list.reduce((a, x) => a + x, 0) };
}
