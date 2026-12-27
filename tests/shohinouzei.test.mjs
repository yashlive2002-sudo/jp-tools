import test from 'node:test';
import assert from 'node:assert/strict';
import { shohinouzei, KINDS } from '../assets/js/lib/shohinouzei.js';
const by = (r, k) => r.rows.find((x) => x.key === k);

test('国税庁の手引きの計算例（売上6,609,330円・値引き192,900円 → 116,500円）', () => {
  const r = by(shohinouzei({ sales: [6609330, 0], returns: 192900 }), 'special');
  assert.deepEqual([r.national, r.local, r.sum], [90900, 25600, 116500]);
});
test('売上770万円：2割14万円、3割21万円、業種ごとの簡易課税', () => {
  assert.equal(by(shohinouzei({ sales: [7700000, 0] }), 'special').sum, 140000);
  assert.equal(by(shohinouzei({ year: 2027, sales: [7700000, 0] }), 'special').sum, 210000);
  assert.deepEqual(KINDS.map((k) => by(shohinouzei({ sales: [7700000, 0], kind: k.key }), 'simple').sum), [70000, 140000, 210000, 280000, 350000, 420000]);
});
test('別の式（整数だけ）と一致する', () => {
  let n = 0; const B = BigInt, f = (a, u) => a / u * u, tot = (x) => { if (x < 0n) return Number(x - (-x * 22n / 78n)); const a = f(x, 100n); return Number(a + f(a * 22n / 78n, 100n)); };
  for (const s10 of [0, 999, 1100, 550000, 1234567, 3300001, 7699999, 10999999, 49876543]) for (const s8 of [0, 1080, 777777, 5400000]) for (const b10 of [0, 330001, 2222222, 9999999]) for (const b8 of [0, 54321, 1080000]) for (const k of KINDS) for (const year of [2026, 2027]) {
    if (!(s10 + s8)) continue;
    const t10 = f(B(s10) * 100n / 110n, 1000n) * 78n / 1000n, t8 = f(B(s8) * 100n / 108n, 1000n) * 624n / 10000n, T = t10 + t8;
    const cut = (p) => T - t10 * B(p) / 100n - t8 * B(p) / 100n, r = shohinouzei({ year, sales: [s10, s8], buys: [b10, b8], kind: k.key });
    assert.equal(by(r, 'special').sum, tot(cut(year === 2026 ? 80 : 70))); assert.equal(by(r, 'simple').sum, tot(cut(k.rate)));
    assert.equal(by(r, 'general').sum, tot(T - B(b10) * 78n / 1100n - B(b8) * 624n / 10800n)); n += 3;
  }
  assert.equal(n, 15120);
});
test('使えない方法は選ばない・還付・入力の誤り', () => {
  assert.equal(shohinouzei({ sales: [7700000, 0], base: 'mid' }).best[0].key, 'simple');
  assert.equal(shohinouzei({ sales: [7700000, 0], base: 'high' }).best[0].key, 'general');
  assert.equal(shohinouzei({ sales: [1100000, 0], buys: [2200000, 0] }).min, -100000);
  assert.deepEqual(shohinouzei({ sales: [7700000, 0], kind: 2 }).best.map((x) => x.key), ['special', 'simple']);
  for (const o of [{ sales: [0, 0] }, { sales: [NaN, 0] }, { sales: [1, 0], year: 2030 }, { sales: [1, 0], kind: 9 }, { sales: [1, 0], returns: 5 }]) assert.throws(() => shohinouzei(o));
});
