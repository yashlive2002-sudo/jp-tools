import test from 'node:test';
import assert from 'node:assert/strict';
import { overflowWareki } from '../assets/js/lib/wareki.js';
import { generators } from '../scripts/generators.mjs';

const labels = (r) => r.eras.map((x) => x.label);

test('元号の期間を過ぎた年は、西暦と今の和暦を返す', () => {
  assert.equal(overflowWareki('平成', 32).year, 2020);
  assert.deepEqual(labels(overflowWareki('平成', 32)), ['令和2年']);
  assert.deepEqual(labels(overflowWareki('平成', 31, 5, 1)), ['令和元年5月1日']);
  assert.deepEqual(labels(overflowWareki('昭和', 64, 3, 1)), ['平成元年3月1日']);
  assert.deepEqual(labels(overflowWareki('令和', 1, 1, 1)), ['平成31年1月1日']);
});

test('存在しない日付や大きすぎる年は null', () => {
  assert.equal(overflowWareki('平成', 31, 2, 29), null);
  assert.equal(overflowWareki('令和', 2027), null);
  assert.equal(overflowWareki('平成', 0), null);
});

test('学歴の早見表は、2027年春に中学を卒業する2011年度から始まる', () => {
  const html = generators['gakureki-table']();
  assert.match(html, /<tbody>\s*<tr><th>2011年度<\/th><td>2027年3月/);
});
