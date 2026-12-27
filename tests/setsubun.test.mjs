import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ehou, mame, SETSUBUN } from '../assets/js/lib/setsubun.js';

test('恵方は十干で決まる', () => {
  assert.deepEqual([2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034].map((y) => ehou(y).name),
    ['西南西', '南南東', '北北西', '南南東', '東北東', '西南西', '南南東', '北北西', '南南東', '東北東']);
  assert.equal(ehou(2027).deg, 345);
});
test('節分の日（暦要項）', () => assert.equal(SETSUBUN[2027], '2027-02-03'));
test('豆の数：誕生日が節分の当日・翌日', () => {
  assert.deepEqual(mame('1990-02-03', 2027), { man: 37, plus: 38, kazoe: 38, hard: true });
  assert.deepEqual(mame('1990-02-04', 2027), { man: 36, plus: 37, kazoe: 38, hard: true });
});
test('5歳以下かどうかは節分の日の満年齢', () => {
  assert.equal(mame('2021-02-03', 2027).hard, true);
  assert.equal(mame('2021-02-04', 2027).hard, false);
  assert.equal(mame('2027-02-03', 2027).man, 0);
});
test('うるう日生まれ', () => assert.equal(mame('2020-02-29', 2027).man, 6));
test('おかしな入力', () => {
  assert.throws(() => mame('2027-02-04', 2027), /後に生まれた/);
  assert.throws(() => mame('', 2027), /生年月日/);
  assert.throws(() => mame('0001-01-01', 2027), /1900年/);
  assert.throws(() => mame('2000-01-01', 2028), /まだ/);
});
