import test from 'node:test';
import assert from 'node:assert/strict';
import { receipt, regNo, readAmount } from '../assets/js/lib/ryoshu.js';
const date = '2026-12-25';
test('領収書：国税庁の例（48,000円＋消費税4,800円は、印紙がいらない）', () => {
  const r = receipt({ std: 52800, date }); assert.deepEqual([r.total, r.tax, r.base, r.stamp], [52800, 4800, 48000, 0]);
  assert.equal(receipt({ std: 52800, date, showTax: false }).stamp, 200); // 税額を分けて書かないと、全額で判定
  assert.equal(receipt({ std: 52800, date, showTax: false, business: false }).stamp, 0);
  assert.equal(receipt({ std: 55000, date }).stamp, 200); assert.deepEqual([54998, 54999].map((std) => receipt({ std, date }).base), [49999, 50000]); assert.equal(receipt({ std: 54998, date }).stamp, 0);
});
test('領収書：税率ごとの内訳と、食品の税率が変わる日', () => {
  const r = receipt({ std: 1100, food: 1080, date }); assert.deepEqual(r.lines.map((l) => [l.rate, l.excl, l.tax]), [[10, 1000, 100], [8, 1000, 80]]);
  assert.deepEqual(receipt({ food: 1010, date: '2027-04-01' }).lines.map((l) => [l.rate, l.tax]), [[1, 10]]);
  assert.throws(() => receipt({ date }), /金額/); assert.throws(() => receipt({ std: 1.5, date }), /整数/); assert.throws(() => receipt({ std: 1, food: 1, date: '' }), /日付/);
});
test('領収書：登録番号', () => { assert.equal(regNo('Ｔ１２３４-567890123'), 'T1234567890123'); assert.equal(regNo(' '), ''); assert.throws(() => regNo('1234567890123'), /T/); });
test('領収書：貼り付けた金額の書き方', () => {
  for (const s of ['33000', '33,000', '¥33,000-', '￥３３，０００－', '33,000円也', '3万3000円', '金33,000円也', '33,000円（税込）', '税込 33,000円', '¥33,000.-']) assert.equal(readAmount(s), 33000, s);
  assert.equal(readAmount(' '), 0);
  for (const s of ['-100', 'abc', '100.5']) assert.ok(Number.isNaN(readAmount(s)), s);
});
