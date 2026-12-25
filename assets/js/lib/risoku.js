// 預金の利息（税引き前・税引き後）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 国税庁 No.1310 利子所得（所得税など15.315%＋地方税5%）。2027年からも合計の率は同じ。
export const TYPES = { simple: 0, half: 2, year: 1 };
export function tax(interest) { const shotoku = Math.floor((interest * 15315) / 100000), chiho = Math.floor(interest / 20); return { shotoku, chiho, total: shotoku + chiho }; }
/** months か月預ける。type は simple（単利）・half（半年複利）・year（1年複利）。税金は満期にまとめて引く。複利の端数の期間は単利で足す。 */
export function risoku({ principal, rate, months, type = 'simple' }) {
  if (!Number.isFinite(principal) || principal < 1 || principal > 1e12) throw new Error('預ける額は1円以上で入れてください');
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw new Error('金利は0〜100%で入れてください');
  if (!Number.isInteger(months) || months < 1 || months > 600) throw new Error('期間は1か月〜50年で入れてください');
  if (!(type in TYPES)) throw new Error('利息のつき方を選んでください');
  const r = rate / 100, per = TYPES[type];
  let total = principal;
  if (!per) total = principal * (1 + (r * months) / 12);
  else { const len = 12 / per, n = Math.floor(months / len); total = principal * (1 + r / per) ** n * (1 + (r * (months - n * len)) / 12); }
  const interest = Math.floor(total - principal + 1e-6), t = tax(interest);
  return { interest, tax: t, net: interest - t.total, total: principal + interest - t.total };
}
