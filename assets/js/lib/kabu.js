// 上場株式・投資信託を売ったときの税金。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認。令和8年4月1日現在法令等）: 国税庁 No.1464（取得費・手数料）、No.1466（平均の取得費）、No.1474（損失の繰越し）、No.1476（特定口座・税率）
// 税率は所得税15.315%（復興特別所得税を含む。2027年からも合計は同じ）＋住民税5%。

const chk = (v, name, max = 1e12) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}は0以上の数字で入れてください`); };
/** 利益にかかる税金。それぞれ1円未満切り捨て。 */
export function kabuTax(gain) {
  const g = Math.max(0, Math.floor(gain));
  const shotoku = Math.floor((g * 15315) / 100000), jumin = Math.floor(g / 20);
  return { shotoku, jumin, total: shotoku + jumin };
}
/** loss は、ほかの株の損失と、繰り越した損失の合計（正の数）。 */
export function sell({ shares, buy, price, fee = 0, loss = 0, nisa = false }) {
  chk(shares, '数量'); chk(buy, '買った単価'); chk(price, '売る単価'); chk(fee, '手数料'); chk(loss, '損失');
  if (shares === 0) throw new Error('数量を入れてください');
  // 小数の単価を掛けると 52459.999999999985 のような誤差が出るので、銭の単位で丸めてから計算する
  const sen = (x) => Math.round(x * 100) / 100;
  const amount = sen(shares * price), cost = sen(shares * buy), gain = sen(amount - cost - fee);
  const taxable = nisa ? 0 : Math.max(0, gain - loss);
  const tax = kabuTax(taxable);
  return { amount, cost, gain, taxable, tax, net: amount - fee - tax.total, profit: gain - tax.total, saved: nisa ? kabuTax(gain).total : 0, leftLoss: nisa ? loss : Math.max(0, loss - Math.max(0, gain)) };
}
/** 税引き後の利益が target 以上になる、いちばん低い売値（unit 円きざみ）。 */
export function priceFor({ shares, buy, fee = 0, target, nisa = false, unit = 1 }) {
  chk(target, '手元に残したい利益');
  const ok = (k) => sell({ shares, buy, price: k * unit, fee, nisa }).profit >= target;
  let lo = 0, hi = Math.ceil((buy + (target * 2 + fee) / shares) / unit) + 1;
  while (lo < hi) { const mid = Math.floor((lo + hi) / 2); if (ok(mid)) hi = mid; else lo = mid + 1; }
  return Math.round(lo * unit * 100) / 100;
}
/** 買い増したあとの平均の単価。税金の計算では1円未満を切り上げる（No.1466）。 */
export function average(lots) {
  const list = lots.filter(([n]) => n > 0);
  if (!list.length) throw new Error('数量を入れてください');
  for (const [n, p] of list) { chk(n, '数量'); chk(p, '単価'); }
  const shares = list.reduce((a, [n]) => a + n, 0), cost = list.reduce((a, [n, p]) => a + n * p, 0);
  return { shares, cost, exact: cost / shares, tax: Math.ceil(cost / shares - 1e-9) };
}
