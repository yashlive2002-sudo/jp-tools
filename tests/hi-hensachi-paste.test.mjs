import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseScores } from '../assets/js/lib/hensachi.js';
import { parseRatio } from '../assets/js/lib/hi.js';

test('偏差値：表から貼り付けた「72点」を読む。カンマは桁区切りにしない', () => {
  assert.deepEqual(parseScores('85点\n72点\t64点'), [85, 72, 64]);
  assert.deepEqual(parseScores('８５点、７２点，６４点'), [85, 72, 64]);
  assert.deepEqual(parseScores('85,100,100'), [85, 100, 100]);
  assert.throws(() => parseScores('欠席 80'), /欠席/);
});
test('比：区切りと桁区切りと単位', () => {
  assert.deepEqual(parseRatio('1920 : 1080'), [1920, 1080]);
  assert.deepEqual(parseRatio('1,920：1,080'), [1920, 1080]);
  assert.deepEqual(parseRatio('100,200'), [100, 200]);
  assert.deepEqual(parseRatio('1, 2, 3'), [1, 2, 3]);
  assert.deepEqual(parseRatio('1920,1080'), [1920, 1080]);
  assert.deepEqual(parseRatio('１．５m：３m'), [1.5, 3]);
  assert.deepEqual(parseRatio('30㎡ 50㎡'), [30, 50]);
  assert.throws(() => parseRatio('1m：50cm'), /単位がまざ/);
  assert.throws(() => parseRatio('a:2'), /読めません/);
  assert.deepEqual(parseRatio(''), []);
});
