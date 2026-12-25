// 加給年金（老齢厚生年金の家族手当）の額と期間の目安。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 日本年金機構「加給年金額と振替加算」（令和8年4月からの額）
import { parseISODate } from './dates.js';

export const SPOUSE = 243800, CHILD = 243800, CHILD3 = 81300;
/** 本人の生年月日（この日以後）と、配偶者の特別加算額。 */
export const TOKUBETSU = [['1943-04-02', 179900], ['1942-04-02', 143900], ['1941-04-02', 108000], ['1940-04-02', 71900], ['1934-04-02', 36000]];
/** 65歳に達する月（誕生日の前日の月）を、0年1月からの月数で返す。 */
export function month65(iso) {
  if (!parseISODate(iso)) throw new Error('生年月日を入れてください');
  const [y, m, d] = iso.split('-').map(Number);
  return (y + 65) * 12 + (m - 1) - (d === 1 ? 1 : 0);
}
export const ymOf = (n) => ({ year: Math.floor(n / 12), month: (n % 12) + 1 });
/** kids は、18歳になった年度の3月末までの子（障害のある子は20歳未満）の数。 */
export function kakyu({ self, spouse = '', long = true, spouseLong = false, kids = 0 }) {
  if (!Number.isInteger(kids) || kids < 0 || kids > 10) throw new Error('子の人数は0〜10で入れてください');
  const start = month65(self) + 1; // 受け取れるのは、65歳に達した月の翌月分から
  const extra = TOKUBETSU.find(([from]) => self >= from)?.[1] ?? 0;
  const child = Math.min(kids, 2) * CHILD + Math.max(0, kids - 2) * CHILD3;
  const out = { start, spouse: 0, child: long ? child : 0, months: 0, end: null, reason: '' };
  if (!long) out.reason = '厚生年金に入っていた期間が20年未満なので、加算されません';
  else if (spouse) {
    const end = month65(spouse);
    if (end < start) out.reason = '本人が65歳になるとき、配偶者も65歳になっているので、配偶者の分はつきません';
    else if (spouseLong) out.reason = '配偶者に、厚生年金20年以上の年金や障害年金を受け取る権利がある間は、配偶者の分は止まります';
    else Object.assign(out, { spouse: SPOUSE + extra, end, months: end - start + 1 });
  }
  out.total = Math.round((out.spouse * out.months) / 12);
  return out;
}
