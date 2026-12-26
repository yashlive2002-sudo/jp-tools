// 干支（十干十二支）の名前と読み
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eto, etoYomi } from '../assets/js/lib/dates.js';

test('干支の読み', () => {
  assert.deepEqual([eto(2026).kanshi, etoYomi(2026)], ['丙午', 'ひのえうま']);
  assert.deepEqual([eto(2027).kanshi, etoYomi(2027)], ['丁未', 'ひのとひつじ']);
  assert.deepEqual([eto(1924).kanshi, etoYomi(1924)], ['甲子', 'きのえね']);
});
