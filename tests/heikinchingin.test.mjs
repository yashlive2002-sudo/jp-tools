import test from 'node:test';
import assert from 'node:assert/strict';
import { periods, average, yokoku, kyugyo, CLOSES } from '../assets/js/lib/heikinchingin.js';
const D = (s) => Date.parse(s), iso = (t) => new Date(t).toISOString().slice(0, 10);

test('厚労省のリーフレットの例：12月31日解雇、締め日15日 → 9/16〜12/15 の30・31・30日', () => {
  const p = periods(D('2026-12-31'), 15); assert.deepEqual(p.map((x) => [iso(x.from), iso(x.to), (x.to - x.from) / 864e5 + 1]), [['2026-09-16', '2026-10-15', 30], ['2026-10-16', '2026-11-15', 31], ['2026-11-16', '2026-12-15', 30]]);
  const r = yokoku({ notice: D('2026-12-31'), leave: D('2026-12-31'), close: 15, pays: [300000, 300000, 300000] }); assert.deepEqual([r.days, r.avg, r.short, r.pay], [91, 9890.1, 30, 296703]);
});
test('予告の日数：3月1日に予告して3月31日に解雇なら手当は0円、10日前なら20日分', () => {
  const o = { pays: [3e5, 3e5, 3e5] };
  assert.equal(yokoku({ notice: D('2027-03-01'), leave: D('2027-03-31'), ...o }).pay, 0);
  assert.equal(yokoku({ notice: D('2027-03-02'), leave: D('2027-03-31'), ...o }).short, 1);
  assert.equal(yokoku({ notice: D('2027-03-21'), leave: D('2027-03-31'), ...o }).short, 20);
});
test('厚労省の労災Q&Aの例：10月、月給20万円・月末締め → 92日で割り 6,521円73銭', () => {
  const r = average({ t: D('2026-10-10'), pays: [2e5, 2e5, 2e5] }); assert.deepEqual([r.days, r.avg], [92, 6521.73]);
});
test('締め日の当日は1つ前の締め日。月末・うるう年', () => {
  assert.equal(iso(periods(D('2026-12-31'), 0)[2].to), '2026-11-30'); assert.equal(iso(periods(D('2027-01-01'), 0)[2].to), '2026-12-31');
  assert.equal(iso(periods(D('2026-12-15'), 15)[2].to), '2026-11-15'); assert.equal(iso(periods(D('2028-03-10'), 0)[2].to), '2028-02-29');
});
test('期間は、1日ずつさかのぼって数えた結果と一致する', () => {
  let n = 0; for (let t = D('2026-01-01'); t <= D('2028-12-31'); t += 864e5) for (const c of CLOSES) {
    const isClose = (x) => (c ? new Date(x).getUTCDate() === c : new Date(x + 864e5).getUTCDate() === 1); let e = t - 864e5; while (!isClose(e)) e -= 864e5;
    let s = e, k = 0; while (k < 3) { s -= 864e5; if (isClose(s)) k += 1; }
    const p = periods(t, c); assert.equal(p[2].to, e); assert.equal(p[0].from, s + 864e5); assert.equal(p[0].to + 864e5, p[1].from); assert.equal(p[1].to + 864e5, p[2].from); n += 1;
  } assert.equal(n, 6576);
});
test('時給の最低保障（働いた日で割った60%）と、毎月決まった手当', () => {
  const o = { t: D('2027-01-10'), pays: [80000, 80000, 80000], type: 'hour' };
  const r = average({ ...o, worked: 30 }); assert.deepEqual([r.days, r.main, r.low, r.byLow, r.avg], [92, 2608.69, 4800, true, 4800]);
  assert.equal(average({ ...o, worked: 80 }).byLow, false);
  assert.equal(average({ ...o, worked: 30, fixed: 30000 }).low, Math.floor((210000 / 30 * 0.6 + 30000 / 92) * 100) / 100);
});
test('休業手当は60%', () => { const r = kyugyo({ start: D('2026-10-10'), off: 5, pays: [2e5, 2e5, 2e5] }); assert.equal(r.pay, Math.round(6521.73 * 0.6 * 5)); });
test('入力の誤り', () => {
  const o = { t: D('2027-01-10'), pays: [1, 1, 1] };
  for (const x of [{ pays: [0, 0, 0] }, { pays: [1, 1] }, { pays: [NaN, 1, 1] }, { t: NaN }, { close: 7 }, { type: 'hour' }, { type: 'x' }, { days: 0 }, { days: 200 }, { type: 'hour', worked: 5, fixed: 9 }]) assert.throws(() => average({ ...o, ...x }));
  assert.throws(() => yokoku({ notice: D('2027-01-10'), leave: D('2027-01-09'), pays: [1, 1, 1] })); assert.throws(() => kyugyo({ start: D('2027-01-10'), off: 0, pays: [1, 1, 1] }));
});
