import { test } from 'node:test';
import assert from 'node:assert/strict';
import { period, workdays, kekkin, hiwari } from '../assets/js/lib/kekkin.js';
import { monthlyHours } from '../assets/js/lib/zangyo.js';
const D = (s) => Date.parse(s), get = (r, k) => r.rows.find((x) => x.key === k);

test('給料の計算期間（締め日）', () => {
  const p = (d, c) => { const r = period(D(d), c); return [r.from, r.to].map((t) => new Date(t).toISOString().slice(0, 10)); };
  assert.deepEqual(p('2027-02-10', 0), ['2027-02-01', '2027-02-28']); assert.deepEqual(p('2028-02-10', 0), ['2028-02-01', '2028-02-29']);
  assert.deepEqual(p('2027-01-20', 20), ['2026-12-21', '2027-01-20']); assert.deepEqual(p('2027-01-21', 20), ['2027-01-21', '2027-02-20']); assert.deepEqual(p('2027-12-31', 15), ['2027-12-16', '2028-01-15']);
  for (const c of [0, 10, 15, 20, 25]) for (let t = D('2026-01-01'), prev = null; t < D('2028-01-01'); t += 864e5) { const r = period(t, c); assert.ok(r.from <= t && t <= r.to); if (prev && prev.from !== r.from) assert.equal(r.from, prev.to + 864e5); prev = r; }
});
test('手で数えた例：2027年1月（働く日19日、暦31日）、月給31万円、年間休日125日', () => {
  assert.equal(workdays(D('2027-01-01'), D('2027-01-31')), 19); // 平日21日 − 元日・成人の日
  const r = kekkin({ pay: 310000, absent: 1, holidays: 125, t: D('2027-01-10') });
  assert.deepEqual(r.rows.map((x) => x.cut), [15500, 16315, 10000]); assert.equal(get(r, 'avg').basis, 20); assert.equal(get(r, 'avg').paid, 294500);
  assert.equal(get(kekkin({ pay: 310000, minutes: 60, holidays: 125, t: D('2027-01-10') }), 'avg').cut, 1937);
  const h = hiwari({ pay: 310000, kind: 'in', t: D('2027-01-18'), holidays: 125 }); assert.equal(h.worked, 10); assert.equal(h.cal, 14);
  assert.deepEqual(h.rows.map((x) => x.paid), [155000, Math.ceil(3100000 / 19), 140000]);
});
test('月の全部を休む・全部働く', () => {
  const t = D('2027-06-10'), n = workdays(D('2027-06-01'), D('2027-06-30')); // 22日
  assert.equal(n, 22); const r = kekkin({ pay: 300000, absent: n, t }); assert.equal(get(r, 'avg').paid, 0); assert.equal(get(r, 'month').paid, 0); assert.equal(r.all, true);
  assert.deepEqual(hiwari({ pay: 300000, kind: 'out', t: D('2027-06-30') }).rows.map((x) => x.paid), [300000, 300000, 300000]);
  assert.deepEqual(hiwari({ pay: 300000, kind: 'in', t: D('2027-06-01') }).rows.map((x) => x.paid), [300000, 300000, 300000]);
});
test('別の式（1時間あたりから計算、BigInt の割り算）と突き合わせ', () => {
  let c = 0;
  for (const pay of [180000, 253000, 300000, 417777]) for (const holidays of [104, 110, 120, 125]) for (const hours of [7, 7.5, 8]) for (const absent of [0, 0.5, 1, 3]) for (const minutes of [0, 10, 75]) for (let m = 0; m < 12; m++) {
    const t = Date.UTC(2027, m, 15), r = kekkin({ pay, absent, minutes, hours, holidays, t }), off = absent * hours + minutes / 60, mh = monthlyHours(holidays, hours);
    const raw = (pay / mh) * off, cut = get(r, 'avg').cut; assert.ok(cut <= raw + 1e-6 && cut > raw - 1 - 1e-6, `${pay} ${holidays} ${hours} ${absent} ${minutes}`);
    const last = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate(), o = BigInt(Math.round(off * 60)), q = (d) => Number((BigInt(pay) * o) / (BigInt(d) * BigInt(hours * 60)));
    assert.equal(get(r, 'cal').cut, q(last)); assert.equal(get(r, 'month').cut, q(r.month)); c += 3;
  }
  assert.equal(c, 4 * 4 * 3 * 4 * 3 * 12 * 3);
  // 入社の前日までと入社日からの日数を足すと、その期間の全部になる
  for (let t = D('2026-02-01'); t < D('2027-12-01'); t += 864e5) for (const close of [0, 20]) { const a = hiwari({ pay: 300000, kind: 'in', t, close }), p = period(t, close); if (t === p.from) continue; const b = hiwari({ pay: 300000, kind: 'out', t: t - 864e5, close }); assert.equal(a.worked + b.worked, a.month); assert.equal(a.cal + b.cal, Math.round((p.to - p.from) / 864e5) + 1); }
});
test('入力の誤り', () => {
  const o = { pay: 300000, t: D('2027-01-10') };
  for (const x of [{ pay: 0 }, { pay: NaN }, { absent: -1 }, { absent: 0.3 }, { minutes: 1.5 }, { hours: 0 }, { holidays: 301 }, { days: 0 }, { days: 32 }, { t: NaN }, { t: D('2030-01-10') }, { close: 5 }]) assert.throws(() => kekkin({ ...o, ...x }));
  assert.equal(kekkin({ ...o, t: D('2030-01-10'), days: 20 }).month, 20); assert.throws(() => hiwari({ ...o, kind: 'x' })); assert.throws(() => hiwari({ ...o, kind: 'in', worked: 23 })); assert.throws(() => hiwari({ ...o, kind: 'in', worked: 15, days: 10 }));
});
