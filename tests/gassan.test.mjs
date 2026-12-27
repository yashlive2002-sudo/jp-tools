import test from 'node:test';
import assert from 'node:assert/strict';
import { gassan, OVER70, UNDER70 } from '../assets/js/lib/gassan.js';
const M = 10000;
test('厚生労働省の例：75歳以上の非課税の夫婦、医療30万円＋介護30万円 → 29万円戻り、31万円に', () => {
  const r = gassan({ cls: 'low2', iryo: 30 * M, kaigo: 30 * M }); assert.deepEqual([r.back, r.pay, r.fromIryo, r.fromKaigo], [29 * M, 31 * M, 145000, 145000]);
});
test('協会けんぽの上限額の表', () => {
  assert.deepEqual(OVER70.map((x) => x[3] / M), [212, 141, 67, 56, 31, 19]); assert.deepEqual(UNDER70.map((x) => x[3] / M), [212, 141, 67, 60, 34]);
});
test('501円以上で支給。どちらかが0円なら支給なし', () => {
  const f = (iryo, kaigo) => { const r = gassan({ cls: 'ippan', iryo, kaigo }); return [r.back, r.reason]; };
  assert.deepEqual([f(300500, 260000), f(300501, 260000), f(300000, 260000), f(0, 900000), f(900000, 0)], [[0, 'small'], [501, null], [0, 'under'], [0, 'zero'], [0, 'zero']]);
});
test('低所得Ⅰで介護を使う人が2人以上なら31万円', () => { assert.deepEqual([gassan({ cls: 'low1', iryo: 2e5, kaigo: 2e5 }).cap, gassan({ cls: 'low1', iryo: 2e5, kaigo: 2e5, users: 2 }).cap, gassan({ cls: 'low2', iryo: 2e5, kaigo: 2e5, users: 2 }).cap], [190000, 310000, 310000]); });
test('分け方の合計と、戻ったあとの負担がいつも合う', () => {
  let c = 0; for (const [cls] of [...OVER70, ...UNDER70]) for (let i = 0; i <= 1500000; i += 71113) for (let k = 0; k <= 600000; k += 24571) {
    const r = gassan({ cls, iryo: i, kaigo: k }); assert.equal(r.fromIryo + r.fromKaigo, r.back); assert.equal(r.pay + r.back, i + k); if (r.back) { assert.equal(r.pay, r.cap); assert.ok(Math.abs(r.fromIryo / r.back - i / (i + k)) < 0.01); } c += 1;
  } assert.equal(c, 11 * 22 * 25);
});
test('まちがった入力', () => { for (const x of [{ cls: 'x' }, { iryo: -1 }, { kaigo: NaN }, { iryo: 1e9 }]) assert.throws(() => gassan({ cls: 'e', iryo: 1, kaigo: 1, ...x })); });
