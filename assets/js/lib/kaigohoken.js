// 65歳以上の人の介護保険料（2026年度＝令和8年度）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：中野区「介護保険料の決め方と納め方」、西宮市「令和8年度介護保険料段階表」、厚生労働省「令和7年度税制改正に伴う介護保険制度の対応」（国の標準の13段階）。
// 2026年度だけは、給与所得控除を改正前（最低55万円）のままにして、所得と住民税の課税・非課税を判定する。2027年度は3年ごとの見直しで段階も額も変わる。
import { nenkinShotoku, choseiBoth } from './shotokuzei.js';

/** 第1〜3段階と第4・5段階を分ける「年金収入＋その他の所得」の額。 */
export const LINE1 = 826500;
export const LINE2 = 1200000;
/** tops[i] は第(6+i)段階の合計所得の上限（この額「未満」）。amounts は年額。rates は基準額に対する割合。 */
export const CITIES = {
  nakano: { name: '東京都中野区', tops: [125, 150, 200, 350, 500, 700, 1000, 1500, 2000, 2500, 3000, 4000, 5000], amounts: [21400, 26300, 48900, 63900, 75200, 82800, 90300, 101600, 112900, 135500, 158000, 180600, 203200, 233300, 271000, 278500, 293500, 338700, 376400] },
  nishinomiya: { name: '兵庫県西宮市', tops: [120, 210, 320, 420, 520, 620, 720, 830, 1000, 1200, 1500, 2000], amounts: [21900, 37300, 52700, 67200, 76800, 88300, 94100, 111400, 122900, 138200, 153600, 169000, 184300, 192000, 199700, 207400, 215000, 222700] },
};
export const STANDARD = { tops: [120, 210, 320, 420, 520, 620, 720], rates: [0.285, 0.485, 0.685, 0.9, 1, 1.2, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3, 2.4] };
/** 国の標準の段階に、月の基準額をあてはめた表（100円未満は四捨五入）。 */
export function standardCity(month) {
  if (!Number.isFinite(month) || month < 1000 || month > 30000) throw new Error('基準額は、ひと月の額（1,000〜30,000円）で入れてください');
  return { tops: STANDARD.tops, amounts: STANDARD.rates.map((r) => Math.round((month * 12 * Math.round(r * 1000)) / 100000) * 100) };
}

/** 改正前の給与所得（2020〜2024年分の表）。 */
export function kyuyoOld(income) {
  const a = Math.floor(income);
  if (a <= 550000) return 0;
  if (a < 1619000) return a - 550000;
  if (a < 1620000) return 1069000;
  if (a < 1622000) return 1070000;
  if (a < 1624000) return 1072000;
  if (a < 1628000) return 1074000;
  if (a < 6600000) { const b = Math.floor(a / 4000) * 1000; return a < 1800000 ? Math.round(b * 2.4) + 100000 : a < 3600000 ? Math.round(b * 2.8) - 80000 : Math.round(b * 3.2) - 440000; }
  if (a < 8500000) return Math.floor((a * 9) / 10) - 1100000;
  return a - 1950000;
}

/**
 * @param {object} p pension・salary は2025年の収入、other はほかの所得
 * @param {boolean} [p.senior] 2025年12月31日に65歳以上だったか
 * @param {number} [p.people] 扶養している人の数（配偶者を含む）
 * @param {boolean} [p.special] 障害者・ひとり親・寡婦
 * @param {boolean} [p.familyTaxed] 同じ世帯に住民税がかかる人がいるか
 * @param {boolean} [p.welfare] 生活保護を受けているか
 */
export function kaigohoken({ pension = 0, salary = 0, other = 0, senior = true, people = 0, special = false, familyTaxed = false, welfare = false, city, months = 12 }) {
  for (const v of [pension, salary, other]) if (!Number.isFinite(v) || v < 0 || v > 1e9) throw new Error('収入・所得は0円以上で入れてください');
  if (!Number.isInteger(people) || people < 0 || people > 20) throw new Error('扶養の人数を確かめてください');
  if (!Number.isInteger(months) || months < 1 || months > 12) throw new Error('月数は1〜12で入れてください');
  const k = kyuyoOld(salary), n = nenkinShotoku(pension, senior), total = k - choseiBoth(k, n) + n + other;
  const limit = Math.max(special ? 1350000 : 0, people ? 350000 * (people + 1) + 310000 : 450000);
  const taxed = !welfare && total > limit, low = pension + Math.max(0, k - 100000) + other;
  let stage;
  if (welfare) stage = 1;
  else if (taxed) { const i = city.tops.findIndex((t) => total < t * 10000); stage = 6 + (i < 0 ? city.tops.length : i); }
  else if (familyTaxed) stage = low <= LINE1 ? 4 : 5;
  else stage = low <= LINE1 ? 1 : low <= LINE2 ? 2 : 3;
  const year = city.amounts[stage - 1];
  return { stage, stages: city.amounts.length, year, month: Math.round(year / 12), part: Math.floor((year * months) / 12), taxed, total, low, limit, next: taxed && stage < city.amounts.length ? city.tops[stage - 6] * 10000 : null };
}
