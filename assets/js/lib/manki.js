// 生命保険の満期金・解約金・死亡保険金を一時金で受け取ったときの税金。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 国税庁 No.1755（満期・解約）、No.1750（死亡保険金）、No.1490（一時所得）、No.1903（給与の人の20万円の判定）
/** 税金の種類。payer は保険料を払った人：me（受け取る自分）、dead（亡くなった人）、other（そのほかの人）。 */
export function kind({ event, payer, short = false }) {
  if (!['manki', 'shibo'].includes(event)) throw new Error('受け取った理由を選んでください');
  if (event === 'manki') { if (payer === 'me') return short ? 'bunri' : 'ichiji'; return 'zoyo'; }
  return payer === 'me' ? 'ichiji' : payer === 'dead' ? 'sozoku' : 'zoyo';
}
const chk = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(`${name}は0円〜100億円で入れてください`); };
/** 一時所得。extra は同じ年のほかの一時所得の利益（50万円を引く前）。 */
export function ichiji({ got, paid, extra = 0 }) {
  chk(got, '受け取った額'); chk(paid, '払った保険料'); chk(extra, 'ほかの一時所得の利益');
  const profit = got - paid, all = Math.max(0, profit) + extra, kojo = Math.min(all, 500000);
  return { profit, all, kojo, shotoku: all - kojo, taxable: Math.floor((all - kojo) / 2) };
}
/** 源泉分離課税（一時払いで5年以内の養老保険など）。所得税等15.315%と地方税5%。 */
export function bunri({ got, paid }) {
  chk(got, '受け取った額'); chk(paid, '払った保険料'); const p = Math.max(0, got - paid);
  return { profit: got - paid, tax: Math.floor(p * 0.15315 + 1e-6) + Math.floor(p * 0.05 + 1e-6) };
}
