import test from 'node:test';
import assert from 'node:assert/strict';
import { teate, selfLimit, familyLimit, fromSalary, salaryMax } from '../assets/js/lib/tokuji.js';
import { kyuyoR7 } from '../assets/js/lib/kokuho.js';

const PARENT = [[4596000, 6420000], [4976000, 6862000], [5356000, 7284000], [5736000, 7707000], [6116000, 8129000], [6496000, 8546000]];
const FAMILY = [[6287000, 8319000], [6536000, 8586000], [6749000, 8799000], [6962000, 9012000], [7175000, 9225000], [7388000, 9438000]];
const PERSON = [[3758000, 5372000], [4138000, 5848000], [4518000, 6324000], [4898000, 6776000], [5278000, 7198000], [5658000, 7620000]];
test('障害の手当：厚生労働省の所得の表（扶養0〜5人）と、収入の目安', () => {
  for (let n = 0; n <= 5; n++) {
    assert.equal(selfLimit('tokuji', n), PARENT[n][0]); assert.equal(familyLimit(n), FAMILY[n][0]); assert.equal(selfLimit('tokusho', n), PERSON[n][0]); assert.equal(selfLimit('shoji', n), PERSON[n][0]);
    // 表の「収入額の目安」は、給与所得控除と10万円だけを引いた計算と合う（給与所得の表が4,000円刻み＝所得で3,200円刻みなので、その半分までのずれを許す）
    for (const [limit, pay] of [PARENT[n], FAMILY[n], PERSON[n]]) assert.ok(Math.abs(kyuyoR7(pay) - 100000 - limit) <= 1600, `${pay}`);
  }
  assert.equal(selfLimit('tokuji', 3, 1, 1), 5736000 + 350000);
});
test('障害の手当：額と、限度額の境目', () => {
  const k = { kind: 'tokuji', grade1: 1, people: 1 };
  assert.equal(teate(k).month, 58450); assert.equal(teate({ ...k, grade1: 0, grade2: 1 }).month, 38930); assert.equal(teate({ ...k, grade1: 1, grade2: 2 }).month, 136310);
  assert.equal(teate({ kind: 'tokusho' }).month, 30450); assert.equal(teate({ kind: 'shoji' }).month, 16560);
  const max = salaryMax(selfLimit('tokuji', 1), 'tokuji'); assert.equal(teate({ ...k, salary: max }).ok, true); assert.equal(teate({ ...k, salary: max + 1000 }).selfOver, true);
  assert.equal(teate({ ...k, salary: max + 1000, cut: 270000 }).ok, true);
  const f = salaryMax(familyLimit(0), 'tokusho'); assert.equal(teate({ kind: 'tokusho', famSalary: f }).ok, true); assert.equal(teate({ kind: 'tokusho', famSalary: f + 1000 }).famOver, true);
  // 本人の所得は、ちょうど限度額なら受け取れる（「超えるとき」に止まる）
  assert.equal(teate({ kind: 'tokusho', shotoku: 3758000 }).ok, true); assert.equal(teate({ kind: 'tokusho', shotoku: 3758001 }).month, 0);
  assert.equal(fromSalary(6420000, 'tokuji'), kyuyoR7(6420000) - 180000); assert.equal(fromSalary(500000, 'tokuji'), 0);
  for (const bad of [{ kind: 'x' }, { ...k, grade1: 0 }, { ...k, teen: 2 }, { ...k, salary: NaN }, { ...k, salary: -1 }, { ...k, people: 1.5 }]) assert.throws(() => teate(bad));
});
