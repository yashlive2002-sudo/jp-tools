import test from 'node:test';
import assert from 'node:assert/strict';
import { yotei, due } from '../scripts/yotei.mjs';
import { tools } from '../site.config.mjs';

test('時期が来たら直すこと：日付の形・ツールの名前・並び順が正しい', () => {
  const slugs = new Set(tools.map((t) => t.slug));
  for (const y of yotei) {
    assert.match(y.from, /^20\d\d-\d\d-\d\d$/); assert.equal(new Date(`${y.from}T00:00:00Z`).toISOString().slice(0, 10), y.from);
    assert.ok(y.slugs.length && y.todo); for (const s of y.slugs) assert.ok(slugs.has(s), s);
  }
  assert.deepEqual(yotei.map((y) => y.from), yotei.map((y) => y.from).sort());
});
test('時期が来たら直すこと：その日になったら出る', () => {
  const list = [{ from: '2027-04-01' }, { from: '2027-08-01' }];
  assert.equal(due('2027-03-31', list).length, 0); assert.equal(due('2027-04-01', list).length, 1); assert.equal(due('2028-01-01', list).length, 2);
});
