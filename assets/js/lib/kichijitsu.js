// 一粒万倍日と天赦日（暦注。民間の暦の習わし）。DOM に触らない純粋関数。日付は日本の日付（UTCの0時のミリ秒）。
// 決め方は国立国会図書館「日本の暦」の解説（https://www.ndl.go.jp/koyomi/chapter3/s6.html と s5.html）で知られるもの。
// 月は二十四節気の節で区切る「節月」（立春から1月、啓蟄から2月…）。節の日付は tsuki.js の計算。
import { sekki, dayOf } from './tsuki.js';
const DAY = 86400000;
const BRANCH = '子丑寅卯辰巳午未申酉戌亥';
// 節の名前と、その節月に一粒万倍日になる日の十二支
const SETSU = [['小寒', '子卯'], ['立春', '丑午'], ['啓蟄', '寅酉'], ['清明', '子卯'], ['立夏', '卯辰'], ['芒種', '巳午'], ['小暑', '午酉'], ['立秋', '子未'], ['白露', '卯申'], ['寒露', '午酉'], ['立冬', '酉戌'], ['大雪', '亥子']];
// 天赦日：季節の始まりの節と、その季節の天赦の日の干支（六十干支で甲子を0とする番号）
const TENSHA = { 立春: 14, 立夏: 30, 立秋: 44, 立冬: 0 }; // 戊寅・甲午・戊申・甲子
/** その日の干支の番号（甲子＝0〜癸亥＝59）。 */
export const dayKanshi = (t) => (((Math.floor(t / DAY) + 2440588 + 49) % 60) + 60) % 60;
const cache = new Map();
function setsu(year) {
  if (!cache.has(year)) {
    const all = sekki(year);
    cache.set(year, SETSU.map(([name, br]) => ({ name, br, at: dayOf(all.find((s) => s.name === name).at) })));
  }
  return cache.get(year);
}
/** { manbai, tensha }。その日が一粒万倍日・天赦日かどうか。 */
export function kichijitsu(t) {
  const y = new Date(t).getUTCFullYear();
  if (!Number.isFinite(t)) throw new Error('日付を入れてください');
  const list = [...setsu(y - 1), ...setsu(y)].filter((s) => s.at <= t);
  const now = list.at(-1);
  const season = list.filter((s) => s.name in TENSHA).at(-1).name;
  const k = dayKanshi(t);
  return { manbai: now.br.includes(BRANCH[k % 12]), tensha: TENSHA[season] === k };
}
/** year年の一粒万倍日と天赦日の日付（古い順）。 */
export function kichijitsuList(year) {
  const manbai = [], tensha = [];
  for (let t = Date.UTC(year, 0, 1); t <= Date.UTC(year, 11, 31); t += DAY) {
    const k = kichijitsu(t);
    if (k.manbai) manbai.push(t);
    if (k.tensha) tensha.push(t);
  }
  return { manbai, tensha };
}
