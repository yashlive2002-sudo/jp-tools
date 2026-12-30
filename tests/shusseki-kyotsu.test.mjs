import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { suspension, returnDay } from '../assets/js/lib/shusseki.js';
import { total, needed, parsePoint, fmt, SUBJECTS } from '../assets/js/lib/kyotsu.js';
import { formatISO } from '../assets/js/lib/dates.js';
const D = (s) => Date.parse(`${s}T00:00Z`);

test('出席停止：発症後5日と解熱後2日（幼児3日）の両方。本文の早見表と一致', () => {
  const html = readFileSync(new URL('../pages/shusseki.html', import.meta.url), 'utf8');
  const rows = [...html.matchAll(/<tr><th>(\d)日目<\/th><td>(\d+)日目から<\/td><td>(\d+)日目から<\/td><\/tr>/g)].map((m) => m.slice(1).map(Number));
  assert.equal(rows.length, 6);
  for (const [d, a, b] of rows) assert.deepEqual([returnDay('flu', false, d), returnDay('flu', true, d)], [a, b]);
});
test('出席停止：1日ずつ数えた結果と一致（条件を満たさない日を順に進める）', () => {
  const need = { flu: [2, 3], covid: [1, 1] };
  for (const kind of ['flu', 'covid']) for (const infant of [false, true]) for (let w = 0; w <= 14; w++) {
    let day = 0;
    while (!(day - 5 > 0 && day - w > need[kind][Number(infant)])) day++;
    const r = suspension({ kind, infant, onset: D('2027-02-24'), well: D('2027-02-24') + w * 864e5 });
    assert.equal(r.days, day);
    assert.equal(r.rows.filter((x) => x.off).length, day);
    assert.equal(r.from, D('2027-02-24') + day * 864e5);
  }
  // 中野区の図：発症日0日目、症状軽快が3日目以前なら6日目に再開
  assert.equal(formatISO(suspension({ kind: 'covid', onset: D('2026-12-28'), well: D('2026-12-31') }).from), '2027-01-03');
});
test('出席停止：解熱がまだのときの、いちばん早い日と間に合う解熱の日', () => {
  for (const [kind, infant, limit] of [['flu', false, 3], ['flu', true, 2], ['covid', false, 4]]) {
    const r = suspension({ kind, infant, onset: D('2027-01-18') });
    assert.equal(r.days, 6); assert.equal((r.limit - D('2027-01-18')) / 864e5, limit);
    assert.equal(returnDay(kind, infant, limit), 6); assert.equal(returnDay(kind, infant, limit + 1), 7);
  }
  assert.throws(() => suspension({ kind: 'flu', onset: null }), /発症した日/);
  assert.throws(() => suspension({ kind: 'flu', onset: D('2027-01-18'), well: D('2027-01-17') }), /後/);
  assert.throws(() => suspension({ kind: 'flu', onset: D('2027-01-18'), well: D('2028-01-17') }), /長すぎ/);
});
test('共通テスト：得点率と傾斜配点、二次で必要な点', () => {
  assert.equal(SUBJECTS.reduce((s, r) => s + r[2], 0), 1100);
  const s = { kokugo: 140, reading: 70, listening: 65, math1: 65, math2: 60, shakai1: 70, shakai2: null, rika1: 60, rika2: 65, joho: 75 };
  const r = total(s);
  assert.deepEqual([r.score, r.full, fmt(r.rate)], [670, 1000, '67']);
  const t = total(s, { kokugo: 100, reading: 160, listening: 40, joho: 0 });
  assert.equal(t.max, 100 + 160 + 40 + 500); assert.equal(fmt(t.point), fmt(70 + 112 + 26 + 320));
  const n = needed({ point: 670, max: 1000, compress: 400, second: 600, goal: 620 });
  assert.deepEqual([fmt(n.kyotsu), fmt(n.need), fmt(n.rate), n.possible], ['268', '352', '58.67', true]);
  assert.equal(needed({ point: 900, max: 1000, second: 100, goal: 800 }).need, 0);
  assert.equal(needed({ point: 100, max: 1000, second: 100, goal: 800 }).possible, false);
  assert.throws(() => needed({ point: 1, max: 1000, second: 100, goal: 1200 }), /満点/);
  assert.throws(() => needed({ point: 1, max: 1000, compress: 0, second: 100, goal: 50 }), /0より/);
  assert.throws(() => total({}), /得点を/);
  assert.throws(() => total({ joho: 50 }, { joho: 0 }), /全部0/);
  assert.equal(parsePoint('１５０点', 'x', 200), 150); assert.equal(parsePoint(' ', 'x', 200), null);
  assert.throws(() => parsePoint('-1', 'x', 200), /読めません/); assert.throws(() => parsePoint('201', 'x', 200), /200点まで/);
});
