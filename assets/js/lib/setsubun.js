// 節分の日・恵方・食べる豆の数。DOM に触らない純粋関数。
import { parseISODate, age, kazoeAge } from './dates.js';

/** 国立天文台の暦要項で確かめた節分の日（立春の前の日）。 */
export const SETSUBUN = { 2025: '2025-02-02', 2026: '2026-02-03', 2027: '2027-02-03' };

const E = { name: '東北東', fine: '東北東やや東', deg: 75 }, W = { name: '西南西', fine: '西南西やや西', deg: 255 };
const S = { name: '南南東', fine: '南南東やや南', deg: 165 }, N = { name: '北北西', fine: '北北西やや北', deg: 345 };
// 十干の順（甲乙丙丁戊己庚辛壬癸）。習わしで決まった4つの方角をくり返す。
const EHOU = [E, W, S, N, S, E, W, S, N, S];
/** year 年の節分の恵方。 */
export const ehou = (year) => EHOU[(((year - 4) % 10) + 10) % 10];

/**
 * birth（YYYY-MM-DD）の人の、year 年の節分の時点の年齢と豆の数。
 * hard が false の人（満5歳以下）には、硬い豆を食べさせない。
 */
export function mame(birth, year) {
  const b = parseISODate(birth), on = SETSUBUN[year] ? parseISODate(SETSUBUN[year]) : null;
  if (on === null) throw new Error('この年の節分の日は、まだ確かめられていません');
  if (/^\d{4}-/.test(birth) && Number(birth.slice(0, 4)) < 1900) throw new Error('1900年より後の生年月日を入れてください');
  if (b === null) throw new Error('生年月日を入れてください');
  if (b > on) throw new Error(`${year}年の節分より後に生まれた日です`);
  const man = age(b, on);
  return { man, plus: man + 1, kazoe: kazoeAge(b, on), hard: man >= 6 };
}
