import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcNenshu } from '../assets/js/lib/nenshu.js';
import { generators } from '../scripts/generators.mjs';

test('所得税の年収別の早見表：本文の例と同じ額', () => {
  const o = { pref: '東京都', age: 'under40' };
  assert.equal(calcNenshu({ ...o, income: 5000000 }).tax, 91600);
  assert.ok(readFileSync(new URL('../pages/shotokuzei.html', import.meta.url), 'utf8').includes('91,600円'));
  assert.ok(generators['shotokuzei-nenshu']().includes('<tr><th>500万円</th><td>91,600円</td><td>72,200円</td><td>52,800円</td></tr>'));
  // 本人の所得が1,000万円を超えると、配偶者控除はなくなる
  assert.equal(calcNenshu({ ...o, income: 12000000, spouse: true }).tax, calcNenshu({ ...o, income: 12000000 }).tax);
});
