// お彼岸・土用・雑節の日付。DOM に触らない純粋関数。日付は UTC の時刻値（ミリ秒）。
// 太陽の位置の計算は tsuki.js。国立天文台「暦要項」の2026・2027年の値と突き合わせて確認（tests/higan.test.mjs）。
import { solar, dayOf } from './tsuki.js';
const DAY = 86400000;
export const YEARS = [2026, 2027, 2028, 2029, 2030, 2031, 2032];
/** 暦要項で確かめた最後の年。これより後は計算による見込み（正式には前の年の2月に発表される）。 */
export const FIXED_TO = 2027;
const at = (year, deg) => dayOf(solar(year, deg));
/** 日の十二支（0＝子、1＝丑 …）。1970年1月1日は巳の日。 */
export const eto = (t) => ((Math.floor(t / DAY) + 5) % 12 + 12) % 12;
export const ETO = [...'子丑寅卯辰巳午未申酉戌亥'];

/** 春と秋のお彼岸 { name, from, mid, to }。春分・秋分の日をはさむ7日間。 */
export const higan = (year) => [['春', 0], ['秋', 180]].map(([name, deg]) => { const mid = at(year, deg); return { name, from: mid - 3 * DAY, mid, to: mid + 3 * DAY }; });

// 間日（まび）の十二支は習わし
const DOYO = [['冬', 297, 315, '立春', '寅卯巳'], ['春', 27, 45, '立夏', '巳午酉'], ['夏', 117, 135, '立秋', '卯辰申'], ['秋', 207, 225, '立冬', '未酉亥']];
/** 4つの季節の土用 { name, from, to, next, nextAt, ushi, mabi }。立春・立夏・立秋・立冬の前の日まで。 */
export const doyo = (year) => DOYO.map(([name, a, b, next, free]) => {
  const from = at(year, a), nextAt = at(year, b), to = nextAt - DAY, days = [];
  for (let t = from; t <= to; t += DAY) days.push(t);
  return { name, from, to, next, nextAt, ushi: days.filter((t) => eto(t) === 1), mabi: days.filter((t) => free.includes(ETO[eto(t)])), free };
});
/** 八十八夜・入梅・半夏生・二百十日。 */
export const zassetsu = (year) => [
  { name: '八十八夜', at: at(year, 315) + 87 * DAY }, { name: '入梅', at: at(year, 80) },
  { name: '半夏生', at: at(year, 100) }, { name: '二百十日', at: at(year, 315) + 209 * DAY },
];
/** その日がお彼岸・土用に入るか。 */
export function check(t) {
  const y = new Date(t).getUTCFullYear();
  if (!YEARS.includes(y)) throw new Error(`${YEARS[0]}〜${YEARS.at(-1)}年の日付を入れてください`);
  const inside = (r) => t >= r.from && t <= r.to, d = doyo(y).find(inside) ?? null;
  return { higan: higan(y).find(inside) ?? null, doyo: d, mabi: Boolean(d?.mabi.includes(t)), ushi: Boolean(d?.ushi.includes(t)), eto: ETO[eto(t)] };
}
