import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNumbers, serialNote, weighted } from '../assets/js/lib/heikin.js';
import { fromRows } from '../assets/js/lib/soukan.js';
import { clean } from '../assets/js/lib/ougi.js';

test('行の頭の番号は、値として数えない', () => {
  for (const s of ['①42 ②55 ③58', '① 42\n② 55\n③ 58', '1. 42\n2. 55\n3. 58', '1) 42\n2) 55\n3) 58', '（1）42\n（2）55\n（3）58', '1番 42点\n2番 55点\n3番 58点', '１．　42\n２．　55\n３．　58']) {
    assert.deepEqual(parseNumbers(s), [42, 55, 58], s);
  }
  assert.match(serialNote('1. 42\n2. 55\n3. 58'), /1〜3/);
});
test('丸数字は、重みつき平均と相関係数の行でも番号として外す', () => {
  assert.equal(weighted('①80 2\n②90 1').total, 250);
  assert.deepEqual(fromRows('①170 60\n②160 50\n③180 70'), fromRows('170 60\n160 50\n180 70'));
});
test('番号に見えない並びは、そのまま読む', () => {
  assert.deepEqual(parseNumbers('1.5\n2.5\n3.5'), [1.5, 2.5, 3.5]);
  assert.deepEqual(parseNumbers('1 42\n2 55\n3 58'), [1, 42, 2, 55, 3, 58]);
  assert.deepEqual(parseNumbers('1\n2\n3'), [1, 2, 3]);
  assert.deepEqual(parseNumbers('2. 42\n3. 55\n4. 58'), [2, 42, 3, 55, 4, 58]);
});
test('おうぎ形の欄は、後ろの単位を外して読む', () => {
  assert.equal(clean('6cm'), '6');
  assert.equal(clean('６㎝'), '6');
  assert.equal(clean('60度'), '60');
  assert.equal(clean('60°'), '60');
  assert.equal(clean('12π㎠', true), '12');
  assert.equal(clean('4π cm', true), '4');
  assert.equal(clean('π', true), '1');
  assert.equal(clean('4π'), '4π');
  assert.equal(clean('60mm'), '60mm');
  assert.equal(clean('', true), '');
});
