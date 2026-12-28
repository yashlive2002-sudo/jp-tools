import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('表に出す「今年」は日本時間で決める（世界標準時の年を使わない）', () => {
  for (const f of ['generators', 'generators-kurashi', 'build']) assert.ok(!/new Date\(\)\.get/.test(readFileSync(new URL(`../scripts/${f}.mjs`, import.meta.url), 'utf8')), f);
});
