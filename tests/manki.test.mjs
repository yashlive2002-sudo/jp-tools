import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kind, ichiji, bunri } from '../assets/js/lib/manki.js';
import { gain, extraTax } from '../assets/js/lib/gold.js';
import { kyuyo } from '../assets/js/lib/shinkoku.js';
const M = 10000;
test('税金の種類（No.1755・No.1750の表）', () => {
  const k = (event, payer, short) => kind({ event, payer, short });
  assert.deepEqual([k('manki', 'me'), k('manki', 'other'), k('manki', 'me', true), k('shibo', 'me'), k('shibo', 'dead'), k('shibo', 'other')], ['ichiji', 'zoyo', 'bunri', 'ichiji', 'sozoku', 'zoyo']); assert.throws(() => k('x', 'me'));
});
test('一時所得：50万円と2分の1', () => {
  assert.equal(ichiji({ got: 500 * M, paid: 400 * M }).taxable, 25 * M); assert.equal(ichiji({ got: 450 * M, paid: 400 * M }).taxable, 0); assert.equal(ichiji({ got: 300 * M, paid: 400 * M }).taxable, 0);
  assert.equal(ichiji({ got: 450 * M, paid: 400 * M, extra: 30 * M }).taxable, 15 * M);
  for (let p = 0; p < 900; p += 13) assert.equal(ichiji({ got: (100 + p) * M, paid: 100 * M }).taxable, gain([{ sell: (100 + p) * M, buy: 100 * M, long: true }]).taxable);
});
test('会社員の申告の境目は利益90万円', () => {
  const need = (p) => kyuyo({ pay: 500 * M, other: ichiji({ got: p * M, paid: 0 }).taxable }).need; assert.equal(need(90), false); assert.equal(need(90.0002), true);
});
test('一括払い・5年以内は20.315%', () => {
  assert.equal(bunri({ got: 110 * M, paid: 100 * M }).tax, 20315); assert.equal(bunri({ got: 90 * M, paid: 100 * M }).tax, 0); assert.throws(() => bunri({ got: -1, paid: 0 }));
});
test('金・満期金の増える税金を、段ごとに積み上げる方法と比べる', () => {
  // 所得税は「段の幅 × 率」を足す。住民税は10%
  const T = [[1950000, 0.05], [3300000, 0.1], [6950000, 0.2], [9000000, 0.23], [18000000, 0.33], [40000000, 0.4], [Infinity, 0.45]], K = (s) => (s <= 4890000 ? 1040000 : s <= 6550000 ? 670000 : s <= 23500000 ? 620000 : s <= 24000000 ? 480000 : s <= 24500000 ? 320000 : s <= 25000000 ? 160000 : 0);
  const tax = (s, k) => { const z = Math.floor(Math.max(0, s - k - K(s)) / 1000) * 1000; let t = 0, lo = 0; for (const [hi, r] of T) { t += Math.max(0, Math.min(z, hi) - lo) * r; lo = hi; } return Math.floor((Math.round(t) * 1.021 + 1e-6) / 100) * 100; };
  for (let i = 0; i < 4000; i++) { const base = (i * 7919) % 30000000, k = (i * 104729) % 3000000, g = (i * 15485863) % 20000000, r = extraTax({ other: base, kojo: k, taxable: g }); assert.equal(r.shotoku, Math.max(0, tax(base + g, k) - tax(base, k)), `${base} ${k} ${g}`); }
});
