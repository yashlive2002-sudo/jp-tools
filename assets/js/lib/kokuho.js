// 国民健康保険料（令和8年度）。DOM に触らない純粋関数。金額は円、率は%。
// 仕組みと軽減の基準：中野区「国民健康保険料の計算方法」、西宮市「保険料の算定方法」「国民健康保険料の軽減」、中野区国民健康保険条例（2026年12月に確認）。
// 所得割の率・均等割・平等割は市区町村ごとに違うので、入力で受け取る。資産割がある市町村は対象外。
import { kyuyoShotoku } from './nenshu.js';
import { nenkinShotoku } from './shotokuzei.js';

export const PARTS = { iryo: '医療分', shien: '後期高齢者支援分', kaigo: '介護分（40〜64歳）', kodomo: '子ども・子育て分' };
/** 1年の上限（世帯ごと）。 */
export const CAPS = { iryo: 670000, shien: 260000, kaigo: 170000, kodomo: 30000 };
/** [所得割の率, 均等割, 平等割]。kodomo18 は18歳以上均等割。 */
export const CITIES = {
  nakano: { name: '東京都中野区', iryo: [8.03, 47100, 0], shien: [2.94, 17400, 0], kaigo: [2.53, 17700, 0], kodomo: [0.27, 1800, 0], kodomo18: 73 },
  nishinomiya: { name: '兵庫県西宮市', iryo: [7.33, 32640, 20640], shien: [2.97, 12840, 8160], kaigo: [2.66, 13080, 6720], kodomo: [0.28, 1200, 960], kodomo18: 36 },
};
export const AGES = { pre: '小学校に入る前', child: '小学生〜18歳の3月まで', adult: '18歳の4月〜39歳', mid: '40〜64歳', senior: '65〜74歳' };

/** 給与所得（令和7年分。国税庁 No.1410）。190万円以上660万円未満は、別表第五の4,000円きざみに合わせる。 */
export function kyuyoR7(income) {
  const a = Math.floor(income);
  if (a <= 650000) return 0;
  if (a < 1900000) return a - 650000;
  if (a < 6600000) { const b = Math.floor(a / 4000) * 1000; return a < 3600000 ? Math.round(b * 2.8) - 80000 : Math.round(b * 3.2) - 440000; }
  if (a < 8500000) return Math.floor((a * 9) / 10) - 1100000;
  return a - 1950000;
}
/** 基礎控除（合計所得による）。 */
export const kiso = (s) => (s <= 24000000 ? 430000 : s <= 24500000 ? 290000 : s <= 25000000 ? 150000 : 0);

/** 1人の所得。lost は倒産・解雇などで失業し、届け出た人（給与所得を100分の30にする）。year は保険料の年度。 */
export function income1({ age, salary = 0, pension = 0, other = 0, lost = false }, year = 2026) {
  for (const v of [salary, pension, other]) if (!Number.isFinite(v) || v < 0 || v > 1e9) throw new Error('収入・所得は0円以上で入れてください');
  const senior = age === 'senior', k = year === 2026 ? kyuyoR7(salary) : kyuyoShotoku(salary), n = nenkinShotoku(pension, senior);
  // 給与と年金の両方がある人の所得金額調整控除（10万円まで）
  const both = k > 0 && n > 0 ? Math.max(0, Math.min(k, 100000) + Math.min(n, 100000) - 100000) : 0;
  const kyuyo = Math.floor(((k - both) * (lost && !senior ? 30 : 100)) / 100);
  return {
    total: kyuyo + n + other, base: Math.max(0, kyuyo + n + other - kiso(kyuyo + n + other)),
    judge: kyuyo + (senior ? Math.max(0, n - 150000) : n) + other,
    earner: salary > 550000 || pension > (senior ? 1250000 : 600000),
  };
}

/**
 * 世帯の1年の保険料。people は国保に入る人、head は国保に入っていない世帯主（軽減の判定だけに使う）。
 * rates は CITIES と同じ形、months は加入する月数。
 */
export function kokuho({ people, head = null, rates, months = 12, year = 2026 }) {
  if (!people.length || people.length > 10) throw new Error('人数は1〜10人で入れてください');
  if (!Number.isInteger(months) || months < 1 || months > 12) throw new Error('加入する月数は1〜12か月で入れてください');
  const list = people.map((p) => ({ ...p, ...income1(p, year) })), all = head ? [...list, income1(head, year)] : list;
  const judge = all.reduce((s, x) => s + x.judge, 0), earners = all.filter((x) => x.earner).length;
  const line = (per) => 430000 + per * list.length + 100000 * Math.max(0, earners - 1);
  const off = judge <= line(0) ? 7 : judge <= line(310000) ? 5 : judge <= line(570000) ? 2 : 0;
  const cut = (yen) => yen - Math.ceil((yen * off) / 10);
  const parts = Object.keys(PARTS).map((key) => {
    const [rate, per, flat] = rates[key];
    if (![rate, per, flat].every((v) => Number.isFinite(v) && v >= 0) || rate > 30 || per > 300000 || flat > 300000) throw new Error('料率の入力を確かめてください（率は%、均等割・平等割は円）');
    const who = key === 'kaigo' ? list.filter((x) => x.age === 'mid') : list;
    if (!who.length) return { key, shotoku: 0, kinto: 0, byodo: 0, total: 0, capped: false };
    const shotoku = who.reduce((s, x) => s + (x.base * rate) / 100, 0);
    const kinto = who.reduce((s, x) => {
      const minor = x.age === 'pre' || x.age === 'child';
      if (key === 'kodomo') return s + (minor ? 0 : cut(per) + cut(rates.kodomo18 ?? 0));
      return s + (x.age === 'pre' && key !== 'kaigo' ? cut(per) / 2 : cut(per));
    }, 0);
    const byodo = cut(flat), sum = Math.floor(shotoku + kinto + byodo + 1e-6);
    return { key, shotoku, kinto, byodo, total: Math.min(sum, CAPS[key]), capped: sum > CAPS[key] };
  });
  const full = parts.reduce((s, x) => s + x.total, 0);
  return { parts, off, judge, year: full, total: Math.floor((full * months) / 12), month: Math.round(full / 12), list };
}
