import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ends, lastMonth, leave, kokuhoGuess, AGES, AFTER } from '../assets/js/lib/taishokubi.js';
import { KENPO_RATES_R8 } from '../assets/js/lib/tedori.js';
const D = (s) => Date.parse(s), o = { month: '2027-03', pay: 300000, pref: '東京都', age: 'a20', after: 'nini' };

test('会社の保険料がかかる最後の月（年金機構の例：3月末に退職→3月分まで、4月15日に退職→3月分まで）', () => {
  assert.equal(lastMonth(D('2027-03-31')), D('2027-03-01')); assert.equal(lastMonth(D('2027-04-15')), D('2027-03-01'));
  assert.equal(lastMonth(D('2027-03-30')), D('2027-02-01')); assert.equal(lastMonth(D('2027-12-31')), D('2027-12-01')); assert.equal(lastMonth(D('2028-01-01')), D('2027-12-01'));
  // 月末だけがその月までで、ほかの日は前の月まで（2年分の全部の日）
  for (let t = D('2027-01-01'); t < D('2029-01-01'); t += 864e5) { const d = new Date(t), last = new Date(t + 864e5).getUTCDate() === 1; assert.equal(lastMonth(t), Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - (last ? 0 : 1), 1)); }
});
test('月末とその前日', () => {
  for (const [m, e] of [['2027-02', 28], ['2028-02', 29], ['2027-04', 30], ['2027-12', 31]]) { const r = ends(m); assert.equal(new Date(r.end).getUTCDate(), e); assert.equal(r.end - r.before, 864e5); }
  for (const m of ['', '2027-13', '2027-00', 'x', null]) assert.throws(() => ends(m));
});
test('東京都・月給30万円（保険料額表の折半額：14,775 + 345 + 27,450。任意継続は32万円まで）', () => {
  const r = leave(o); assert.deepEqual(r.a, { kenpo: 15120, nenkin: 27450, bonus: 0, total: 42570 });
  assert.deepEqual(r.b, { kenpo: 30240, nenkin: 17920, spouse: 0, total: 48160 }); assert.equal(r.diff, -5590); assert.equal(r.gain, 1644);
  assert.equal(leave({ ...o, after: 'spouse' }).b.total, 0); assert.equal(leave({ ...o, after: 'family' }).b.total, 17920);
  assert.equal(leave({ ...o, after: 'kokuho', kokuhoMonth: 20000 }).b.total, 37920); assert.equal(leave({ ...o, after: 'kokuho' }).b.kenpo, kokuhoGuess({ pay: 300000, age: 'a20' }));
});
test('扶養の配偶者・年齢・次の会社', () => {
  assert.equal(leave({ ...o, spouse: true }).b.spouse, 17920);
  for (const after of ['spouse', 'next']) assert.equal(leave({ ...o, spouse: true, after }).b.spouse, 0);
  assert.equal(leave({ ...o, age: 'a65', spouse: true }).b.spouse, 0); assert.equal(leave({ ...o, age: 'a60' }).b.nenkin, 0); assert.equal(leave({ ...o, age: 'a60', spouse: true }).b.spouse, 17920);
  assert.deepEqual([leave({ ...o, age: 'a70' }).a.nenkin, leave({ ...o, age: 'a70' }).gain], [0, 0]); assert.deepEqual([leave({ ...o, after: 'next' }).diff, leave({ ...o, after: 'next' }).gain], [0, 0]);
});
test('賞与の保険料がかかるのは月末だけ', () => {
  const r = leave({ ...o, bonus: 500000 }); assert.equal(r.a.bonus, 24625 + 575 + 45750); assert.equal(r.b.total, leave(o).b.total);
  assert.equal(leave({ ...o, bonus: 500000, after: 'next' }).diff, r.a.bonus); assert.equal(leave({ ...o, bonus: 500000, after: 'next' }).gain, 2740);
});
test('47都道府県・5つの年齢・5つの予定を、別の式で計算し直す', () => {
  const r50 = (n, d) => { const q = Math.floor(n / d); return (n % d) * 2 > d ? q + 1 : q; }; let n = 0;
  for (const [pref, rate] of Object.entries(KENPO_RATES_R8)) for (const age of Object.keys(AGES)) for (const after of Object.keys(AFTER)) for (const [pay, std, nstd] of [[210000, 220000, 220000], [318000, 320000, 320000], [700000, 710000, 650000]]) {
    const k = rate + (age === 'a40' || age === 'a60' ? 162 : 0), r = leave({ ...o, pref, age, after, pay, kokuhoMonth: 12345 }), ho = r50(std * k, 20000) + r50(std * 23, 20000), ne = age === 'a70' ? 0 : (nstd * 183) / 2000;
    assert.equal(r.a.total, ho + ne);
    const nk = ['a20', 'a40'].includes(age) ? 17920 : 0;
    assert.equal(r.b.total, { next: ho + ne, spouse: 0, family: nk, kokuho: 12345 + nk, nini: Math.floor((Math.min(std, 320000) * (k + 23)) / 10000) + nk }[after]); n++;
  }
  assert.equal(n, 47 * 5 * 5 * 3);
});
test('入力の誤り', () => { for (const x of [{ pay: 0 }, { pay: NaN }, { bonus: -1 }, { age: 'x' }, { after: 'x' }, { after: 'kokuho', kokuhoMonth: -1 }, { month: '' }]) assert.throws(() => leave({ ...o, ...x })); });
