// 不動産の登記の登録免許税。DOM に触らない純粋関数。金額は円、税率は1万分のいくつか（150 = 1.5%）。
// 国税庁 No.7191（2026年12月確認）。土地の売買の軽減は2029年3月31日まで、住宅と抵当権の軽減は2027年3月31日まで。
export const KINDS = ['new', 'used', 'inherit', 'gift', 'refi'];
/** 課税標準は1,000円未満を切り捨て（1,000円に満たなければ1,000円）、税額は100円未満を切り捨て、1,000円に満たなければ1,000円。 */
export function tax(value, rate) {
  if (value <= 0) return 0;
  const base = Math.max(1000, Math.floor(value / 1000) * 1000);
  return Math.max(1000, Math.floor(base * rate / 1e6) * 100);
}
/** own：自分が住む家で軽減の条件に合う。special：長期優良・低炭素（新築）か、業者のリフォーム済み（中古）。later：2027年4月〜2029年3月に登記。 */
export function rates({ kind, own = false, special = false, later = false }) {
  if (!KINDS.includes(kind)) throw new Error('登記の種類を選んでください');
  const cut = own && !later;
  if (kind === 'new') return { land: 150, house: cut ? (special ? 10 : 15) : 40, loan: cut ? 10 : 40 };
  if (kind === 'used') return { land: 150, house: cut ? (special ? 10 : 30) : 200, loan: cut ? 10 : 40 };
  if (kind === 'inherit') return { land: 40, house: 40, loan: 0 };
  if (kind === 'gift') return { land: 200, house: 200, loan: 0 };
  return { land: 0, house: 0, loan: 40 };
}
export function touki({ land = 0, house = 0, loan = 0, ...opt }) {
  for (const [v, name] of [[land, '土地の評価額'], [house, '建物の評価額'], [loan, '借りる額']]) if (!(v >= 0 && v <= 1e11)) throw new Error(`${name}は0円〜1,000億円で入れてください`);
  const r = rates(opt), free = opt.kind === 'inherit' && !opt.later && land > 0 && land <= 1e6; // 相続した100万円以下の土地は免税（2027年3月31日まで）
  const part = (v, rate) => (rate ? tax(v, rate) : 0);
  const out = { rate: r, free, land: free ? 0 : part(land, r.land), house: part(house, r.house), loan: part(loan, r.loan) };
  return { ...out, total: out.land + out.house + out.loan };
}
