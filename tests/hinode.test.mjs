import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sunTimes, hm, minutes, PLACES, YEAR_FROM, YEAR_TO } from '../assets/js/lib/hinode.js';
const nao = JSON.parse(readFileSync(new URL('./nao-hinode.json', import.meta.url)));
const at = (i, y, m, d) => sunTimes(Date.UTC(y, m - 1, d), PLACES[i][2], PLACES[i][3]);

test('2027年の元日は、全地点の日の出・南中・日の入りが国立天文台と一致', () => {
  assert.equal(nao.gantan2027.length, PLACES.length);
  for (const [i, rise, noon, set] of nao.gantan2027) {
    const x = at(i, 2027, 1, 1);
    assert.deepEqual([hm(x.rise), hm(x.noon), hm(x.set)], [rise, noon, set], PLACES[i][1]);
  }
});
test('2028年の元日（ページの一覧）は、国立天文台と一致（鳥取の日の入りだけ1分違い）', () => {
  assert.equal(nao.gantan2028.length, PLACES.length);
  for (const [i, rise, noon, set] of nao.gantan2028) {
    const x = at(i, 2028, 1, 1);
    assert.deepEqual([hm(x.rise), hm(x.noon)], [rise, noon], PLACES[i][1]);
    assert.equal(hm(x.set), PLACES[i][1] === '鳥取' ? '17:00' : set, PLACES[i][1]);
  }
});
test('根室・東京・那覇の毎月15日（2026・2027年）。時刻、方位、南中高度', () => {
  assert.ok(nao.day15.length === 72);
  for (const [i, y, m, d, rise, riseAz, noon, alt, set, setAz] of nao.day15) {
    const x = at(i, y, m, d), label = `${PLACES[i][1]} ${y}/${m}/${d}`;
    assert.deepEqual([hm(x.rise), hm(x.noon), hm(x.set)], [rise, noon, set], label);
    assert.ok(Math.abs(x.riseAz - riseAz) < 0.06 && Math.abs(x.setAz - setAz) < 0.06 && Math.abs(x.noonAlt - alt) < 0.06, label);
  }
});
test('地点は47都道府県と根室・父島で、重複がない', () => {
  assert.equal(PLACES.length, 49);
  assert.equal(new Set(PLACES.map((p) => p[0])).size, 47);
  assert.equal(new Set(PLACES.map((p) => p[1])).size, 49);
});
test('本文に書いた時刻', () => {
  const rise = (name, y, m, d) => hm(at(PLACES.findIndex((p) => p[1] === name), y, m, d).rise);
  assert.deepEqual(['東京', '大阪', '札幌', '福岡', '那覇', '小笠原（父島）', '千葉', '水戸'].map((n) => rise(n, 2027, 1, 1)), ['6:50', '7:05', '7:06', '7:23', '7:17', '6:20', '6:49', '6:49']);
  const tokyo = (m, d) => at(PLACES.findIndex((p) => p[1] === '東京'), 2027, m, d);
  assert.deepEqual([hm(tokyo(12, 1).set), hm(tokyo(1, 7).rise), hm(tokyo(6, 14).rise), hm(tokyo(6, 30).set)], ['16:28', '6:51', '4:25', '19:01']);
});
test('jikan のFAQに書いた時間', async () => {
  const { sumDurations } = await import('../assets/js/lib/jikan.js');
  const { countBusinessDays } = await import('../assets/js/lib/holidays.js');
  assert.equal(sumDurations(Array(19).fill('8:00').join('\n')).total, 152 * 60);
  assert.equal(countBusinessDays(Date.UTC(2027, 0, 1), Date.UTC(2027, 0, 31), {}).business, 19);
});
test('日付の範囲と、昼の長さ', () => {
  assert.throws(() => sunTimes(Date.UTC(YEAR_FROM - 1, 11, 31), 35, 139));
  assert.throws(() => sunTimes(Date.UTC(YEAR_TO + 1, 0, 1), 35, 139));
  assert.throws(() => sunTimes(NaN, 35, 139));
  const x = at(13, 2028, 2, 29);
  assert.ok(x.rise < x.noon && x.noon < x.set);
  assert.equal(minutes(Date.UTC(2027, 0, 1, 6, 50), Date.UTC(2027, 0, 1, 16, 38)), 588);
});
