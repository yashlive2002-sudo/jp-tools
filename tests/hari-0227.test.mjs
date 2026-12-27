import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scaleLine } from '../assets/js/lib/ryori.js';
import { parseClosedDays } from '../assets/js/lib/holidays.js';
import { fromKanji } from '../assets/js/lib/kanjisu.js';
const x = (s, k = 2) => scaleLine(s, k).text;
test('レシピ：「大さじ1半」「半丁」「⅛」を読む', () => {
  assert.equal(x('みりん 大さじ1半'), 'みりん 大さじ3'); assert.equal(x('みりん 大さじ１杯半'), 'みりん 大さじ3杯'); assert.equal(x('豆腐 半丁'), '豆腐 1丁');
  assert.equal(x('玉ねぎ（大） 半個', 3), '玉ねぎ(大) 1と1/2個'); assert.equal(x('塩 小さじ⅛'), '塩 小さじ1/4'); assert.equal(x('煮る時間 1時間半'), '煮る時間 1時間半'); assert.equal(x('半熟卵 2個'), '半熟卵 4個');
});
test('会社の休み：日付の後ろに数字だけが続くときは、だまって無視せず止める', () => {
  for (const s of ['8/13 14 15', '1/2 3', '8/13 14日', '8/13〜8/16 17']) assert.throws(() => parseClosedDays(s), /読み取れません/, s);
  assert.equal(parseClosedDays('6/1 創立50周年')[0].name, '創立50周年'); assert.equal(parseClosedDays('8/13 夏休み1日目')[0].name, '夏休み1日目');
  assert.deepEqual(parseClosedDays('12/29〜翌1/3')[0], { from: 1229, to: 103, yearly: true, name: '' });
  assert.equal(new Date(parseClosedDays('2026/12/29〜翌年1/3')[0].to).toISOString().slice(0, 10), '2027-01-03');
});
test('漢数字：桁区切りでないカンマは、つなげて読まない', () => {
  for (const s of ['1,2万', '1、2', '12,34円', '1,234,5']) assert.throws(() => fromKanji(s), /読み取れません/, s);
  assert.equal(fromKanji('金 1,234,500円也'), 1234500); assert.equal(fromKanji('1万4,000円'), 14000); assert.equal(fromKanji('一、二三四'), 1234); assert.equal(fromKanji('1,200万円'), 12000000);
});
