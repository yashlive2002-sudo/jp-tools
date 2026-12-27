import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { higan, doyo, zassetsu, check, eto, YEARS } from '../assets/js/lib/higan.js';
import { solar } from '../assets/js/lib/tsuki.js';
import { HOLIDAYS } from '../assets/js/lib/holidays.js';
import { parse } from '../assets/js/lib/bunsu.js';
import { parseNumbers } from '../assets/js/lib/heikin.js';
import { parseRatio } from '../assets/js/lib/hi.js';
import { parseShifts } from '../assets/js/lib/baito.js';
const md = (t) => { const d = new Date(t); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };

test('国立天文台の暦要項（2026・2027年）と同じ日', () => {
  assert.deepEqual(higan(2026).map((h) => md(h.from)), ['3/17', '9/20']);
  assert.deepEqual(higan(2027).map((h) => [h.from, h.mid, h.to].map(md)), [['3/18', '3/21', '3/24'], ['9/20', '9/23', '9/26']]);
  assert.deepEqual(doyo(2026).map((d) => md(d.from)), ['1/17', '4/17', '7/20', '10/20']);
  assert.deepEqual(doyo(2027).map((d) => [md(d.from), md(d.nextAt)]), [['1/17', '2/4'], ['4/17', '5/6'], ['7/20', '8/8'], ['10/21', '11/8']]);
  assert.deepEqual(zassetsu(2026).map((z) => md(z.at)), ['5/2', '6/11', '7/2', '9/1']);
  assert.deepEqual(zassetsu(2027).map((z) => md(z.at)), ['5/2', '6/11', '7/2', '9/1']);
});
test('お彼岸の中日は祝日の春分の日・秋分の日', () => {
  for (const y of [2026, 2027]) assert.deepEqual(higan(y).map((h) => HOLIDAYS[new Date(h.mid).toISOString().slice(0, 10)]), ['春分の日', '秋分の日']);
});
test('日の十二支と土用の丑の日', () => {
  assert.equal(eto(Date.UTC(2000, 0, 1)), 6); // 戊午の日
  assert.deepEqual(doyo(2026)[2].ushi.map(md), ['7/26']);
  assert.deepEqual(doyo(2027)[2].ushi.map(md), ['7/21', '8/2']);
  assert.deepEqual(doyo(2026)[2].mabi.map(md), ['7/21', '7/28', '7/29', '8/2']);
});
// 国立天文台 暦要項「二十四節気および雑節」の時刻（黄経:月/日_時:分）
const YOKO = {
  2026: '285:1/5_17:23 300:1/20_10:45 315:2/4_5:02 330:2/19_0:52 345:3/5_22:59 0:3/20_23:46 15:4/5_3:40 30:4/20_10:39 45:5/5_20:49 60:5/21_9:37 75:6/6_0:48 90:6/21_17:25 105:7/7_10:57 120:7/23_4:13 135:8/7_20:43 150:8/23_11:19 165:9/7_23:41 180:9/23_9:05 195:10/8_15:29 210:10/23_18:38 225:11/7_18:52 240:11/22_16:23 255:12/7_11:53 270:12/22_5:50 297:1/17_12:03 27:4/17_9:01 80:6/11_6:14 100:7/2_5:04 117:7/20_0:48 207:10/20_18:13',
  2027: '285:1/5_23:10 300:1/20_16:30 315:2/4_10:46 330:2/19_6:33 345:3/6_4:40 0:3/21_5:25 15:4/5_9:17 30:4/20_16:18 45:5/6_2:25 60:5/21_15:18 75:6/6_6:26 90:6/21_23:11 105:7/7_16:37 120:7/23_10:05 135:8/8_2:27 150:8/23_17:14 165:9/8_5:28 180:9/23_15:02 195:10/8_21:17 210:10/24_0:33 225:11/8_0:39 240:11/22_22:16 255:12/7_17:38 270:12/22_11:42 297:1/17_17:46 27:4/17_14:36 80:6/11_11:50 100:7/2_10:49 117:7/20_6:37 207:10/21_0:10',
};
test('太陽の位置の時刻は、暦要項と1.1分以内でそろう', () => {
  for (const [y, list] of Object.entries(YOKO)) for (const x of list.split(' ')) {
    const [, deg, m, d, h, min] = /^(\d+):(\d+)\/(\d+)_(\d+):(\d+)$/.exec(x).map(Number);
    const diff = Math.abs(solar(Number(y), deg) - Date.UTC(y, m - 1, d, h, min)) / 6e4; assert.ok(diff <= 1.1, `${y}年 ${deg}度 ${diff}分`);
  }
});
test('見込みの年も、計算の誤差（1.1分以内）では日が変わらない', () => {
  for (const y of YEARS) for (const deg of [0, 180, 297, 315, 27, 45, 117, 135, 207, 225, 80, 100]) {
    const m = (solar(y, deg) % 864e5) / 6e4; assert.ok(m > 1.1 && m < 1438.9, `${y}年 ${deg}度 ${m}分`);
  }
});
test('その日の判定', () => {
  assert.equal(check(Date.UTC(2027, 2, 17)).higan, null); assert.equal(check(Date.UTC(2027, 2, 18)).higan.name, '春'); assert.equal(check(Date.UTC(2027, 2, 25)).higan, null);
  assert.equal(check(Date.UTC(2027, 6, 19)).doyo, null); assert.ok(check(Date.UTC(2027, 6, 21)).ushi); assert.equal(check(Date.UTC(2027, 7, 8)).doyo, null);
  assert.throws(() => check(Date.UTC(2033, 0, 1)));
});
test('ページの表が計算と同じ', () => {
  const html = readFileSync(new URL('../pages/higan.html', import.meta.url), 'utf8'), j = (t) => { const d = new Date(t); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}）`; };
  for (const y of [2026, 2027]) {
    for (const h of higan(y)) assert.ok(html.includes(`<tr><th>${y}年 ${h.name}</th><td>${j(h.from)}</td><td>${j(h.mid)}</td><td>${j(h.to)}</td></tr>`), `${y}${h.name}`);
    for (const d of doyo(y)) assert.ok(html.includes(`<tr><th>${y}年 ${d.name}</th><td>${j(d.from)}</td><td>${j(d.to)}</td><td>${d.ushi.map(j).join('<br>')}</td></tr>`), `${y}${d.name}土用`);
  }
});
test('貼り付け：帯分数の1文字の分数、万・千、対、翌日の時刻', () => {
  const f = (s) => { const r = parse(s); return `${r.n}/${r.d}`; };
  assert.equal(f('2½'), '5/2'); assert.equal(f('½'), '1/2'); assert.equal(f('1 ¾'), '7/4'); assert.equal(f('-1⅔'), '-5/3'); assert.equal(f('12⅛'), '97/8');
  assert.deepEqual(parseNumbers('1万4000円\n2万円、1.8万円'), [14000, 20000, 18000]);
  assert.deepEqual(parseNumbers('1万4,000円 800円'), [14000, 800]); assert.deepEqual(parseNumbers('1万,2万'), [10000, 20000]); assert.deepEqual(parseNumbers('3千円,1,200円'), [3000, 1200]);
  assert.throws(() => parseNumbers('1万円 5個')); assert.throws(() => parseNumbers('約5万'));
  assert.deepEqual(parseRatio('1.5対2'), [1.5, 2]); assert.deepEqual(parseRatio('1920x1080'), [1920, 1080]); assert.deepEqual(parseRatio('1,920×1,080'), [1920, 1080]);
  assert.deepEqual(parseShifts('12/1 22:00-翌5:00\n12月1日 9:00-17:30 休憩1時間\n9:00-18:00 休憩1時間15分').map((s) => [s.start, s.end, s.rest]), [[1320, 300, 0], [540, 1050, 60], [540, 1080, 75]]);
});
