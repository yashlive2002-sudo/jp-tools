import test from 'node:test';
import assert from 'node:assert/strict';
import { tsukinLimit } from '../assets/js/lib/tsukin.js';

// 国税庁「通勤手当の非課税限度額の改正に関するＱ＆Ａ」（令和8年4月）Ｑ3-1・Ｑ3-2 のケースA〜E と Ｑ4-2
test('国税庁のＱ＆Ａの計算例と一致する', () => {
  for (const [p, limit, taxable] of [
    [{ km: 50, parking: 8000, paid: 40300 }, 37300, 3000],
    [{ km: 50, parking: 8000, paid: 36000 }, 37300, 0],
    [{ km: 50, parking: 4400, paid: 37400 }, 36700, 700],
    [{ km: 50, parking: 4400, paid: 35000 }, 36700, 0],
    [{ km: 50, parking: 4000, fare: 115000, paid: 151300 }, 150000, 1300],
    [{ km: 50, parking: 6000, paid: 38300 }, 37300, 1000],
  ]) {
    const r = tsukinLimit(p);
    assert.equal(r.limit, limit); assert.equal(r.taxable, taxable);
  }
});
test('距離の区分の境目、2km未満、定期代・有料道路', () => {
  for (const [km, v] of [[1.9, 0], [2, 4200], [9.9, 4200], [10, 7300], [55, 38700], [64.9, 38700], [65, 45700], [95, 66400], [500, 66400]]) assert.equal(tsukinLimit({ km }).limit, v);
  assert.equal(tsukinLimit({ km: 1.9, parking: 3000 }).limit, 0);
  assert.equal(tsukinLimit({ km: 1.9, fare: 8000 }).limit, 8000);
  assert.equal(tsukinLimit({ fare: 150001 }).limit, 150000);
  assert.equal(tsukinLimit({ km: 20, toll: 12000 }).limit, 25500);
  assert.equal(tsukinLimit({ km: 20 }).taxable, null);
});
test('おかしな入力はエラー', () => {
  for (const p of [{}, { km: -1 }, { km: NaN }, { km: 501 }, { km: 5, parking: -1 }, { fare: 1.5 }, { km: 5, paid: NaN }]) assert.throws(() => tsukinLimit(p));
});

test('片道2km未満は有料道路の料金も非課税にならない', () => {
  assert.equal(tsukinLimit({ km: 1, toll: 5000 }).limit, 0);
  assert.equal(tsukinLimit({ km: 2, toll: 5000 }).limit, 9200);
  assert.throws(() => tsukinLimit({ toll: 5000, fare: 1000 }));
});
