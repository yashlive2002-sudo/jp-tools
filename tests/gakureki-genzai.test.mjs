import test from 'node:test';
import assert from 'node:assert/strict';
import { gakureki, genzai } from '../assets/js/lib/gakureki.js';

const rows = gakureki({ y: 2004, m: 5, d: 1, grad: 2 }).rows; // 大学は2023年4月〜2027年3月
const of = (year, month) => genzai(rows, { year, month }).slice(6).map((r) => `${r.what}${r.yotei ? '?' : ''}`);

test('在学中の学校は卒業見込み、先の学校は予定', () => {
  assert.deepEqual(of(2026, 12), ['入学', '卒業見込み', '入学?', '修了?']);
  assert.deepEqual(of(2027, 3), ['入学', '卒業見込み', '入学?', '修了?']);
  assert.deepEqual(of(2027, 4), ['入学', '卒業', '入学', '修了見込み']);
  assert.deepEqual(of(2029, 4), ['入学', '卒業', '入学', '修了']);
});

test('入学の月から在学あつかい、入学前は予定', () => {
  assert.deepEqual(of(2023, 3), ['入学?', '卒業?', '入学?', '修了?']);
  assert.deepEqual(of(2023, 4), ['入学', '卒業見込み', '入学?', '修了?']);
});
