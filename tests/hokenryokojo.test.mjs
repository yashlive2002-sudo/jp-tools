import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hokenryoKojo, jishinJumin } from '../assets/js/lib/hokenryokojo.js';

test('生命保険料控除：新契約の3区分（国税庁 No.1140 の上限12万円・住民税7万円）', () => {
  const r = hokenryoKojo({ life: { general: 100000, care: 100000, pension: 100000 } });
  assert.deepEqual(r.seimei, [120000, 70000]);
  assert.deepEqual(r.kubun.general, [40000, 28000]);
  assert.deepEqual(hokenryoKojo({ life: { general: 30000 } }).seimei, [25000, 21000]);
});

test('旧契約があるとき：有利なほうを選ぶ', () => {
  // 旧が6万円を超えると、新を足しても旧だけのほうが大きい
  assert.deepEqual(hokenryoKojo({ life: { general: 100000, oldGeneral: 80000 } }).kubun.general, [45000, 35000]);
  assert.deepEqual(hokenryoKojo({ life: { general: 30000, oldGeneral: 30000 } }).kubun.general, [40000, 28000]);
  assert.deepEqual(hokenryoKojo({ life: { general: 120000 }, under23: true }).seimei, [60000, 28000]);
});

test('地震保険料控除：所得税と住民税', () => {
  assert.deepEqual(hokenryoKojo({ jishin: 30000 }).jishin, [30000, 15000]);
  assert.deepEqual(hokenryoKojo({ jishin: 80000 }).jishin, [50000, 25000]);
  assert.deepEqual(hokenryoKojo({ choki: 30000 }).jishin, [15000, 10000]);
  assert.equal(jishinJumin(0, 5000), 5000);
  assert.equal(jishinJumin(0, 15000), 10000);
  assert.equal(jishinJumin(0, 9001), 7001);
  assert.equal(jishinJumin(50000, 20000), 25000);
});

test('減る税金の目安', () => {
  const r = hokenryoKojo({ life: { general: 100000 }, rate: 10 });
  assert.equal(r.shotokuzei, 4084);
  assert.equal(r.juminzei, 2800);
  assert.equal(r.saved, 6884);
  assert.equal(hokenryoKojo().saved, 0);
  assert.throws(() => hokenryoKojo({ rate: 7 }));
  assert.throws(() => hokenryoKojo({ life: { general: -1 } }));
  assert.throws(() => hokenryoKojo({ jishin: NaN }));
});

import { monthly } from '../assets/js/lib/shakaihoken.js';
test('社会保険料：1円未満の月給は、入力なしと同じ扱い', () => {
  assert.throws(() => monthly({ pay: 0.5, pref: '東京都', age: 'under40' }), /月給を入れて/);
});
