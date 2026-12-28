// 二十四節気の日付と、季節のあいさつ状の時期。DOM に触らない純粋関数。日付は日本の日付（UTCの0時のミリ秒）。
// 太陽の位置の計算は tsuki.js。国立天文台「暦要項」の値と突き合わせて確認（tests/sekki.test.mjs・tests/tsuki.test.mjs）。
import { sekki, dayOf } from './tsuki.js';
const DAY = 86400000;
export const YEARS = [2026, 2027, 2028, 2029, 2030, 2031, 2032];
/** 暦要項で確かめた最後の年。これより後は計算による見込み。 */
export const FIXED_TO = 2027;
/** 読みと、名前の意味。 */
export const INFO = {
  小寒: ['しょうかん', '寒さがきびしくなり始める。寒の入り'], 大寒: ['だいかん', '一年でいちばん寒いころ'],
  立春: ['りっしゅん', '暦の上の春の始まり'], 雨水: ['うすい', '雪が雨に変わるころ'],
  啓蟄: ['けいちつ', '土の中の虫が動き出すころ'], 春分: ['しゅんぶん', '昼と夜の長さがほぼ同じ。春分の日'],
  清明: ['せいめい', '草木が芽ぶき、明るい季節'], 穀雨: ['こくう', '穀物を育てる雨が降るころ'],
  立夏: ['りっか', '暦の上の夏の始まり'], 小満: ['しょうまん', '草木が育ち、茂ってくるころ'],
  芒種: ['ぼうしゅ', '稲や麦など、穂の出る作物の種をまくころ'], 夏至: ['げし', '一年で昼がいちばん長いころ'],
  小暑: ['しょうしょ', '暑さが本格的になり始める'], 大暑: ['たいしょ', '一年でいちばん暑いとされるころ'],
  立秋: ['りっしゅう', '暦の上の秋の始まり'], 処暑: ['しょしょ', '暑さがおさまってくるころ'],
  白露: ['はくろ', '草に白い露がつくころ'], 秋分: ['しゅうぶん', '昼と夜の長さがほぼ同じ。秋分の日'],
  寒露: ['かんろ', '露が冷たく感じられるころ'], 霜降: ['そうこう', '霜が降り始めるころ'],
  立冬: ['りっとう', '暦の上の冬の始まり'], 小雪: ['しょうせつ', '雪が降り始めるころ'],
  大雪: ['たいせつ', '雪が多くなるころ'], 冬至: ['とうじ', '一年で昼がいちばん短いころ'],
};
const cache = new Map();
/** その年の二十四節気を日付の順に { name, yomi, note, at }（at は日付）。 */
export function list(year) {
  if (!cache.has(year)) cache.set(year, sekki(year).map((s) => ({ name: s.name, yomi: INFO[s.name][0], note: INFO[s.name][1], at: dayOf(s.at) })));
  return cache.get(year);
}
/** その日が入っている節気 now と、次の節気 next。today は、その日が節気の日かどうか。 */
export function around(t) {
  const y = new Date(t).getUTCFullYear();
  if (!Number.isFinite(t) || !YEARS.includes(y)) throw new Error(`${YEARS[0]}〜${YEARS.at(-1)}年の日付を入れてください`);
  const all = [y - 1, y, y + 1].flatMap(list), i = all.findIndex((s) => s.at > t);
  return { now: all[i - 1], next: all[i], today: all[i - 1].at === t, days: Math.round((all[i].at - t) / DAY) };
}
/** year年の季節のあいさつ状の時期（習わし。松の内は1月7日までとする地域の場合）。 */
export function greetings(year) {
  const at = (name) => list(year).find((s) => s.name === name).at;
  const marchFirst = Date.UTC(year, 2, 1);
  return [
    { name: '寒中見舞い', from: Date.UTC(year, 0, 8), to: at('立春') - DAY },
    { name: '余寒見舞い', from: at('立春'), to: marchFirst - DAY },
    { name: '暑中見舞い', from: at('小暑'), to: at('立秋') - DAY },
    { name: '残暑見舞い', from: at('立秋'), to: Date.UTC(year, 7, 31) },
  ];
}
