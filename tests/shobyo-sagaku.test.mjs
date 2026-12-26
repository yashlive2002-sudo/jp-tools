import test from 'node:test';
import assert from 'node:assert/strict';
import { shobyoPlan } from '../assets/js/lib/shobyo.js';

const base = { monthly: 300000, start: Date.UTC(2027, 0, 4), end: Date.UTC(2027, 0, 31) };

test('給料が日額より少なければ差額', () => {
  const r = shobyoPlan({ ...base, pay: 2000 });
  assert.equal(r.daily, 6667);
  assert.equal(r.perDay, 4667);
  assert.equal(r.days, 25);
  assert.equal(r.total, 4667 * 25);
  assert.equal(shobyoPlan(base).total, 6667 * 25);
});

test('給料が日額以上なら支給されず、支給日数にも数えない', () => {
  for (const pay of [6667, 10000]) {
    const r = shobyoPlan({ ...base, pay });
    assert.deepEqual([r.total, r.days, r.blocked, r.payEnd], [0, 0, true, null]);
  }
  assert.equal(shobyoPlan({ ...base, pay: 6666 }).total, 25);
  // 待期だけの期間は「給料のため」ではない
  assert.equal(shobyoPlan({ ...base, end: base.start, pay: 0 }).blocked, false);
  assert.throws(() => shobyoPlan({ ...base, pay: -1 }));
  assert.throws(() => shobyoPlan({ ...base, pay: NaN }));
});
