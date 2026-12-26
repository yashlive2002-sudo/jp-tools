// 75歳からの後期高齢者医療の保険料（令和8・9年度の率）。DOM に触らない純粋関数。金額は円、率は%。
// 東京都：中野区「後期高齢者医療制度 保険料の算定方法」。兵庫県：西宮市「令和8・9年度の保険料率などが決定しました」「保険料の軽減」（2026年12月に確認）。
// 軽減の基準と上限は全国共通。所得割の軽減（15万円以下50%、20万円以下25%）は東京都だけの制度。
import { income1 } from './kokuho.js';

/** [所得割の率, 均等割]。iryo は医療分、kodomo は子ども分。 */
export const PREFS = {
  tokyo: { name: '東京都', iryo: [9.88, 53300], kodomo: [0.26, 1300], small: true },
  hyogo: { name: '兵庫県', iryo: [10.77, 58427], kodomo: [0.24, 1351] },
};
export const CAPS = { iryo: 850000, kodomo: 21000 };

/**
 * me: 計算する人、spouse: 同じ世帯の、もう1人の後期高齢者医療の人、head: 後期高齢者医療に入っていない世帯主（軽減の判定だけに使う）。
 * dependent: 75歳になる前の日に、会社などの健康保険の扶養だった人（2年間）。
 */
export function kouki({ me, spouse = null, head = null, rates, dependent = false, year = 2026 }) {
  const mine = income1({ ...me, age: 'senior' }, year);
  const all = [mine, ...(spouse ? [income1({ ...spouse, age: 'senior' }, year)] : []), ...(head ? [income1(head, year)] : [])];
  const insured = spouse ? 2 : 1, judge = all.reduce((s, x) => s + x.judge, 0), extra = 100000 * Math.max(0, all.filter((x) => x.earner).length - 1);
  const limit = (per) => 430000 + per * insured + extra;
  const low = judge <= limit(0) ? 7 : judge <= limit(310000) ? 5 : judge <= limit(570000) ? 2 : 0;
  const off = dependent ? Math.max(low, 5) : low;
  const shotokuOff = rates.small ? (mine.base <= 150000 ? 50 : mine.base <= 200000 ? 25 : 0) : 0;
  const parts = ['iryo', 'kodomo'].map((key) => {
    const [rate, per] = rates[key];
    if (!Number.isFinite(rate) || !Number.isFinite(per) || rate < 0 || rate > 30 || per < 0 || per > 300000) throw new Error('料率の入力を確かめてください（率は%、均等割は円）');
    const remain = off === 7 && key === 'iryo' ? 28 : 100 - off * 10; // 7割軽減の人の医療分は、令和8・9年度は7.2割軽減
    const kinto = Math.floor((per * remain) / 100), shotoku = dependent ? 0 : (((mine.base * rate) / 100) * (100 - shotokuOff)) / 100;
    const sum = Math.floor((kinto + shotoku + 1e-6) / 100) * 100;
    return { key, kinto, shotoku: Math.floor(shotoku + 1e-6), total: Math.min(sum, CAPS[key]), capped: sum > CAPS[key] };
  });
  const total = parts.reduce((s, p) => s + p.total, 0);
  return { parts, total, month: Math.round(total / 12), off, shotokuOff, judge, base: mine.base };
}
