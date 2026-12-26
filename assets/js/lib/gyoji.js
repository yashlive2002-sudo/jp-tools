// 赤ちゃん・子どもの行事の日。DOM に触らない純粋関数。日付は UTC 0時のミリ秒。生まれた日を1日目と数える。
import { shiftMonths, elementaryEntryYear } from './dates.js';
const DAY = 864e5;
export const nth = (birth, n) => birth + (n - 1) * DAY;
/** 生まれた日より後の、最初の節句。女の子は3月3日、男の子は5月5日。 */
export function sekku(birth, sex) {
  const y = new Date(birth).getUTCFullYear(), at = (v) => (sex === 'girl' ? Date.UTC(v, 2, 3) : Date.UTC(v, 4, 5));
  return at(y) > birth ? at(y) : at(y + 1);
}
/** 七五三の年。満は生まれ年＋年齢、数えはその1年前。 */
export const shichigosan = (year, sex) => (sex === 'girl' ? [3, 7] : [3, 5]).map((age) => ({ age, man: year + age, kazoe: year + age - 1 }));
export function gyoji(birth, sex) {
  return {
    days: [
      { name: 'お七夜', note: '7日目', date: nth(birth, 7) },
      { name: 'お宮参り', note: sex === 'girl' ? '32日目' : '31日目', date: nth(birth, sex === 'girl' ? 32 : 31) },
      { name: 'お食い初め', note: '100日目', date: nth(birth, 100) },
      { name: 'ハーフバースデー', note: '6か月', date: shiftMonths(birth, 6) },
      { name: '初節句', note: sex === 'girl' ? '桃の節句' : '端午の節句', date: sekku(birth, sex) },
      { name: '1歳の誕生日', note: '', date: shiftMonths(birth, 12) },
    ].sort((a, b) => a.date - b.date),
    shichigosan: shichigosan(new Date(birth).getUTCFullYear(), sex), school: elementaryEntryYear(birth),
  };
}
