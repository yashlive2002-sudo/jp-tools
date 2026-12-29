import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tools } from '../site.config.mjs';
import { generators, NENREI_YEAR } from '../scripts/generators.mjs';

test('wareki の見出し・説明の年が、早見表の年と合っている', () => {
  const t = tools.find((x) => x.slug === 'wareki');
  assert.ok(t.h1.includes(`${NENREI_YEAR}年の年齢早見表`));
  assert.ok(t.description.includes(`${NENREI_YEAR}年`));
  assert.ok(t.h1.length >= 20 && t.h1.length <= 36);
});

test('年末に公開しても、早見表は見出しの年。過ぎたら公開した年に進む', (c) => {
  const at = (iso) => { c.mock.timers.reset(); c.mock.timers.enable({ apis: ['Date'], now: Date.parse(iso) }); return [generators['nenrei-year'](), generators['wareki-table']()]; };
  let [y, html] = at('2026-12-29T12:00:00+09:00');
  assert.equal(y, String(NENREI_YEAR));
  assert.ok(html.includes(`${NENREI_YEAR}年の<br>誕生日後`));
  assert.ok(html.includes(`<tr><td>${NENREI_YEAR}年</td><td>令和9年</td><td>未（ひつじ）</td><td>—</td><td>0歳</td></tr>`));
  assert.ok(!html.includes(`<tr><td>${NENREI_YEAR + 1}年</td>`));
  assert.ok(html.includes('<tr><td>1990年</td><td>平成2年</td><td>午（うま）</td><td>36歳</td><td>37歳</td></tr>'));
  [y, html] = at(`${NENREI_YEAR + 1}-01-02T12:00:00+09:00`);
  assert.equal(y, String(NENREI_YEAR + 1));
  assert.ok(html.includes(`<tr><td>${NENREI_YEAR + 2}年</td>`));
});
