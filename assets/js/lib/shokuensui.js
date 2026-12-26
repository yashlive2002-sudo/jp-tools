// 食塩水の濃度。DOM に触らない純粋関数。量は g、濃度は %（食塩 ÷ 食塩水 × 100）。
const amt = (v, n, zero = true) => { if (!(v >= 0 && v <= 1e7) || (!zero && v === 0)) throw new Error(`${n}は、${zero ? '0以上' : '0より大きい'}数で入れてください`); return v; };
const pct = (v, n) => { if (!(v >= 0 && v <= 100)) throw new Error(`${n}は、0〜100の数で入れてください`); return v; };
const mk = (salt, total) => ({ salt, water: total - salt, total, percent: (salt / total) * 100 });
export const fromSalt = (salt, water) => { amt(salt, '食塩'); amt(water, '水'); if (salt + water === 0) throw new Error('食塩か水の量を入れてください'); return mk(salt, salt + water); };
export const fromPercent = (percent, total) => mk((pct(percent, '濃度') * amt(total, '食塩水の量', false)) / 100, total);
export function mix(p1, g1, p2, g2) { pct(p1, '1つ目の濃度'); pct(p2, '2つ目の濃度'); amt(g1, '1つ目の量'); amt(g2, '2つ目の量'); if (g1 + g2 === 0) throw new Error('量を入れてください'); return mk((p1 * g1 + p2 * g2) / 100, g1 + g2); }
/** how: 'water'（水を足す）/ 'dry'（水を蒸発させる）/ 'salt'（食塩を足す）。 */
export function change(percent, total, how, x) {
  const s = fromPercent(percent, total); amt(x, '変える量'); if (how === 'dry' && x > s.water + 1e-9) throw new Error(`水は ${fmt(s.water)}g しかないので、それより多くは蒸発しません`);
  if (how === 'dry' && total - x <= 0) throw new Error('全部なくなってしまいます。量を小さくしてください');
  return how === 'salt' ? mk(s.salt + x, total + x) : mk(s.salt, how === 'dry' ? total - x : total + x);
}
/** 濃度 from・量 total を、to にする方法。うすめるなら水、濃くするなら水の蒸発か食塩。 */
export function toTarget(from, total, to) {
  const s = fromPercent(from, total); pct(to, '目標の濃度'); if (to === 0) throw new Error('水を足しても0%にはなりません'); if (from === 0 && to > 0) return { salt: to === 100 ? null : (total * to) / (100 - to) };
  if (to < from) return { water: (s.salt * 100) / to - total }; if (to === from) return { water: 0 };
  return { dry: total - (s.salt * 100) / to, salt: to === 100 ? null : (total * (to - from)) / (100 - to) };
}
/** p1 と p2 を混ぜて、to を total g 作る。 */
export function blend(p1, p2, to, total) {
  pct(p1, '1つ目の濃度'); pct(p2, '2つ目の濃度'); pct(to, '作りたい濃度'); amt(total, '作りたい量', false); if (p1 === p2) throw new Error('2つの濃度が同じです。違う濃度を入れてください');
  if (to < Math.min(p1, p2) || to > Math.max(p1, p2)) throw new Error('作りたい濃度は、2つの濃度の間の数で入れてください'); const g1 = (total * (to - p2)) / (p1 - p2); return { g1, g2: total - g1 };
}
export const fmt = (v) => (Math.round(v * 100 + (v >= 0 ? 1e-7 : -1e-7)) / 100 + 0).toLocaleString('ja-JP', { maximumFractionDigits: 2 });
