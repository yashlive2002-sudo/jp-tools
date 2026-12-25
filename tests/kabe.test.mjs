import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, fuyoKojo, dependentLimit, premium } from '../assets/js/lib/kabe.js';

const base = { age: 30, relation: 'spouse' };

test('壁: 住民税119万円・所得税178万円の境界', () => {
  assert.equal(judge({ ...base, pay: 1190000 }).jumin.free, true);
  assert.equal(judge({ ...base, pay: 1190001 }).jumin.free, false);
  assert.equal(judge({ ...base, pay: 1780000 }).shotoku.free, true);
  assert.equal(judge({ ...base, pay: 1780001 }).shotoku.free, false);
  assert.equal(judge({ ...base, age: 17, relation: 'parent', pay: 2090000 }).jumin.free, true);
  assert.equal(judge({ ...base, age: 18, relation: 'parent', pay: 2090000 }).jumin.free, false);
});

test('壁: 配偶者控除・配偶者特別控除（国税庁 No.1191・1195）', () => {
  const k = (pay, age = 30) => fuyoKojo({ pay, age, relation: 'spouse' });
  assert.deepEqual(k(1360000), { name: '配偶者控除', amount: 380000 });
  assert.equal(k(1360000, 70).amount, 480000);
  assert.deepEqual(k(1360001), { name: '配偶者特別控除', amount: 380000 });
  assert.equal(k(1690000).amount, 380000);
  assert.equal(k(1690001).amount, 360000);
  assert.equal(k(2070000).amount, 30000);
  assert.equal(k(2070001).amount, 0);
});

test('壁: 子などの扶養控除・特定親族特別控除（No.1180・1177）', () => {
  const k = (pay, age) => fuyoKojo({ pay, age, relation: 'parent' }).amount;
  assert.equal(k(1360000, 15), 0);
  assert.equal(k(1360000, 16), 380000);
  assert.equal(k(1360000, 19), 630000);
  assert.equal(k(1360000, 22), 630000);
  assert.equal(k(1360000, 23), 380000);
  assert.equal(k(1360000, 70), 480000);
  assert.equal(k(1360001, 20), 630000);
  assert.equal(k(1590000, 20), 630000);
  assert.equal(k(1590001, 20), 610000);
  assert.equal(k(1970000, 20), 30000);
  assert.equal(k(1970001, 20), 0);
  assert.equal(k(1360001, 18), 0);
  assert.equal(k(1360001, 23), 0);
});

test('壁: 社会保険の扶養と加入', () => {
  assert.equal(dependentLimit({ age: 30, relation: 'spouse' }), 1300000);
  assert.equal(dependentLimit({ age: 20, relation: 'spouse' }), 1300000);
  assert.equal(dependentLimit({ age: 19, relation: 'parent' }), 1500000);
  assert.equal(dependentLimit({ age: 23, relation: 'parent' }), 1300000);
  assert.equal(dependentLimit({ age: 60, relation: 'spouse' }), 1800000);
  assert.equal(judge({ ...base, pay: 1299999 }).shaho.status, 'dependent');
  assert.equal(judge({ ...base, pay: 1300000 }).shaho.status, 'out');
  // 交通費は社会保険の収入に入る
  assert.equal(judge({ ...base, pay: 1250000, commute: 60000 }).shaho.status, 'out');
  assert.equal(judge({ ...base, pay: 1000000, hours: 'mid', big: true }).shaho.status, 'join');
  assert.equal(judge({ ...base, pay: 1000000, hours: 'mid', big: false }).shaho.status, 'dependent');
  assert.equal(judge({ ...base, pay: 1000000, age: 20, relation: 'parent', student: true, hours: 'mid', big: true }).shaho.status, 'dependent');
  assert.equal(judge({ ...base, pay: 1000000, student: true, hours: 'long' }).shaho.status, 'join');
  assert.equal(judge({ ...base, pay: 1000000, insured: false }).shaho.status, 'self');
  assert.equal(judge({ ...base, pay: 1000000, relation: 'none' }).kojo, null);
});

test('壁: 次の壁と保険料の目安', () => {
  assert.deepEqual(judge({ ...base, pay: 1000000 }).next, { name: '住民税がかかり始める', limit: 1190000, room: 190000 });
  assert.equal(judge({ ...base, pay: 1200000 }).next.room, 99999);
  assert.equal(judge({ ...base, pay: 1650000 }).next.limit, 1690000);
  assert.equal(judge({ ...base, pay: 3000000 }).next, null);
  // 月10万円・東京都・40歳未満: 健康保険 4,826円＋支援金 113円＋厚生年金 8,967円
  assert.equal(premium({ pay: 1200000, age: 30 }), (4826 + 113 + 8967) * 12);
});
