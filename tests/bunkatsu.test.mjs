import test from 'node:test';
import assert from 'node:assert/strict';
import { bunkatsu, kigen } from '../assets/js/lib/bunkatsu.js';
import { pension } from '../assets/js/lib/nenkingaku.js';

test('年金分割：額', () => {
  // 年収600万円・20年：50万円×5.481/1000×240月＝657,720円。片方が会社員でなければ、50%で半分が移る
  const r = bunkatsu({ high: 6000000, highYears: 20 }); assert.deepEqual(r.before, [657720, 0]); assert.equal(r.move, 328860); assert.deepEqual(r.after, [328860, 328860]); assert.equal(r.monthly, 27405);
  assert.equal(r.before[0], pension({ paidYears: 40, koseiYears: 20, pay: 500000 }).kosei);
  // 年金機構のパンフレットの図：75%と25%を50%で分けると、半分ずつになる
  const p = bunkatsu({ high: 6000000, low: 2000000, highYears: 10, lowYears: 10 }); assert.equal(Math.round(p.share), 25); assert.equal(p.after[0], p.after[1]); assert.equal(p.before[0] + p.before[1], p.after[0] + p.after[1]);
  assert.equal(bunkatsu({ high: 6000000, highYears: 20, ratio: 30 }).move, Math.round(657720 * 0.3));
  // 3号分割は、扶養に入っていた期間の2分の1だけ
  assert.equal(bunkatsu({ high: 6000000, highYears: 20, type: 'san', sanYears: 10 }).move, 164430); assert.equal(bunkatsu({ high: 6000000, highYears: 20, type: 'san', sanYears: 0 }).move, 0);
  for (const bad of [{ ratio: 51 }, { ratio: 10, low: 5000000, lowYears: 20 }, { low: 7000000, lowYears: 20 }, { highYears: 0 }, { high: NaN }, { type: 'san', sanYears: 21 }]) assert.throws(() => bunkatsu({ high: 6000000, highYears: 20, ...bad }));
});
test('年金分割：請求の期限（2026年4月1日から5年）', () => {
  assert.deepEqual(kigen('2026-03-31'), { years: 2, last: '2028-03-31' }); assert.deepEqual(kigen('2026-04-01'), { years: 5, last: '2031-04-01' });
  assert.equal(kigen('2026-12-31').last, '2031-12-31'); assert.equal(kigen('2028-02-28').last, '2033-02-28'); assert.equal(kigen('2028-02-29').last, '2033-02-28');
  for (const bad of ['', '2026-02-30', '1999-01-01', undefined]) assert.throws(() => kigen(bad));
});
