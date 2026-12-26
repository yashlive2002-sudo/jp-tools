import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kurashiGenerators } from '../scripts/generators-kurashi.mjs';

test('二十歳の集いの表：成人の日と対象の学年', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 26) });
  const h = kurashiGenerators['hatachi-table']().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(h, /2026年 1月12日（月） 2005年4月2日〜 2006年4月1日/);
  assert.match(h, /2027年 1月11日（月） 2006年4月2日〜 2007年4月1日 平成18年4月2日〜平成19年4月1日/);
  assert.match(h, /2028年 1月10日（月） 2007年4月2日〜 2008年4月1日/);
});
