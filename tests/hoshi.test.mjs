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

test('星の動き: 問題文の言い方の時刻を読む', () => {
  for (const [s, h] of [['夜8時', 20], ['夜の8時30分', 20.5], ['夕方6時', 18], ['明け方4時', 4], ['夜12時', 0], ['夜中の2時', 2], ['深夜0時', 0], ['夜11時', 23], ['真夜中', 0], ['正午', 12]]) assert.equal(parseHour(s, 'x'), h, s);
  for (const s of ['夕方11時', '明け方13時', '夜20時', '夜']) assert.throws(() => parseHour(s, 'x'), /読めません/, s);
  for (const s of ['30゜', '30º', '約30°', '３０度']) assert.equal(parseAngle(s), 30, s);
});
