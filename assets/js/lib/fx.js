// FX（外国為替証拠金取引）の税金。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認。令和8年4月1日現在法令等）：国税庁 No.1521・No.1522（先物取引に係る雑所得等。所得税15%・地方税5%の申告分離課税）、
// No.1523（損失は翌年以後3年間繰り越せる）、No.1900（年末調整を受けた給与所得者は、ほかの所得が20万円以下なら所得税の確定申告が原則不要）。
// 復興特別所得税は基準所得税額の2.1%。2027年分からは1.1%＋防衛特別所得税1%で、合計は同じ。

const chk = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e12) throw new Error(`${name}は0以上の数で入れてください`); return Math.floor(v); };

/** 課税される利益にかかる税金。課税所得は1,000円未満切り捨て。 */
export function fxTax(income) {
  const taxable = Math.floor(Math.max(0, income) / 1000) * 1000;
  const shotoku = Math.floor((taxable * 15315) / 100000), jumin = Math.floor(taxable / 20);
  return { taxable, shotoku, jumin, total: shotoku + jumin };
}

/**
 * profit は、その年に決済して確定した損益の合計（損はマイナス）。carry は前の3年から繰り越した損失（正の数）。
 * pay は給与の年収（なければ0）。
 */
export function fx({ profit, expense = 0, carry = 0, pay = 0 }) {
  if (!Number.isFinite(profit)) throw new Error('今年の損益を数で入れてください');
  if (Math.abs(profit) > 1e12) throw new Error('今年の損益が大きすぎます');
  const cost = chk(expense, '必要経費'), past = chk(carry, '繰り越した損失'), salary = chk(pay, '給与の年収');
  // 切り捨てで −0 が出ないように 0 を足す
  const net = Math.floor(profit) - cost + 0;
  const used = Math.min(past, Math.max(0, net));
  const rest = Math.max(0, net - used);
  const tax = fxTax(rest);
  // 20万円以下の扱いは、年末調整を受けた給与1か所・年収2,000万円以下の人。繰越控除を使うには申告が必要なので除く
  const small = salary > 0 && salary <= 20000000 && net > 0 && net <= 200000 && past === 0;
  return { net, used, rest, leftCarry: past - used, loss: Math.max(0, -net), ...tax, keep: net - tax.total, small };
}
