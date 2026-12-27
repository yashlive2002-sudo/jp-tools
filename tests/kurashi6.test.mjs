import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, offset, instant, local, diff as tzDiff, diffText } from '../assets/js/lib/jisa.js';
import { diff, compare } from '../assets/js/lib/sabun.js';
import { period, sum, ceilYears, anniversary, completes } from '../assets/js/lib/kinzoku.js';
import { tools, keywords } from '../site.config.mjs';

test('時差：夏時間と、日付をまたぐ時刻', () => {
  const w = Date.UTC(2026, 0, 15), s = Date.UTC(2026, 6, 15), f = (tz, t) => tzDiff('Asia/Tokyo', tz, t) / 60;
  assert.deepEqual([f('America/New_York', w), f('America/New_York', s), f('Europe/London', w), f('Europe/London', s), f('Asia/Kolkata', s), f('Pacific/Honolulu', s), f('Australia/Sydney', w), f('Australia/Sydney', s)], [-14, -13, -9, -8, -3.5, -19, 2, 1]);
  const t = instant('Asia/Tokyo', '2026-12-25', '09:00'); assert.equal(new Date(t).toISOString(), '2026-12-25T00:00:00.000Z'); assert.deepEqual([local('America/New_York', t).day, local('America/New_York', t).time], [24, '19:00']);
  for (const [tz] of CITIES) for (const d of ['2026-01-01', '2026-03-08', '2026-07-01', '2026-10-25', '2026-11-01']) for (const h of ['00:00', '12:30', '23:59']) { const l = local(tz, instant(tz, d, h)); assert.equal(`${l.day}-${l.time}`, `${Number(d.slice(8))}-${h}`, `${tz} ${d} ${h}`); }
  assert.equal(local('America/New_York', instant('America/New_York', '2026-03-08', '02:30')).time, '03:30'); assert.equal(offset('UTC', w), 0); assert.equal(diffText(-210), '3時間30分遅れている'); assert.throws(() => instant('UTC', '', '09:00'));
});
test('文章の比較：元の2つに戻せる', () => {
  const back = (d, k) => d.filter(([t]) => t === '=' || t === k).map(([, v]) => v).join('');
  for (let i = 0; i < 200; i++) { const r = () => Array.from({ length: Math.floor(Math.random() * 12) }, () => 'abc'[Math.floor(Math.random() * 3)]), a = r(), b = r(), d = diff(a, b); assert.equal(back(d, '-'), a.join('')); assert.equal(back(d, '+'), b.join('')); }
  const c = compare('一行目\n二行目です\n三行目', '一行目\n二行めです\n三行目\n四行目'); assert.equal(c.removed, 1); assert.equal(c.added, 2); assert.deepEqual(c.rows[1].parts, [['=', '二行'], ['-', '目'], ['=', 'です']]);
  assert.equal(compare('a  b', 'a b', { ignoreSpace: true }).added, 0); assert.equal(compare('a\r\nb', 'a\nb').added, 0);
  assert.equal(diff(Array(5000).fill(0).map((_, i) => i), Array(5000).fill(0).map((_, i) => -i - 1)).length, 10000);
});
test('勤続年数：両端を含む、月末、うるう年、合計', () => {
  const f = (a, b) => { const p = period(a, b); return [p.years, p.months, p.days]; };
  assert.deepEqual(f('2020-04-01', '2026-03-31'), [6, 0, 0]); assert.deepEqual(f('2020-04-01', '2026-04-01'), [6, 0, 1]); assert.deepEqual(f('2020-04-15', '2020-05-14'), [0, 1, 0]); assert.deepEqual(f('2024-01-31', '2024-02-28'), [0, 0, 29]); assert.deepEqual(f('2024-01-31', '2024-02-29'), [0, 1, 0]); assert.deepEqual(f('2026-01-01', '2026-01-01'), [0, 0, 1]); assert.equal(period('2024-01-01', '2024-12-31').total, 366);
  assert.equal(ceilYears(period('2016-04-01', '2026-06-10')), 11); assert.equal(ceilYears(period('2016-04-01', '2026-03-31')), 10);
  const s = sum([period('2020-04-01', '2022-09-20'), period('2023-01-01', '2024-03-15')]); assert.deepEqual([s.years, s.months, s.days], [3, 8, 5]); assert.equal(anniversary('2024-02-29', 1), '2025-03-01');
  // 「勤続n年がそろう日」まで在籍すると、ちょうどn年になる
  for (const [start, n, day] of [['2016-04-01', 10, '2026-03-31'], ['2024-02-29', 1, '2025-02-28'], ['2023-03-01', 1, '2024-02-29'], ['2020-01-01', 5, '2024-12-31']]) {
    assert.equal(completes(start, n), day);
    const x = period(start, day); assert.deepEqual([x.years, x.months, x.days], [n, 0, 0]);
  } assert.throws(() => period('2026-01-02', '2026-01-01'));
});
test('すべてのツールに検索用の言葉がある', () => { for (const t of tools) assert.ok(keywords[t.slug], t.slug); for (const k of Object.keys(keywords)) assert.ok(tools.some((t) => t.slug === k), k); });

test('時差：夏時間の期間の表と、バンクーバーの通年の時刻', async () => {
  const { generators } = await import('../scripts/generators.mjs');
  const html = generators['jisa-natsu']();
  for (const v of ['3月14日〜11月7日', '3月12日〜11月5日', '3月28日〜10月31日', '3月26日〜10月29日', '4月4日まで<br>10月3日から', '4月2日まで<br>9月24日から']) assert.ok(html.includes(v), v);
  for (const m of [0, 6]) assert.equal(tzDiff('Asia/Tokyo', 'America/Vancouver', Date.UTC(2027, m, 15)), -16 * 60);
});

test('約数の一覧表（1〜100）：本文に書いた個数と合う', async () => {
  const { generators } = await import('../scripts/generators.mjs');
  const html = generators['yakusu-table']();
  assert.equal((html.match(/<tr><(td|th)/g) ?? []).length >= 100, true);
  const { divisors } = await import('../assets/js/lib/yakusu.js');
  const counts = Array.from({ length: 100 }, (_, i) => [i + 1, divisors(i + 1).length]);
  assert.equal(Math.max(...counts.map((c) => c[1])), 12);
  assert.deepEqual(counts.filter((c) => c[1] === 12).map((c) => c[0]), [60, 72, 84, 90, 96]);
  assert.deepEqual(counts.filter((c) => c[1] === 3).map((c) => c[0]), [4, 9, 25, 49]);
  assert.ok(html.includes('1、2、3、4、5、6、10、12、15、20、30、60<span style="white-space:nowrap">（12個）'));
});
