import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse as P, text } from '../assets/js/lib/renritsu.js';
import { tousa, touhi, fromTwo, sums, sci, show, general } from '../assets/js/lib/suretsu.js';
import { sector, angleOf, cone, withPi, plain, figure, num } from '../assets/js/lib/ougi.js';

test('等差数列: 1つずつ足した和と同じ', () => {
  for (const [a, d, n] of [['3', '4', 10], ['-5', '1/3', 17], ['0.5', '-0.25', 40], ['7', '0', 5]]) {
    const t = tousa(P(a), P(d), n); let s = 0; for (let k = 1; k <= n; k++) s += num(t.at(k)); assert.ok(Math.abs(s - num(t.sum)) < 1e-9);
  }
  const t = tousa(P('3'), P('4'), 10); assert.deepEqual([text(t.last), text(t.sum), general({ d: P('4'), b: t.b })], ['39', '210', '4n − 1']);
  assert.equal(general({ d: P('-1'), b: P('0') }), '−n'); assert.equal(general({ d: P('1/2'), b: P('3') }), '(1/2)n ＋ 3'); assert.equal(general({ d: P('0'), b: P('7') }), '7');
});
test('2つの項から', () => { const r = fromTwo(3, P('11'), 8, P('31')); assert.deepEqual([text(r.a), text(r.d)], ['3', '4']); const s = fromTwo(8, P('31'), 3, P('11')); assert.equal(text(s.a), '3'); assert.throws(() => fromTwo(3, P('1'), 3, P('2'))); });
test('等比数列: 1つずつ足した和と同じ', () => {
  for (const [a, r, n] of [['3', '2', 10], ['1', '-2', 9], ['8', '1/2', 12], ['5', '1', 6], ['5', '0', 4], ['2', '-1', 7]]) {
    const t = touhi(P(a), P(r), n); let s = 0; for (let k = 1; k <= n; k++) s += num(t.at(k)); assert.ok(Math.abs(s - num(t.sum)) < 1e-9, `${a} ${r}`);
  }
  assert.equal(text(touhi(P('1'), P('1/2'), 5).limit), '2'); assert.equal(touhi(P('1'), P('-1'), 5).limit, null);
  const m = touhi(P('1'), P('2'), 30); assert.deepEqual([show(m.last), show(m.sum)], ['536,870,912', '1,073,741,823']);
});
test('和の公式', () => {
  for (const n of [1, 2, 10, 100]) { let a = 0, b = 0, c = 0, o = 0, e = 0; for (let k = 1; k <= n; k++) { a += k; b += k * k; c += k ** 3; o += 2 * k - 1; e += 2 * k; } const s = sums(n); assert.deepEqual([s.one, s.two, s.three, s.odd, s.even].map(Number), [a, b, c, o, e]); }
  assert.equal(sums(365).one, 66795n); for (const n of [0, -1, 1.5, NaN]) assert.throws(() => sums(n));
});
test('けたの多い数', () => {
  assert.equal(sci({ n: 2n ** 100n, d: 1n }), '約1.268 × 10の30乗'); assert.equal(sci({ n: 1n, d: 2n ** 100n }), '約7.889 × 10の−31乗'); assert.equal(sci({ n: -99999n * 10n ** 30n, d: 1n }), '約−1.000 × 10の35乗'); assert.equal(show(touhi(P('3'), P('-2/3'), 60).sum), '約1.8');
});
test('おうぎ形', () => {
  const s = sector(P('6'), P('60')); assert.deepEqual([withPi(s.arc, 'pi')[0], withPi(s.area, 'pi')[0], withPi(s.arc, '314')[0], withPi(s.area, '314')[0]], ['2π', '6π', '6.28', '18.84']);
  assert.equal(plain(angleOf('arc', P('6'), P('4'), true, 'pi')), '120'); assert.equal(plain(angleOf('area', P('6'), P('12'), true, 'pi')), '120'); assert.equal(plain(angleOf('arc', P('6'), P('6.28'), false, '314')), '60');
  assert.ok(Math.abs(angleOf('arc', P('6'), P('6'), false, 'pi') - 180 / Math.PI) < 1e-9);
  for (const [r, a] of [['5', '72'], ['2.5', '100'], ['7', '1/3']]) { const t = sector(P(r), P(a)); assert.equal(text(angleOf('arc', P(r), t.arc, true, 'pi')), text(P(a))); assert.equal(text(angleOf('area', P(r), t.area, true, 'pi')), text(P(a))); assert.ok(Math.abs(num(t.arc) * num(t.r) / 2 - num(t.area)) < 1e-9); }
  for (const f of [() => sector(P('0'), P('60')), () => sector(P('3'), P('361')), () => sector(P('-3'), P('60')), () => angleOf('arc', P('1'), P('3'), true, 'pi')]) assert.throws(f);
});
test('円すい', () => {
  const c = cone(P('3'), P('5')); assert.deepEqual([plain(c.a), withPi(c.side, 'pi')[0], withPi(c.all, 'pi')[0], c.h], ['216', '15π', '24π', 4]); assert.ok(Math.abs(c.volume - 12) < 1e-9); assert.throws(() => cone(P('5'), P('5')));
  for (const d of [1, 90, 180, 200, 359.995, 360]) assert.ok(!/NaN|undefined/.test(figure(d, 0.5)));
});
