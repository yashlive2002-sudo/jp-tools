import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RATES } from '../assets/js/lib/entai.js';

test('延滞税のページの冒頭の率は、計算に使う2027年・2026年の率と同じ', () => {
  const html = readFileSync(new URL('../pages/entai.html', import.meta.url), 'utf8');
  const p = (v) => `年${v / 10}%`;
  assert.ok(html.includes(`2027年の率は、2か月までが<strong>${p(RATES[2027][0])}</strong>、そのあとは<strong>${p(RATES[2027][1])}</strong>`));
  assert.ok(html.includes(`2026年は${p(RATES[2026][0])}と${p(RATES[2026][1])}`));
});
