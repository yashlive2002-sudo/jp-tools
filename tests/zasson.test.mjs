import test from 'node:test';
import assert from 'node:assert/strict';
import { zassonKojo, zasson, genmenRate } from '../assets/js/lib/zasson.js';

test('雑損控除：2つの式の多いほう', () => {
  const r = zassonKojo({ loss: 2000000, expense: 300000, insurance: 500000, income: 3560000 });
  assert.equal(r.a, 1444000); // 200万+30万-50万-35.6万
  assert.equal(r.b, 250000);
  assert.equal(r.kojo, 1444000);
  assert.equal(r.by, 'a');
  // 所得が多いと、(2)の片付けの支出のほうが多くなる
  const h = zassonKojo({ loss: 1000000, expense: 800000, insurance: 0, income: 15000000 });
  assert.deepEqual([h.a, h.b, h.kojo, h.by], [300000, 750000, 750000, 'b']);
});

test('雑損控除：保険金は損害額から先に引く。盗難に(2)はない', () => {
  const r = zassonKojo({ loss: 1000000, expense: 300000, insurance: 1200000, income: 0 });
  assert.deepEqual([r.net, r.rest, r.b], [100000, 100000, 50000]);
  const t = zassonKojo({ cause: 'tonan', loss: 100000, expense: 200000, income: 10000000 });
  assert.equal(t.kojo, 0);
  assert.equal(t.by, null);
  assert.equal(zassonKojo({ loss: 500000, insurance: 900000, income: 1000000 }).kojo, 0);
});

test('雑損控除：引ききれない分は繰り越し', () => {
  const r = zassonKojo({ loss: 5000000, income: 2000000 });
  assert.deepEqual([r.kojo, r.used, r.carry], [4800000, 2000000, 2800000]);
});

test('雑損控除：減る税金と災害減免法', () => {
  const o = { loss: 2000000, expense: 300000, insurance: 500000, income: 3560000, kojoOther: 1500000 };
  const r = zasson(o);
  assert.deepEqual([r.before, r.after, r.saved, r.genmen], [110700, 31400, 79300, null]);
  assert.deepEqual(zasson({ ...o, half: true }).genmen, { rate: 1, tax: 0, saved: 110700 });
  assert.equal(zasson({ ...o, half: true, cause: 'tonan' }).genmen, null);
  assert.equal(zasson({ ...o, half: true, income: 10000001 }).genmen, null);
});

test('災害減免法の割合の境目', () => {
  assert.deepEqual([5000000, 5000001, 7500000, 7500001, 10000000, 10000001].map(genmenRate), [1, 0.5, 0.5, 0.25, 0.25, 0]);
});

test('雑損控除：入力のエラー', () => {
  assert.throws(() => zassonKojo({ loss: 0, income: 1 }), /損害額/);
  assert.throws(() => zassonKojo({ loss: NaN, income: 1 }), /損害額/);
  assert.throws(() => zassonKojo({ loss: 1, income: NaN }), /所得/);
  assert.throws(() => zassonKojo({ loss: -1, income: 1 }), /損害額/);
  assert.throws(() => zasson({ loss: 1, income: 1, kojoOther: NaN }), /所得控除/);
});
