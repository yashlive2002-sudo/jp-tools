// 四十九日・百か日・年忌法要の日取り。DOM に触らない純粋関数。日付は UTC のミリ秒。
// 数え方のならわし：亡くなった日を1日目とする（地域によっては前日を1日目とする）。三回忌からは「満の年数＋1」。
import { addDays, shiftMonths } from './dates.js';

export const DAYS = [[7, '初七日', 'しょなのか'], [14, '二七日', 'ふたなのか'], [21, '三七日', 'みなのか'], [28, '四七日', 'よなのか'], [35, '五七日', 'いつなのか'], [42, '六七日', 'むなのか'], [49, '四十九日', 'しじゅうくにち'], [100, '百か日', 'ひゃっかにち']];
/** [何回忌, 名前, 亡くなった年から数えて何年後か]。 */
export const YEARS = [[1, '一周忌', 1], [3, '三回忌', 2], [7, '七回忌', 6], [13, '十三回忌', 12], [17, '十七回忌', 16], [23, '二十三回忌', 22], [27, '二十七回忌', 26], [33, '三十三回忌', 32], [37, '三十七回忌', 36], [50, '五十回忌', 49]];

/** その日以前で、いちばん近い土曜か日曜。 */
export function weekendBefore(t) { const d = new Date(t).getUTCDay(); return d === 0 || d === 6 ? t : addDays(t, -d); }

/** death: 亡くなった日、eve: 前日を1日目と数えるか。 */
export function hoyo(death, { eve = false } = {}) {
  if (!Number.isFinite(death)) throw new Error('亡くなった日を入れてください');
  const off = eve ? 2 : 1;
  const days = DAYS.map(([n, name, yomi]) => ({ n, name, yomi, date: addDays(death, n - off) }));
  const years = YEARS.map(([n, name, after]) => ({ n, name, date: shiftMonths(death, after * 12) }));
  const d49 = days.find((x) => x.n === 49).date;
  // 初盆：四十九日が過ぎてから、最初に迎えるお盆（四十九日がお盆の入りより前なら、その年）
  const bon = (month) => { const y = new Date(d49).getUTCFullYear(), t = Date.UTC(y, month - 1, 13); return d49 < t ? t : Date.UTC(y + 1, month - 1, 13); };
  // 四十九日が「3か月目」にかかるか
  const m = (t) => new Date(t).getUTCFullYear() * 12 + new Date(t).getUTCMonth();
  return { days, years, bon7: bon(7), bon8: bon(8), threeMonths: m(d49) - m(death) >= 2 };
}
/** year 年に法要がある人の、亡くなった年。 */
export const diedIn = (year) => YEARS.map(([, name, after]) => ({ name, year: year - after }));
