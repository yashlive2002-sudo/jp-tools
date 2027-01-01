import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readKingaku } from '../assets/js/lib/gensenhyo.js';

test('源泉徴収票の金額の貼り付け', () => {
  const cases = { '5,000,000': 5000000, '￥8８,300円': 88300, '¥88,300': 88300, '\\88,300': 88300, '500万': 5000000, '500万円': 5000000, '356.5万': 3565000, '356万5000円': 3565000, '0': 0 };
  for (const [k, v] of Object.entries(cases)) assert.equal(readKingaku(k), v, k);
  assert.equal(readKingaku('  '), null);
  for (const k of ['-100', 'abc', '1億', '3.5万100', '1.5', '万']) assert.ok(Number.isNaN(readKingaku(k)), k);
});
