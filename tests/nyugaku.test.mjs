import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entryGraduation, gradeOf } from '../assets/js/lib/gakunen.js';

test('2027年春の入学・卒業の生まれ年', () => {
  const { entry, graduation } = entryGraduation(2027);
  assert.deepEqual(entry.map((g) => [g.from.y, g.to.y]), [[2023, 2024], [2020, 2021], [2014, 2015], [2011, 2012], [2008, 2009]]);
  assert.deepEqual(graduation.map((g) => [g.from.y, g.to.y]), [[2020, 2021], [2014, 2015], [2011, 2012], [2008, 2009], [2004, 2005]]);
});
test('範囲の両端の子は、入学する年度に小学1年になる', () => {
  const g = entryGraduation(2027).entry[1];
  for (const p of [g.from, g.to]) assert.equal(gradeOf(Date.UTC(p.y, p.m - 1, p.d), 2027).label, '小学1年');
});
