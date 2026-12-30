import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../assets/js/lib/kogaku.js';
import { generators } from '../scripts/generators.mjs';

test('高額療養費の区分表に、年収の目安が出る', () => {
  const html = generators['kogaku-classes']();
  for (const t of ['1,160万〜', '770万〜1,160万', '370万〜770万', '〜370万', '住民税非課税']) assert.ok(html.includes(t), t);
  assert.equal(Object.values(CLASSES).filter((c) => c.nenshu).length, 4);
});
