// 住宅ローンの返済額の計算。DOM に触らない純粋関数。金額は円（整数）、金利は年利（%、小数第3位まで）。
// 金利は借りる人・時期・金融機関で違うので、必ず入力で受け取る（ここに数字を決め打ちしない）。
//
// 元利均等: 毎回の返済額 = 借入額 × r × (1+r)^n ÷ ((1+r)^n − 1)（r は1回あたりの利率、n は回数）
// 元金均等: 毎回の元金 = 借入額 ÷ n、利息 = 残高 × r
// 端数: 毎回の返済額・元金・利息の1円未満を切り捨て、最終回で残高をすべて返す。
//       端数処理と利息の日割りは金融機関で違うため、実際の返済額とは少しずれることがある。

export const METHODS = { ganri: '元利均等', gankin: '元金均等' };
const MAX_PRINCIPAL = 1e9;
/** 金利の上限（%）。これより高い金利で長く返すと、1円未満の切り捨てのずれが最終回に大きく積もるため。 */
export const MAX_RATE = 10;

function checkRate(rate) {
  if (!Number.isFinite(rate) || rate < 0 || rate > MAX_RATE) throw new Error(`金利は0〜${MAX_RATE}%で入れてください`);
}
function checkMonths(months) {
  if (!Number.isInteger(months) || months < 1 || months > 600) throw new Error('返済期間は1か月〜50年で入れてください');
}

/** 元利均等の1回の返済額（1円未満切り捨て）。perYear は年の返済回数（毎月12、ボーナス2）。 */
export function annuity(principal, rate, times, perYear = 12) {
  const r = rate / 100 / perYear;
  if (r === 0) return Math.floor(principal / times);
  // (1+r)^n − 1 は expm1 で計算し、金利がとても低いときの桁落ちを防ぐ。
  return Math.floor((principal * r) / -Math.expm1(-times * Math.log1p(r)) + 1e-6);
}

/** 1本のローンを最後まで返す。years は1年ごとの { paid, interest, balance }。 */
export function schedule(principal, rate, times, method = 'ganri', perYear = 12) {
  if (!(method in METHODS)) throw new Error('返済方法が正しくありません');
  const milli = Math.round(rate * 1000); // 利息を整数で計算するため、金利を 0.001% 単位の整数にする
  const pay = annuity(principal, milli / 1000, times, perYear);
  const fixed = Math.floor(principal / times);
  let balance = principal, total = 0, first = 0, last = 0;
  const years = [];
  let y = { paid: 0, interest: 0 };
  for (let i = 1; i <= times; i++) {
    const interest = Math.floor((balance * milli) / (100000 * perYear));
    const part = i === times ? balance : Math.min(balance, method === 'ganri' ? pay - interest : fixed);
    balance -= part;
    const p = part + interest;
    if (i === 1) first = p;
    last = p;
    total += p;
    y.paid += p; y.interest += interest;
    if (i % perYear === 0 || i === times) { years.push({ ...y, balance }); y = { paid: 0, interest: 0 }; }
  }
  return { first, last, total, interest: total - principal, years };
}

/**
 * 住宅ローンの返済額。bonus は借入額のうちボーナス払い（6か月ごと）で返す分。
 * 1回目のボーナス払いは借りてから6か月後とみなす。
 */
export function loan({ principal, rate, months, method = 'ganri', bonus = 0 }) {
  if (!Number.isInteger(principal) || principal < 100000 || principal > MAX_PRINCIPAL) throw new Error('借入額は10万円〜10億円で入れてください');
  checkRate(rate); checkMonths(months);
  if (!Number.isInteger(bonus) || bonus < 0) throw new Error('ボーナス払いの分は0円以上で入れてください');
  if (bonus >= principal) throw new Error('ボーナス払いの分は、借入額より少なくしてください');
  if (bonus > 0 && months % 6 !== 0) throw new Error('ボーナス払いを使うときは、返済期間を6か月単位で入れてください');
  const m = schedule(principal - bonus, rate, months, method, 12);
  const b = bonus > 0 ? schedule(bonus, rate, months / 6, method, 2) : null;
  const years = m.years.map((v, i) => ({
    year: i + 1, paid: v.paid + (b?.years[i]?.paid ?? 0), interest: v.interest + (b?.years[i]?.interest ?? 0), balance: v.balance + (b?.years[i]?.balance ?? 0),
  }));
  return { monthly: m, bonus: b, total: m.total + (b?.total ?? 0), interest: m.interest + (b?.interest ?? 0), years };
}

/** 毎月の返済額（元利均等、ボーナス払いなし）が pay 円以下に収まる借入額。1万円未満は切り捨て。 */
export function borrowable(pay, rate, months) {
  if (!Number.isFinite(pay) || pay < 1000 || pay > 1e7) throw new Error('毎月の返済額は1,000円〜1,000万円で入れてください');
  checkRate(rate); checkMonths(months);
  const r = rate / 1200;
  const raw = r === 0 ? pay * months : (pay * -Math.expm1(-months * Math.log1p(r))) / r;
  return Math.floor((raw + 1e-6) / 10000) * 10000;
}

/** 返済負担率（%）。年間の返済額 ÷ 年収（額面）。 */
export function burdenRatio(yearlyPay, income) {
  if (!Number.isFinite(income) || income <= 0) throw new Error('年収は0より大きい数で入れてください');
  return (yearlyPay / income) * 100;
}

/**
 * 繰上返済の効果。principal は繰上返済をする前の残高、months は残りの返済回数。
 * 毎月の返済日の直後に amount 円を元金の返済にあてたとみなす（ボーナス払いなし、金利は最後まで同じ）。
 * - kikan（期間短縮型）: 毎月の返済額（元金均等は毎月の元金）を変えずに、早く返し終える。最後の回は残りだけを払う
 * - gaku（返済額軽減型）: 残りの回数を変えずに、毎月の返済額を計算し直す
 */
export function prepay({ principal, rate, months, amount, method = 'ganri' }) {
  if (!Number.isInteger(principal) || principal < 100000 || principal > MAX_PRINCIPAL) throw new Error('ローンの残高は10万円〜10億円で入れてください');
  checkRate(rate); checkMonths(months);
  if (!Number.isInteger(amount) || amount < 10000) throw new Error('繰上返済する額は1万円以上で入れてください');
  if (amount >= principal) throw new Error('繰上返済する額は、ローンの残高より少なくしてください');
  const base = schedule(principal, rate, months, method);
  const milli = Math.round(rate * 1000), rest = principal - amount;
  const pay = annuity(principal, milli / 1000, months), fixed = Math.floor(principal / months);
  let balance = rest, count = 0, interest = 0, last = 0;
  while (balance > 0) {
    count++;
    const i = Math.floor((balance * milli) / 1200000);
    // 端数の切り捨てで残った分は、もとの最終回までにすべて返す
    let part = count === months ? balance : Math.min(balance, method === 'ganri' ? pay - i : fixed);
    // 1円未満の切り捨てが積もっただけの残り（数十円など）のために1か月延ばさず、この回でまとめて返す
    if (balance - part < Math.min(months, part / 100)) part = balance;
    balance -= part; interest += i; last = part + i;
  }
  const g = schedule(rest, rate, months, method);
  return {
    base,
    kikan: { months: count, shorter: months - count, last, interest, saved: base.interest - interest },
    gaku: { first: g.first, less: base.first - g.first, interest: g.interest, saved: base.interest - g.interest },
  };
}
