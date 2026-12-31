import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weighted } from '../assets/js/lib/heikin.js';

test('加重平均は単位を付けた行も読む', () => {
  assert.equal(weighted('85点 2単位\n70点×1単位').mean, 80);
  assert.equal(weighted('¥500 100個').total, 50000);
  assert.throws(() => weighted('点 2'));
});
