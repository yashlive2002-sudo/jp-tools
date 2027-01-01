import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generators } from '../scripts/generators.mjs';
import { HOLIDAYS } from '../assets/js/lib/holidays.js';

test('2027年の営業日数の早見表は、曜日と祝日から数え直した日数と一致する', () => {
  const a = Array(12).fill(0), b = Array(12).fill(0);
  for (let t = Date.UTC(2027, 0, 1); t <= Date.UTC(2027, 11, 31); t += 864e5) {
    const d = new Date(t), w = d.getUTCDay(), iso = d.toISOString().slice(0, 10), m = d.getUTCMonth(), md = iso.slice(5);
    if (w === 0 || w === 6 || HOLIDAYS[iso]) continue;
    a[m] += 1;
    if (!(md >= '12-29' || md <= '01-03')) b[m] += 1;
  }
  const rows = [...generators['eigyobi-2027']().matchAll(/<tr><th>(.+?)<\/th><td>\d+日<\/td><td>(\d+)日<\/td><td>(\d+)日<\/td>/g)];
  assert.equal(rows.length, 13);
  rows.slice(0, 12).forEach((r, i) => assert.deepEqual([Number(r[2]), Number(r[3])], [a[i], b[i]], r[1]));
  // 本文に書いた年間の日数（営業日245日・年間休日120日、年末年始も休むと123日）
  assert.deepEqual([rows[12][2], rows[12][3]], ['245', '242']);
});
