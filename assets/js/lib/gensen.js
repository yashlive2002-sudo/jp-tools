// 報酬・料金の源泉徴収税額（原稿料・デザイン料・講演料・士業など）。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認。令和8年4月1日現在法令等）: 国税庁 No.2795・No.2798（10.21%／100万円超は20.42%）、No.2801（司法書士など）、No.6929（消費税を分けた請求書）
// 2027年分から防衛特別所得税が加わるが、復興特別所得税が下がり合計の率は変わらない（国税庁 No.2260）。

export const LIMIT = 1000000;
/** kind: 'normal'（多くの報酬）/ 'shoshi'（司法書士・土地家屋調査士・海事代理士。1回1万円を引いてから10.21%）。1円未満切り捨て。 */
export function withholding(base, kind = 'normal') {
  if (kind === 'shoshi') return Math.floor((Math.max(0, base - 10000) * 1021) / 10000);
  return base <= LIMIT ? Math.floor((base * 1021) / 10000) : Math.floor(((base - LIMIT) * 2042) / 10000) + 102100;
}
const check = (v, name) => { if (!Number.isInteger(v) || v < 1 || v > 1e10) throw new Error(`${name}は1円以上、100億円以下の整数で入れてください`); };

/**
 * 税抜の報酬 fee から、消費税・源泉徴収・振り込まれる額を出す。
 * @param {number} taxRate 消費税率（%）。0なら消費税なし
 * @param {boolean} separate 請求書で消費税を分けて書いているか（true なら税抜の額に源泉徴収）
 */
export function invoice({ fee, taxRate = 10, separate = true, kind = 'normal' }) {
  check(fee, '報酬の額');
  if (![0, 8, 10].includes(taxRate)) throw new Error('消費税率を選んでください');
  const tax = Math.floor((fee * taxRate) / 100), base = separate ? fee : fee + tax;
  const w = withholding(base, kind);
  return { fee, tax, base, withheld: w, total: fee + tax, net: fee + tax - w };
}
/** 振り込まれる額が net 以上になる、いちばん小さい税抜の報酬。fee が増えれば手取りも増える（減らない）ので二分探索。 */
export function feeForNet({ net, ...opts }) {
  check(net, '受け取りたい額');
  let lo = 1, hi = Math.max(10, net * 2);
  while (lo < hi) { const mid = Math.floor((lo + hi) / 2); if (invoice({ fee: mid, ...opts }).net >= net) hi = mid; else lo = mid + 1; }
  return invoice({ fee: lo, ...opts });
}
