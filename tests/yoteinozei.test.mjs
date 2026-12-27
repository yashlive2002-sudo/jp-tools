import test from 'node:test';
import assert from 'node:assert/strict';
import { yotei, chukan, dates } from '../assets/js/lib/yoteinozei.js';
const iso = (t) => new Date(t).toISOString().slice(0, 10);

test('15万円が境目。3分の1ずつ、100円未満切り捨て', () => {
  assert.deepEqual([yotei(149999).due, yotei(149999).one, yotei(150000).due, yotei(150000).one], [false, 0, true, 50000]);
  assert.deepEqual([yotei(500000).one, yotei(500000).total], [166600, 333200]);
});
test('期限：2026年は国税庁の説明書と同じ、2027年は休みの日をずらす', () => {
  const f = (y) => Object.values(dates(y)).map(iso);
  assert.deepEqual(f(2026), ['2026-07-31', '2026-11-30', '2026-07-15', '2026-11-16', '2027-03-15']);
  assert.deepEqual(f(2027).slice(0, 4), ['2027-08-02', '2027-11-30', '2027-07-15', '2027-11-15']);
});
test('減額申請：7月は見積額の3分の1ずつ、11月は（見積額−第1期）の2分の1', () => {
  const r = yotei(600000, 300000); assert.deepEqual([r.one, r.rest], [200000, -100000]);
  assert.deepEqual(r.july, { one: 100000, total: 200000, rest: 100000 }); assert.deepEqual(r.nov, { first: 200000, second: 50000, total: 250000, rest: 50000 });
  assert.equal(yotei(600000, 100000).nov.second, 0); assert.equal(yotei(600000, 600000).july, null); assert.equal(yotei(100000, 50000).july, null);
});
test('前払いと残りを足すと、いつも今年の税額になる', () => {
  let c = 0; for (let b = 150000; b < 3000000; b += 12347) for (let n = 0; n < 3000000; n += 23457) { const r = yotei(b, n); for (const x of [r, r.july, r.nov]) if (x) { assert.equal(x.total + x.rest, n); assert.ok(x.total >= 0); c += 1; } if (r.nov) assert.ok(r.july.total <= r.total); } assert.ok(c > 30000); console.log('組み合わせ', c);
});
test('消費税の中間申告：回数の境目と額', () => {
  assert.deepEqual([480000, 480001, 4000000, 4000001, 48000000, 48000001].map((x) => chukan(x).times), [0, 1, 1, 3, 3, 11]);
  const r = chukan(780000); assert.deepEqual([r.national, r.local, r.one, r.dues.map(iso)], [390000, 110000, 500000, ['2027-08-31']]);
  assert.deepEqual(chukan(7800000).dues.map(iso), ['2027-05-31', '2027-08-31', '2027-11-30']); assert.equal(chukan(7800000).national, 1950000);
  assert.equal(chukan(50000000).dues.length, 11); assert.equal(chukan(50000000).national, 4166600);
});
test('まちがった入力', () => { for (const x of [NaN, -1, 1e11]) { assert.throws(() => yotei(x)); assert.throws(() => yotei(200000, x)); assert.throws(() => chukan(x)); } });
