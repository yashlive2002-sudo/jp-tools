import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNum, add, sub, mul, div } from '../assets/js/lib/hissan.js';
import { over75 } from '../assets/js/lib/madoguchi.js';
const P = parseNum, text = (row) => Object.keys(row.cells).map(Number).sort((a, b) => a - b).map((k) => row.cells[k]).join('');

test('筆算: 答え', () => {
  assert.equal(add(P('12.5'), P('3.48')).answer, '15.98'); assert.equal(add(P('999'), P('1')).answer, '1,000');
  assert.equal(sub(P('1000'), P('1')).answer, '999'); assert.equal(sub(P('3'), P('10')).answer, '−7'); assert.equal(sub(P('5'), P('5')).answer, '0');
  assert.equal(mul(P('2.4'), P('1.35')).answer, '3.24'); assert.equal(mul(P('0'), P('5')).answer, '0');
  let r = div(P('358'), P('14')); assert.deepEqual([r.answer, r.rest], ['25', '8']);
  r = div(P('7.5'), P('0.4')); assert.deepEqual([r.answer, r.rest], ['18', '0.3']);
  r = div(P('1'), P('8'), 'end'); assert.deepEqual([r.answer, r.exact], ['0.125', true]);
  assert.equal(div(P('1'), P('3'), 'end').answer, '0.33333333'); assert.equal(div(P('6.0'), P('3'), 'end').answer, '2');
  assert.throws(() => div(P('1'), P('0'))); for (const s of ['', '-1', 'abc', '1234567890', '1.2.3']) assert.throws(() => P(s), s);
});
test('筆算: わり算の図（358 ÷ 14）', () => {
  assert.deepEqual(div(P('358'), P('14')).rows.map(text), ['25', '14358', '28', '78', '70', '8']);
});
test('筆算: かけ算の図は、0の段を省く', () => {
  assert.deepEqual(mul(P('123'), P('406')).rows.map(text), ['123', '406', '738', '492', '49938']);
});
test('筆算: くり下がりが0をまたぐ', () => {
  const r = sub(P('1002'), P('7')); assert.equal(text(r.rows[0]), '09912'); assert.equal(text(r.rows.at(-1)), '0995'.replace(/^0/, ''));
});
test('筆算: いろいろな数で、たしかめの式が合う', () => {
  let s = 7; const rnd = (m) => (s = (s * 48271) % 2147483647) % m;
  const big = (t) => { const m = t.replace(/,/g, '').replace('−', '-'), [i, f = ''] = m.split('.'); return BigInt(i + f.padEnd(30, '0')); };
  for (let i = 0; i < 20000; i++) {
    const mk = () => { const d = rnd(4), n = String(rnd(10 ** (1 + rnd(6)))).padStart(d + 1, '0'); return d ? `${n.slice(0, -d)}.${n.slice(-d)}` : n; };
    const a = mk(), b = mk(), x = P(a), y = P(b), A = big(a), B = big(b), U = 10n ** 30n;
    assert.equal(big(add(x, y).answer), A + B, `${a}+${b}`);
    const m = sub(x, y); assert.equal(big(m.answer) * 1n, A - B, `${a}-${b}`);
    assert.equal(big(mul(x, y).answer) * U, A * B, `${a}*${b}`);
    if (y.n) for (const k of [0, 2, 'end']) { const r = div(x, y, k), R = big(r.rest); assert.equal(big(r.answer) * B + R * U, A * U, `${a}/${b} ${k}`); assert.ok(R >= 0n && (k !== 0 || R < B), `${a}/${b} あまり`); assert.ok(r.rows.every((w) => Object.keys(w.cells).every((c) => c >= 0 && c < r.cols))); }
  }
});
test('窓口負担: 所得の合計が210万円以下なら3割にならない', () => {
  const q = { people: 1, kazei: 1500000, nenkin: 2500000, shunyu: 4000000 };
  assert.equal(over75(q).rate, 3); assert.equal(over75({ ...q, base: 2100000 }).rate, 2); assert.equal(over75({ ...q, base: 2100001 }).rate, 3);
});
