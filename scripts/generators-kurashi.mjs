// generators.mjs の続き（積立・時間・ガソリン代・偏差値の早見表）。
import { tsumitate, doubleYears } from '../assets/js/lib/tsumitate.js';
import { toDecimal } from '../assets/js/lib/jikan.js';
import { tripCost, COMMUTE_LIMITS } from '../assets/js/lib/nenpi.js';
import { topPercent } from '../assets/js/lib/hensachi.js';

const n = (x) => Math.round(x).toLocaleString('ja-JP');
export const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>\n${rows
  .map(([h, ...c]) => `<tr><th>${h}</th>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`;

const tsumitateTable = (rate) => table(['毎月', '10年', '20年', '30年'], [10000, 30000, 50000, 100000].map((monthly) => [`${monthly / 10000}万円`,
  ...[10, 20, 30].map((years) => { const r = tsumitate({ monthly, rate, years }); return `${n(r.value / 10000)}万円<br><span class="small">元本${n(r.paid / 10000)}万円</span>`; })]));

export const kurashiGenerators = {
  'tsumitate-3': () => tsumitateTable(3),
  'tsumitate-5': () => tsumitateTable(5),
  'tsumitate-72': () => table(['利回り', '72の法則', '正確な年数'], [1, 2, 3, 4, 5, 6, 8, 10].map((r) => [`${r}%`, `${(72 / r).toFixed(1).replace('.0', '')}年`, `${doubleYears(r).toFixed(1)}年`])),
  'jikan-table': () => {
    const c = (m) => { const d = toDecimal(m); return `${d.exact ? '＝' : '≒'}${d.value}時間`; };
    return table(['分', '小数', '分', '小数'], [5, 10, 15, 20, 25, 30].map((m) => [`${m}分`, c(m), `<strong>${m + 30}分</strong>`, c(m + 30)]));
  },
  'nenpi-table': () => table(['距離', '10km/L', '15km/L', '20km/L'], [10, 50, 100, 200, 300, 500, 1000].map((km) => [`${km.toLocaleString('ja-JP')}km`, ...[10, 15, 20].map((economy) => `${n(tripCost({ km, economy, price: 160 }).fuel)}円`)])),
  'nenpi-commute': () => table(['片道の距離', '1か月の非課税の上限'], COMMUTE_LIMITS.map(([from, limit], i) => {
    const next = COMMUTE_LIMITS[i + 1]?.[0];
    return [i === 0 ? `${next}km未満` : next ? `${from}km以上${next}km未満` : `${from}km以上`, limit ? `${n(limit)}円` : 'なし（全額課税）'];
  })),
  'hensachi-table': () => table(['偏差値', '上から', '1,000人中'], [80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30].map((h) => { const p = topPercent(h); return [h, `${p < 1 ? p.toFixed(2) : p.toFixed(1)}%`, `約${n(Math.max(1, p * 10))}番`]; })),
};
