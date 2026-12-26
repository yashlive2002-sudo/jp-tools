import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromShotoku, incomeTax } from '../assets/js/lib/shotokuzei.js';

test('所得税: 基礎控除の境目では、所得が1万円増えると税金が38,800円増える（ページの例）', () => {
  assert.equal(fromShotoku(4890000, 1000000).total, 191400);
  assert.equal(fromShotoku(4900000, 1000000).total, 230200);
});
test('所得税: 率の段をまたいでも、課税所得1万円につき増えるのは4,700円まで', () => {
  for (let k = 0; k <= 45000000; k += 10000) assert.ok(incomeTax(k + 10000).total - incomeTax(k).total <= 4700, String(k));
});
