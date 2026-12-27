import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kazokukojo } from '../assets/js/lib/kazokukojo.js';

test('ひとり親（母）・年収400万円：手計算と同じ', () => {
  const r = kazokukojo({ income: 4000000, child: 1, single: 'mother' });
  // 所得276万 − 基礎104万 − 社保60万 = 112万 → 77万円。5%と2.1%
  assert.deepEqual(r.shotokuzei, [57100, 39300]);
  // 課税173万 → 143万円。調整控除2,500 → 5,000円、均等割など5,000円
  assert.deepEqual(r.juminzei, [175500, 143000]);
  assert.equal(r.saved, 50300);
  assert.deepEqual(r.kojo, [350000, 300000]);
  assert.equal(kazokukojo({ income: 4000000, child: 1, single: 'father' }).juminzei[1], 145000);
});

test('控除の額（国税庁の表・西宮市の表）', () => {
  const k = (o) => kazokukojo({ income: 5000000, ...o }).kojo;
  assert.deepEqual(k({ child: 2 }), [0, 0]);
  assert.deepEqual(k({ teen: 1, student: 1 }), [1010000, 780000]);
  assert.deepEqual(k({ elder: 1, elderHome: 1 }), [1060000, 830000]);
  assert.deepEqual(k({ spouse: 'old' }), [480000, 380000]);
  assert.deepEqual(k({ self: 'normal' }), [270000, 260000]);
  assert.deepEqual(k({ self: 'special' }), [400000, 300000]);
  assert.deepEqual(k({ child: 1, together: 1 }), [750000, 530000]);
  assert.deepEqual(k({ single: 'kafu' }), [270000, 260000]);
});

test('本人の所得が500万円を超えると、ひとり親控除・寡婦控除はない', () => {
  // 給与6,777,777円 → 所得499万9,999円、6,777,779円 → 500万1円
  assert.equal(kazokukojo({ income: 6777778, child: 1, single: 'mother' }).over, false);
  const r = kazokukojo({ income: 6777780, child: 1, single: 'mother' });
  assert.equal(r.over, true); assert.deepEqual(r.kojo, [0, 0]);
});

test('本人が障害者・ひとり親・寡婦なら、所得135万円まで住民税がかからない', () => {
  assert.equal(kazokukojo({ income: 2090000, self: 'normal' }).juminzei[1], 0);
  assert.ok(kazokukojo({ income: 2090001, self: 'normal' }).juminzei[1] > 0);
  // 家族が障害者でも、この特例はない
  assert.ok(kazokukojo({ income: 2090000, elder: 1, normal: 1 }).juminzei[1] > 0);
});

test('年収850万円を超えると、所得金額調整控除も入る', () => {
  const r = kazokukojo({ income: 10000000, child: 1 });
  assert.equal(r.shotoku, 7900000); assert.deepEqual(r.kojo, [0, 0]); assert.ok(r.saved > 0);
  assert.equal(kazokukojo({ income: 13000000, spouse: 'young' }).spouseOver, true);
});

test('人をふやして税金が増えることはない', () => {
  for (let income = 0; income <= 20000000; income += 370000) for (const o of [{ spouse: 'young' }, { teen: 1 }, { student: 2 }, { elderHome: 1 }, { child: 1, single: 'father' }, { self: 'special' }, { child: 3 }])
    assert.ok(kazokukojo({ income, ...o }).saved >= 0, JSON.stringify([income, o]));
});

test('おかしな入力', () => {
  for (const o of [{ income: NaN }, { income: 3e7 }, { income: 4e6, normal: 1 }, { income: 4e6, single: 'mother' }, { income: 4e6, child: 1, spouse: 'young', single: 'father' }, { income: 4e6, child: 1.5 }, { income: 4e6, shakai: -1 }, { income: 4e6, single: 'toString' }])
    assert.throws(() => kazokukojo(o));
});
