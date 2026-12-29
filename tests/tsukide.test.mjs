import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { moonTimes, direction, YEAR_FROM, YEAR_TO } from '../assets/js/lib/tsukide.js';
import { hm, PLACES } from '../assets/js/lib/hinode.js';
const nao = JSON.parse(readFileSync(new URL('./nao-tsukide.json', import.meta.url)));
const mins = (s) => s.split(':').reduce((a, b) => a * 60 + Number(b), 0);
const of = (name, y, m, d) => { const [, , lat, lon] = PLACES.find((p) => p[1] === name); return moonTimes(Date.UTC(y, m - 1, d), lat, lon); };

test('根室・東京・鹿児島・那覇の月の出・南中・月の入りは、国立天文台と1分以内。起こらない日も一致', () => {
  assert.ok(nao.days.length >= 384);
  for (const [i, y, m, d, rise, south, set, riseAz, alt, setAz] of nao.days) {
    const x = moonTimes(Date.UTC(y, m - 1, d), PLACES[i][2], PLACES[i][3]), label = `${PLACES[i][1]} ${y}/${m}/${d}`;
    for (const [want, got] of [[rise, x.rise], [south, x.south], [set, x.set]]) {
      if (want === null) assert.equal(got, null, label);
      else assert.ok(got !== null && Math.abs(mins(hm(got)) - mins(want)) <= 1, `${label} ${want} ${got && hm(got)}`);
    }
    if (rise !== null) assert.ok(Math.abs(x.riseAz - Number(riseAz)) < 0.1, label);
    if (set !== null) assert.ok(Math.abs(x.setAz - Number(setAz)) < 0.1, label);
    if (south !== null) assert.ok(Math.abs(x.altitude - Number(alt)) < 0.15, label);
  }
});
test('本文に書いた時刻と、月の出がない日', () => {
  assert.equal(hm(of('東京', 2027, 9, 15).rise), '17:17');
  assert.equal(of('東京', 2027, 1, 29).rise, null);
  assert.equal(of('東京', 2027, 1, 22).south, null);
});
test('日付の範囲と方角', () => {
  assert.throws(() => moonTimes(Date.UTC(YEAR_FROM - 1, 11, 31), 35, 139));
  assert.throws(() => moonTimes(Date.UTC(YEAR_TO + 1, 0, 1), 35, 139));
  assert.throws(() => moonTimes(NaN, 35, 139));
  assert.deepEqual([0, 90, 180, 270, 359].map(direction), ['北', '東', '南', '西', '北']);
});
