import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseItems } from '../assets/js/lib/shutcho.js';

const yen = (t) => parseItems(t)[0].yen;
test('万・千の付いた金額を、下の4けただけと読み違えない', () => {
  assert.equal(yen('新幹線 1万4000円'), 14000);
  assert.equal(yen('新幹線 往復2万8000'), 28000);
  assert.equal(yen('高速代 3千500円'), 3500);
  assert.equal(yen('タクシー 1.8万円'), 18000);
  assert.equal(yen('宿 1万×2泊'), 20000);
  assert.equal(yen('新幹線14,000円x2枚'), 28000);
  assert.equal(parseItems('新幹線 1万4000円')[0].name, '新幹線');
});
test('読み方が決まらない書き方は止める', () => {
  for (const t of ['宿泊 1万 2000', '宿泊 1億2000', '高速 2千万', '合計 万', 'タクシー 1.5']) assert.throws(() => parseItems(t), /読めません/, t);
});
