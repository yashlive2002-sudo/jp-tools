import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNumbers } from '../assets/js/lib/heikin.js';
import { classes } from '../assets/js/lib/hakohige.js';

test('単位や￥を付けて貼り付けた数字を読む', () => {
  assert.deepEqual(parseNumbers('65点 70点\n８０点'), [65, 70, 80]);
  assert.deepEqual(parseNumbers('1,000円,2,000円、￥3,500'), [1000, 2000, 3500]);
  assert.deepEqual(parseNumbers('150㎝ 162.5cm 170'), [150, 162.5, 170]);
  assert.deepEqual(parseNumbers('65点,70点,80点'), [65, 70, 80]);
  assert.deepEqual(parseNumbers('−5 -3 +2 .5'), [-5, -3, 2, 0.5]);
});

test('単位がまざる書き方や読めない語は、勝手に読まない', () => {
  assert.throws(() => parseNumbers('1m 50cm'), /単位がまざっています/);
  assert.throws(() => parseNumbers('1分30秒'), /単位がまざっています/);
  assert.deepEqual(parseNumbers('3万 4万'), [30000, 40000]); // 2026-12-27 から万・千も読む
  assert.throws(() => parseNumbers('1時間 2時間'), /1時間/);
});

test('階級の幅が小さすぎるときは、日本語で止める', () => {
  assert.throws(() => classes([1, 2, 3, 4], 1e-320), /階級が40個を超えます/);
});
