import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDuration, parseClock, sumDurations } from '../assets/js/lib/jikan.js';
import { tripCost } from '../assets/js/lib/nenpi.js';

test('時間：秒つき（00だけ）と「半」を読む', () => {
  assert.equal(parseDuration('7:45:00'), 465);
  assert.equal(parseDuration('7:45:30'), null);
  assert.equal(parseDuration('1時間半'), 90);
  assert.equal(parseDuration('–0:20'), -20);
  assert.equal(parseClock('9:00:00'), 540);
  assert.equal(parseClock('9時半'), 570);
});

test('ガソリン代の1人分：割り切れる額は切り上げで1円増えない', () => {
  assert.equal(tripCost({ km: 50, economy: 11, price: 165, people: 3 }).eachUp, 250);
  for (let km = 10; km <= 600; km += 10) {
    for (let economy = 5; economy <= 30; economy += 1) {
      for (let people = 2; people <= 6; people += 1) {
        assert.equal(tripCost({ km, economy, price: 165, people }).eachUp, Math.ceil((km * 165) / (economy * people)));
      }
    }
  }
});

test('時刻：午前・午後を付けた書き方', () => {
  assert.equal(parseClock('午前9時'), 540);
  assert.equal(parseClock('午後6時半'), 1110);
  assert.equal(parseClock('午後0:15'), 735);
  assert.equal(parseClock('午前12時'), 0);
  assert.equal(parseClock('午後12時'), 720);
  assert.equal(parseClock('午後18時'), null);
});

test('合計：タブ区切りの横並びと、分の桁区切り', () => {
  assert.equal(sumDurations('7:45\t8:15').total, 960);
  assert.equal(sumDurations('1,000分\n20分').total, 1020);
  assert.equal(sumDurations('1:00, 100分').total, 160);
});

test('時間：「1時間30」「45分間」「1,200分」を読む', () => {
  assert.equal(parseDuration('1時間30'), 90);
  assert.equal(parseDuration('45分間'), 45);
  assert.equal(parseDuration('1,200分'), 1200);
  assert.equal(parseDuration('1時間3'), null);
  assert.equal(parseDuration('90'), null);
});
