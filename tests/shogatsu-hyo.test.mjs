import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('正月の行事の表の曜日が暦と合う', () => {
  const html = readFileSync(new URL('../pages/sekki.html', import.meta.url), 'utf8');
  const part = html.slice(html.indexOf('id="shogatsu"'), html.indexOf('節分・彼岸・土用との関係'));
  const found = [...part.matchAll(/(\d+)日（(.)/g)];
  assert.ok(found.length >= 5);
  for (const [, d, w] of found) assert.equal('日月火水木金土'[new Date(Date.UTC(2027, 0, Number(d))).getUTCDay()], w, `1月${d}日`);
});
