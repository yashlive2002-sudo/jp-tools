import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gakureki, shutsugan } from '../assets/js/lib/gakureki.js';

test('学歴：6年制の学部の後の大学院は4年の博士課程、4年制の後は修士2年・博士まで5年', () => {
  const six = gakureki({ y: 2003, m: 5, d: 1, course: 'univ6', grad: 4 });
  assert.equal(six.rows.at(-1).name, '大学院（博士）');
  assert.equal(six.last, 2016 + 3 + 3 + 6 + 4);
  assert.equal(gakureki({ y: 2003, m: 5, d: 1, grad: 2 }).rows.at(-1).name, '大学院（修士）');
  assert.equal(gakureki({ y: 2003, m: 5, d: 1, grad: 5 }).last, 2016 + 3 + 3 + 4 + 5);
});

test('願書に書く年：2027年春の受験は、高校受験が2011年4月2日〜2012年4月1日生まれ', () => {
  const [chu, ko, dai] = shutsugan(2027);
  assert.deepEqual([chu.from.y, ko.from.y, dai.from.y], [2014, 2011, 2008]);
  const list = (x) => x.rows.map((r) => `${r.year}-${r.month} ${r.name}${r.what}`);
  assert.deepEqual(list(chu), ['2021-4 小学校入学', '2027-3 小学校卒業見込み']);
  assert.deepEqual(list(ko), ['2018-4 小学校入学', '2024-3 小学校卒業', '2024-4 中学校入学', '2027-3 中学校卒業見込み']);
  assert.deepEqual(list(dai).slice(-3), ['2024-3 中学校卒業', '2024-4 高等学校入学', '2027-3 高等学校卒業見込み']);
});
