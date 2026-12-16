// ページ内の <!--gen:名前--> に差し込むHTMLを作る。ビルドした年を基準にするので、年が変わっても古くならない。
import { erasOfYear } from '../assets/js/lib/wareki.js';
import { eto, parseISODate, weekday } from '../assets/js/lib/dates.js';
import { HOLIDAYS } from '../assets/js/lib/holidays.js';
import { fromExcluded, fromIncluded } from '../assets/js/lib/shohizei.js';
import { KENPO_RATES_R8, KAIGO_RATE, SHIENKIN_RATE } from '../assets/js/lib/tedori.js';
import { discount, toBuai } from '../assets/js/lib/percent.js';
import { MIN_WAGE_R8, MIN_WAGE_AVG_R8, workHours, convertPay } from '../assets/js/lib/jikyu.js';

const pct = (bp) => `${(bp / 100).toFixed(2)}%`;

const buildYear = () => new Date().getFullYear();

export const generators = {
  'waribiki-table': () => {
    const prices = [500, 980, 1000, 1500, 1980, 2980, 3000, 5000, 9800, 10000, 19800, 30000];
    const rates = [10, 15, 20, 30, 40, 50];
    const y = (n) => `${n.toLocaleString('ja-JP')}円`;
    const head = rates.map((r) => `<th>${r}%引き<br>（${toBuai(r).text}引）</th>`).join('');
    const rows = prices.map((p) => `<tr><td>${y(p)}</td>${rates.map((r) => `<td>${y(discount(p, r).after)}</td>`).join('')}</tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>もとの価格</th>${head}</tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'wareki-table': () => {
    const cur = buildYear();
    let rows = '';
    for (let y = cur + 1; y >= 1926; y--) {
      const w = erasOfYear(y).map((e) => e.label).join(' / ');
      const e = eto(y);
      rows += `<tr><td>${y}年</td><td>${w}</td><td>${e.branch}（${e.animal}）</td><td>${cur - y >= 0 ? `${cur - y}歳` : '—'}</td></tr>\n`;
    }
    return `<div class="table-wrap"><table><thead><tr><th>西暦</th><th>和暦</th><th>干支</th><th>${cur}年の誕生日後の年齢</th></tr></thead><tbody>\n${rows}</tbody></table></div>`;
  },
  'holiday-table': () => {
    const rows = Object.entries(HOLIDAYS).map(([iso, name]) => {
      const [y, m, d] = iso.split('-').map(Number);
      return `<tr><td>${y}年${m}月${d}日（${weekday(parseISODate(iso))}）</td><td>${name}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>日付</th><th>祝日・休日</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'pref-options': () => Object.keys(KENPO_RATES_R8).map((p) => `<option>${p}</option>`).join(''),
  'kenpo-rate-table': () => {
    const rows = Object.entries(KENPO_RATES_R8).map(([p, r]) =>
      `<tr><td>${p}</td><td>${pct(r)}</td><td>${pct(r + KAIGO_RATE)}</td></tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>都道府県</th><th>健康保険料率</th><th>40〜64歳（介護保険料を含む）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      `<p class="small">このほかに子ども・子育て支援金（全国一律${pct(SHIENKIN_RATE)}）がかかります。</p>`;
  },
  'shohizei-table': () => {
    const amounts = [100, 300, 500, 1000, 1500, 2000, 3000, 5000, 10000, 30000, 50000, 100000];
    const y = (n) => `${n.toLocaleString('ja-JP')}円`;
    // f は計算関数、k は表に出す側（税込価格 incl か 税抜価格 excl）
    const rows = (f, k) => amounts.map((a) => {
      const t = f(a, 10), e = f(a, 8);
      return `<tr><td>${y(a)}</td><td>${y(t[k])}（税 ${y(t.tax)}）</td><td>${y(e[k])}（税 ${y(e.tax)}）</td></tr>`;
    }).join('\n');
    return `<h3>税抜価格 → 税込価格</h3><div class="table-wrap"><table><thead><tr><th>税抜価格</th><th>10%の税込価格</th><th>8%の税込価格</th></tr></thead><tbody>\n${rows(fromExcluded, 'incl')}\n</tbody></table></div>` +
      `<h3>税込価格 → 税抜価格（消費税額は1円未満切り捨て）</h3><div class="table-wrap"><table><thead><tr><th>税込価格</th><th>10%の場合の税抜価格</th><th>8%の場合の税抜価格</th></tr></thead><tbody>\n${rows(fromIncluded, 'excl')}\n</tbody></table></div>`;
  },
  'minwage-options': () => Object.keys(MIN_WAGE_R8).map((p) => `<option>${p}</option>`).join(''),
  'minwage-table': () => {
    const y = (n) => `${Math.round(n).toLocaleString('ja-JP')}円`;
    const md = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}月${d}日`; };
    const rows = Object.entries(MIN_WAGE_R8).map(([p, [a, from, prev]]) =>
      `<tr><td>${p}</td><td>${y(a)}</td><td>${md(from)}</td><td>${y(prev)}</td><td>${y(a * 160)}</td></tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>都道府県</th><th>最低賃金（時間額）</th><th>発効日（2026年）</th><th>改定前</th><th>月160時間働いた場合</th></tr></thead><tbody>\n${rows}\n` +
      `<tr><td>全国加重平均</td><td>${y(MIN_WAGE_AVG_R8)}</td><td>—</td><td>1,121円</td><td>${y(MIN_WAGE_AVG_R8 * 160)}</td></tr>\n</tbody></table></div>`;
  },
  'jikyu-table': () => {
    const h = workHours(8, 20, 'month');
    const y = (n) => `${Math.round(n).toLocaleString('ja-JP')}円`;
    const rows = [1000, 1100, 1200, 1300, 1400, 1500, 1600, 1800, 2000, 2500, 3000].map((w) => {
      const r = convertPay('hourly', w, h);
      return `<tr><td>${y(w)}</td><td>${y(r.daily)}</td><td>${y(r.monthly)}</td><td>${y(r.annual)}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>時給</th><th>日給（8時間）</th><th>月給（160時間）</th><th>年収（賞与なし）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'nenshu-table': () => {
    const h = workHours(8, 20, 'month');
    const y = (n) => `${Math.round(n).toLocaleString('ja-JP')}円`;
    const rows = [200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000].map((man) => {
      const a = convertPay('annual', man * 10000, h), b = convertPay('annual', man * 10000, h, (man * 10000) / 16 * 4);
      return `<tr><td>${man}万円</td><td>${y(a.monthly)}（時給 ${y(Math.floor(a.hourly))}）</td><td>${y(b.monthly)}（時給 ${y(Math.floor(b.hourly))}）</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>年収（額面）</th><th>賞与なし（12等分）</th><th>賞与あり（月給4か月分）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'build-year': () => String(buildYear()),
};
