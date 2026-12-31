import test from 'node:test';
import assert from 'node:assert/strict';
import { genkoPages } from '../assets/js/lib/mojisu.js';
import { roundTo } from '../assets/js/lib/percent.js';

test('原稿用紙：貼り付けた文章の最後の改行は枚数に入れない', () => {
  const page = Array(20).fill('あ'.repeat(20)).join('\n');
  assert.equal(genkoPages(page), 1);
  assert.equal(genkoPages(`${page}\n`), 1);
  assert.equal(genkoPages(`${page}\r\n\r\n`), 1);
  assert.equal(genkoPages(`${page}\nあ`), 2);
});

test('パーセント：とても大きい数を0にしない', () => {
  assert.equal(roundTo(1e21, 2), 1e21);
  assert.equal(roundTo(-3e22, 0), -3e22);
  assert.equal(roundTo(1.005, 2), 1.01);
});
