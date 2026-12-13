// ページ内の <!--gen:名前--> に差し込むHTMLを作る。ビルドした年を基準にするので、年が変わっても古くならない。
import { erasOfYear } from '../assets/js/lib/wareki.js';
import { eto, parseISODate, weekday } from '../assets/js/lib/dates.js';
import { HOLIDAYS } from '../assets/js/lib/holidays.js';

const buildYear = () => new Date().getFullYear();

export const generators = {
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
  'build-year': () => String(buildYear()),
};
