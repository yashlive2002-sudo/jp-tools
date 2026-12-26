import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guides } from '../guides.config.mjs';
import { tools, picks } from '../site.config.mjs';

test('まとめ記事: 短い名前があり、重ならず、ボタンが2つ並ぶ長さ', () => {
  const short = guides.map((g) => g.short);
  assert.equal(new Set(short).size, guides.length);
  for (const s of short) assert.ok(s && [...s].length <= 10, s);
});

test('まとめ記事: 同じ記事の1つの項目に、同じツールを2回出さない', () => {
  for (const g of guides) for (const s of g.steps) {
    const use = s.use.map(([u]) => u);
    assert.equal(new Set(use).size, use.length, `${g.slug} ${s.h}`);
  }
});

test('トップページの並び: 実在するツールだけで、重なりがない', () => {
  assert.equal(new Set(picks).size, picks.length);
  for (const p of picks) assert.ok(tools.some((t) => t.slug === p), p);
});
