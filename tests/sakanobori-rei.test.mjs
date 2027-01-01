import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sakanobori } from '../assets/js/lib/sakanobori.js';
test('過去の還付申告のページの例が、計算と同じ', () => {
  const r = sakanobori({ year: 2023, ato: 3560000, kojo: 1230000, gensen: 138300, paid: 250000, back: 40000 });
  assert.deepEqual([r.med, r.before.kazei, r.after.kazei, r.after.tax, r.refund, r.until], [110000, 2330000, 2220000, 127114, 11186, 2028]);
  const html = readFileSync(new URL('../pages/sakanobori.html', import.meta.url), 'utf8');
  for (const v of ['110,000円', '2,330,000円', '2,220,000円', '127,114円', '<strong>11,186円</strong>', '2028年12月31日']) assert.ok(html.includes(v), v);
});
