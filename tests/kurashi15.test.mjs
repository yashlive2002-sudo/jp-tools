import test from 'node:test';
import assert from 'node:assert/strict';
import { amida, rungs, trace, fillGoals } from '../assets/js/lib/amida.js';
import { wallpaper, paint, floor } from '../assets/js/lib/naiso.js';
import { LISTS, template, parse } from '../assets/js/lib/mochimono.js';

const lcg = (seed) => { let s = seed; return (n) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); }; };

test('あみだ：横線の決まりと、だれも同じ行き先にならないこと', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const n = 2 + (seed % 19), rows = rungs(n, lcg(seed)), used = Array(n - 1).fill(0);
    for (const row of rows) { assert.ok(row.length); row.forEach((c, i) => { used[c]++; assert.ok(c >= 0 && c < n - 1); if (i) assert.ok(c - row[i - 1] > 1); }); }
    assert.ok(used.every((u) => u >= 2));
    assert.deepEqual(Array.from({ length: n }, (_, i) => trace(rows, i).at(-1)).sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i));
  }
  assert.deepEqual(trace([[0], [1], [0]], 0), [0, 1, 2, 2]);
});
test('あみだ：結果は下に並んだ行き先と一致し、当たる確率にかたよりがない', () => {
  const names = ['A', 'B', 'C', 'D'], hit = { A: 0, B: 0, C: 0, D: 0 }, rand = lcg(77), N = 20000;
  for (let i = 0; i < N; i++) {
    const r = amida(names, ['当たり'], rand);
    assert.equal(r.result.filter((x) => x.goal === '当たり').length, 1);
    hit[r.result.find((x) => x.goal === '当たり').name]++;
  }
  for (const k of names) assert.ok(Math.abs(hit[k] / N - 0.25) < 0.015, `${k} ${hit[k]}`);
  assert.deepEqual(fillGoals(3, ['当たり']), ['当たり', 'はずれ', 'はずれ']);
  assert.throws(() => fillGoals(2, ['a', 'b', 'c']), /多く/); assert.throws(() => fillGoals(1, []), /2〜20人/); assert.throws(() => fillGoals(21, []), /2〜20人/);
});

test('壁紙：枚数と長さ、割り切れるときに1枚増えないこと', () => {
  assert.deepEqual(wallpaper({ around: 12.6, height: 2.4 }), { sheets: 14, each: 2.5, total: 35 }); // 12.6÷0.9 はちょうど14
  assert.deepEqual(wallpaper({ around: 12.7, height: 2.4 }), { sheets: 15, each: 2.5, total: 37.5 });
  assert.deepEqual(wallpaper({ around: 3.6, height: 2.4, repeat: 0.64 }), { sheets: 4, each: 2.56, total: 10.24 });
  for (let k = 1; k <= 200; k++) assert.equal(wallpaper({ around: Math.round(k * 90) / 100, height: 2.4 }).sheets, k);
  assert.throws(() => wallpaper({ around: 0, height: 2.4 }), /壁の長さ/);
});
test('ペンキと床', () => {
  assert.deepEqual(paint({ around: 12, height: 2.4, open: 4.8, canArea: 6 }), { area: 24, cans: 4 });
  assert.equal(paint({ around: 12, height: 2.4, open: 4.8, ceiling: 0.1, canArea: 6 }).cans, 5);
  assert.throws(() => paint({ around: 1, height: 2, open: 3, canArea: 5 }), /大きく/);
  assert.deepEqual(floor({ w: 2.7, d: 3.6, tw: 0.45, td: 0.45, spare: 5, box: 20 }), { area: 9.72, cols: 6, rows: 8, grid: 48, need: 51, boxes: 3 });
  assert.equal(floor({ w: 2.7, d: 3.6, tw: 0.45, td: 0.45, spare: 0 }).need, 48);
  assert.equal(floor({ w: 2, d: 2, tw: 0.2, td: 0.2, spare: 10 }).need, 110);
});

test('持ち物：どのひな形も読めて、同じ物が重ならない', () => {
  for (const k of Object.keys(LISTS)) {
    const g = parse(template(k, 2)), items = g.flatMap((x) => x.items);
    assert.ok(g.length >= 3 && items.length >= 20, k); assert.equal(new Set(items).size, items.length, k);
    assert.ok(g.every((x) => x.title && x.items.length)); assert.ok(!template(k, 2).includes('#'));
  }
  assert.ok(template('trip', 3).includes('下着 4組')); assert.ok(template('trip', 3).includes('着替え（3泊分）'));
  assert.deepEqual(parse('水筒\n■ 服\n・帽子\n\n□ 上着'), [{ title: '', items: ['水筒'] }, { title: '服', items: ['帽子', '上着'] }]);
  assert.throws(() => parse('■ 服'), /1行に1つ/); assert.throws(() => template('trip', 0), /泊数/);
});
