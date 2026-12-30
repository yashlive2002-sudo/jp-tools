import { test } from 'node:test';
import assert from 'node:assert/strict';
import { junkakutei } from '../assets/js/lib/junkakutei.js';
const D = (s) => Date.parse(s + 'T00:00:00Z'), iso = (t) => new Date(t).toISOString().slice(0, 10);
const last = (o) => { const r = junkakutei(o); return iso(r.moved ?? r.limit); };

test('準確定申告：知った日の翌日から4か月（本文の表と同じ）', () => {
  assert.equal(last({ died: D('2026-08-15') }), '2026-12-15');
  assert.equal(last({ died: D('2026-10-31') }), '2027-03-01');
  assert.equal(last({ died: D('2026-12-30') }), '2027-04-30');
  assert.equal(last({ died: D('2026-12-31') }), '2027-04-30');
  assert.equal(last({ died: D('2026-08-29') }), '2027-01-04'); // 12月29日は年末の休み
  assert.equal(last({ died: D('2026-08-15'), known: D('2026-09-10') }), '2027-01-12'); // 1月10日は日曜、11日は成人の日
  assert.throws(() => junkakutei({ died: D('2026-08-15'), known: D('2026-08-14') }), /前に/);
});
test('準確定申告：必要かどうかと、前の年の分', () => {
  const need = (o) => junkakutei({ died: D('2026-08-15'), ...o }).need;
  assert.equal(need({ nenkin: 'low' }), 'no'); assert.equal(need({ nenkin: 'high' }), 'must'); assert.equal(need({ kyuyo: 'one' }), 'no'); assert.equal(need({ kyuyo: 'many' }), 'must');
  assert.equal(need({ nenkin: 'low', jigyo: true }), 'must'); assert.equal(need({ nenkin: 'low', kyuyo: 'one' }), 'check'); assert.equal(need({}), 'no');
  assert.equal(junkakutei({ died: D('2027-03-15'), unfiled: true }).both, true);
  assert.equal(junkakutei({ died: D('2027-03-16'), unfiled: true }).both, false);
  assert.equal(junkakutei({ died: D('2027-01-10') }).both, false);
});
