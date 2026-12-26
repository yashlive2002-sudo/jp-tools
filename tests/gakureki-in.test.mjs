import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gakureki } from '../assets/js/lib/gakureki.js';

test('学歴：6年制の学部の後の大学院は4年の博士課程、4年制の後は修士2年・博士まで5年', () => {
  const six = gakureki({ y: 2003, m: 5, d: 1, course: 'univ6', grad: 4 });
  assert.equal(six.rows.at(-1).name, '大学院（博士）');
  assert.equal(six.last, 2016 + 3 + 3 + 6 + 4);
  assert.equal(gakureki({ y: 2003, m: 5, d: 1, grad: 2 }).rows.at(-1).name, '大学院（修士）');
  assert.equal(gakureki({ y: 2003, m: 5, d: 1, grad: 5 }).last, 2016 + 3 + 3 + 4 + 5);
});
