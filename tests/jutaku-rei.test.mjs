import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kanpu } from '../assets/js/lib/kanpu.js';
test('住宅ローン控除のページの1年目の例が、還付金の計算と同じ', () => {
  const r = kanpu({ shiharai: 5000000, ato: 3560000, kojo: 1763132, gensen: 91600, loan: 140000, loanYear: 'first' });
  assert.deepEqual([r.kazei, r.best.usedLoan, r.refund, r.loanJumin, r.loanLost], [1796000, 89800, 91600, 50200, 0]);
  const html = readFileSync(new URL('../pages/jutaku.html', import.meta.url), 'utf8');
  for (const v of ['1,796,000円', '89,800円', '<strong>91,600円</strong>', '<strong>50,200円</strong>']) assert.ok(html.includes(v), v);
});
