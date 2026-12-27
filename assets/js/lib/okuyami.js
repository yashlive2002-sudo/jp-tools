// 家族が亡くなったあとの手続きの期限。DOM に触らない純粋関数。日付は UTC の0時のミリ秒。
// 出典（2026年12月に確認）：死亡届 7日（知った日を1日目と数える。中野区・西宮市・横浜市）、世帯主の変更 14日（中野区）、相続放棄 3か月（裁判所）、
// 準確定申告 4か月（国税庁 No.2022）、青色申告の引き継ぎ（No.2070）、相続税 10か月（No.4205）、埋葬料 2年（協会けんぽ）、葬祭費 2年（中野区・西宮市）、
// 死亡一時金 2年・未支給年金と遺族年金 5年（日本年金機構「年金の時効」）、相続登記 3年（法務省の案内）。
import { addDays } from './dates.js';
import { holidayName } from './holidays.js';

/** t の翌日から n か月の最後の日。応じる日がない月は、その月の末日。 */
export function monthsEnd(t, n) {
  const s = new Date(addDays(t, 1)), y = s.getUTCFullYear(), m = s.getUTCMonth() + n, d = s.getUTCDate(), dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return d > dim ? Date.UTC(y, m, dim) : Date.UTC(y, m, d - 1);
}
/** 土日・祝日・年末年始（12/29〜1/3）なら、次の平日。祝日のデータは2026〜2027年だけ。 */
export function nextOpen(t) {
  for (let x = t; ; x = addDays(x, 1)) { const d = new Date(x), w = d.getUTCDay(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); if (w !== 0 && w !== 6 && !(md >= 1229 || md <= 103) && !holidayName(x)) return x; }
}
export const HOKEN = { kaisha: '会社の健康保険', kokuho: '国民健康保険', kouki: '後期高齢者医療' };

/** died は亡くなったことを知った日（ふつうは亡くなった日）。該当する手続きを期限の早い順に返す。 */
export function okuyami({ died, hoken = 'kokuho', pension = false, work = false, blue = false, house = false }) {
  if (!Number.isFinite(died)) throw new Error('亡くなった日を入れてください'); if (!(hoken in HOKEN)) throw new Error('健康保険を選んでください');
  const y = new Date(died).getUTCFullYear(), m = new Date(died).getUTCMonth() + 1; if (y < 2015 || y > 2100) throw new Error('2015年〜2100年の日付を入れてください');
  const list = [
    { key: 'todoke', kind: 'must', date: addDays(died, 6), open: true },
    { key: 'setai', kind: 'must', date: addDays(died, 13) }, // 数え始めの日が手続きで違うので、1日早いほう
    { key: 'hoki', kind: 'choose', date: monthsEnd(died, 3) },
    { key: 'zei', kind: 'must', date: monthsEnd(died, 10), open: true },
    { key: hoken === 'kaisha' ? 'maiso' : 'sosai', kind: 'get', date: monthsEnd(died, 24) },
    { key: 'ichijikin', kind: 'get', date: monthsEnd(died, 24) },
    { key: 'izoku', kind: 'get', date: monthsEnd(died, 60) },
  ];
  if (work) list.push({ key: 'jun', kind: 'must', date: monthsEnd(died, 4), open: true });
  if (work && blue) list.push({ key: 'ao', kind: 'choose', open: true, date: m <= 8 ? monthsEnd(died, 4) : m <= 10 ? Date.UTC(y, 11, 31) : Date.UTC(y + 1, 1, 15) });
  if (house) list.push({ key: 'touki', kind: 'must', date: monthsEnd(died, 36) });
  if (pension) { list.push({ key: 'mishikyu', kind: 'get', date: monthsEnd(died, 60) }); list.splice(list.findIndex((x) => x.key === 'ichijikin'), 1); } // 老齢・障害基礎年金を受けていた人には死亡一時金がない
  return list.map((x) => ({ ...x, moved: x.open && nextOpen(x.date) !== x.date ? nextOpen(x.date) : null })).sort((a, b) => a.date - b.date);
}
