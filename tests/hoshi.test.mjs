import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHour, parseAngle, monthsAfter, movedAngle, hourAt, hourText, isDaytime } from '../assets/js/lib/hoshi.js';

test('星の動き: 1か月後に同じ位置に見えるのは2時間早い', () => {
  assert.equal(hourAt(1, 20, 0), 18);
  assert.equal(hourAt(11, 20, 0), 22);
  assert.equal(hourAt(6, 20, 0), 8);
  assert.equal(hourAt(2, 1, 0), 21);
});

test('星の動き: 動いた角度は、時刻と月の合計', () => {
  assert.equal(movedAngle(0, 20, 22), 30);
  assert.equal(movedAngle(1, 20, 20), 30);
  assert.equal(movedAngle(1, 20, 18), 0);
  assert.equal(movedAngle(11, 20, 20), -30);
  assert.equal(movedAngle(3, 20, 2), 180);
  assert.equal(movedAngle(0, 23, 1), 30);
  assert.equal(hourAt(1, 20, 60), 22);
  assert.equal(monthsAfter(11, 2), 3);
});

test('星の動き: 時刻と角度の読み取り', () => {
  assert.equal(parseHour('２０時', 'x'), 20);
  assert.equal(parseHour('午後8時', 'x'), 20);
  assert.equal(parseHour('午前0時', 'x'), 0);
  assert.equal(parseHour('午前12時', 'x'), 0);
  assert.equal(parseHour('午後8時半ごろ', 'x'), 20.5);
  assert.equal(parseHour('20:30', 'x'), 20.5);
  assert.equal(parseHour('24時', 'x'), 0);
  assert.equal(parseHour('', 'x'), null);
  assert.throws(() => parseHour('25時', 'x'), /読めません/);
  assert.throws(() => parseHour('午後20時', 'x'), /読めません/);
  assert.throws(() => parseHour('20:3', 'x'), /読めません/);
  assert.equal(parseAngle('30°'), 30);
  assert.throws(() => parseAngle('-30'), /読めません/);
  assert.equal(hourText(20), '午後8時（20時）');
  assert.equal(hourText(0.5), '午前0時30分（真夜中）');
  assert.equal(hourText(12), '正午');
  assert.equal(isDaytime(8), true);
  assert.equal(isDaytime(18), false);
});
