// リフォーム減税（住宅耐震改修特別控除・住宅特定改修特別税額控除）と、認定住宅等新築等特別税額控除。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 国税庁 No.1219・1220・1221・1222・1224・1227・1228（2026年〜2028年12月31日までに住む場合）
export const KINDS = {
  taishin: { name: '耐震', limit: 2500000 },
  barrier: { name: 'バリアフリー', limit: 2000000 },
  energy: { name: '省エネ（窓・断熱など）', limit: 2500000 },
  family: { name: '多世帯同居', limit: 2500000 },
  child: { name: '子育て対応', limit: 2500000 },
};
const MIN = 500000, TOTAL = 10000000;
const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e9) throw new Error(`${name}は0円〜10億円で入れてください`); return Math.floor(v); };
const floor100 = (n) => Math.floor(n / 100) * 100;

/**
 * works は種類ごとの「標準的な費用の額」（補助金を引いた後）。durable は耐久性向上（耐震か省エネと一緒のときだけ）。
 * solar は省エネの工事に太陽光発電を含むか。other は一緒にしたほかの工事の費用（補助金を引いた後）。
 * tax はその年の所得税額（省略可）。
 */
export function reform({ works, durable = 0, solar = false, other = 0, tax = null }) {
  const w = Object.fromEntries(Object.entries(KINDS).map(([k, { name }]) => [k, yen(works[k] ?? 0, `${name}の額`)])), d = yen(durable, '耐久性向上の額');
  const rest = yen(other, 'ほかの工事の額'), items = [], out = [];
  // 50万円を超えない工事は対象外（耐震だけは下限がない）
  const ok = (k) => w[k] > 0 && (k === 'taishin' || w[k] > MIN);
  for (const k of Object.keys(KINDS)) if (w[k] > 0 && !ok(k)) out.push({ name: KINDS[k].name, why: 'min' });
  const base = ['taishin', 'energy'].filter((k) => w[k] > MIN), useD = d > MIN && base.length > 0;
  if (d > 0 && !useD) out.push({ name: '耐久性向上', why: d > MIN ? 'alone' : 'min' });
  const limitOf = (k) => KINDS[k].limit + (k === 'energy' && solar ? 1000000 : 0);
  if (useD) items.push({ name: [...base.map((k) => KINDS[k].name), '耐久性向上'].join('＋'), cost: base.reduce((t, k) => t + w[k], d), limit: base.reduce((t, k) => t + limitOf(k), 0) });
  for (const k of Object.keys(KINDS)) if (ok(k) && !(useD && base.includes(k))) items.push({ name: KINDS[k].name, cost: w[k], limit: limitOf(k) });
  for (const x of items) { x.a = Math.min(x.cost, x.limit); x.credit = floor100(x.a / 10); }
  const sum = (k) => items.reduce((t, x) => t + x[k], 0), a = sum('a'), cost = sum('cost');
  const b = items.length ? Math.max(0, Math.min(cost - a + rest, cost, TOTAL - a)) : 0, creditB = floor100(b / 20), total = sum('credit') + creditB;
  return { items, out, a, b, creditB, total, used: tax === null ? null : Math.min(total, yen(tax, '所得税の額')) };
}

/** 認定住宅等新築等特別税額控除（ローンなしでも使える）。1㎡45,300円、650万円まで、10%。 */
export function shinchiku({ area, tax = null }) {
  if (!Number.isFinite(area) || area < 50 || area > 2000) throw new Error('床面積は50〜2,000㎡で入れてください（50㎡未満は対象外です）');
  const cost = Math.floor(Math.round(area * 100) * 453), a = Math.min(cost, 6500000), total = floor100(a / 10);
  if (tax === null) return { cost, a, total, used: null, next: null };
  const used = Math.min(total, yen(tax, '所得税の額'));
  return { cost, a, total, used, next: total - used };
}
