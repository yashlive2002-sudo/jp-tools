import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exampleNote } from '../assets/js/ui.js';

const root = (els) => ({ querySelector: (s) => els[s] });
const field = (value, defaultValue) => ({ value, defaultValue });
const F = [['#pay', '平均の月給', '万円'], ['#bonus', '平均のボーナス', '万円']];

test('全部が例のままなら、例の数字だと書く', () => {
  const r = root({ '#pay': field('32', '32'), '#bonus': field('80', '80') });
  assert.match(exampleNote(F, undefined, r), /いまは例の数字で計算しています/);
});

test('一部だけ例のままなら、その欄の名前と数字を書く', () => {
  const r = root({ '#pay': field('40', '32'), '#bonus': field('80', '80') });
  assert.match(exampleNote(F, undefined, r), /平均のボーナス（80万円）は、例の数字のまま/);
  assert.doesNotMatch(exampleNote(F, undefined, r), /平均の月給/);
});

test('全部を直したとき（空にしたときも）と、使っていない欄は何も出さない', () => {
  assert.equal(exampleNote(F, undefined, root({ '#pay': field('40', '32'), '#bonus': field('', '80') })), '');
  const r = root({ '#pay': field('40', '32'), '#bonus': field('80', '80') });
  assert.equal(exampleNote(F, (s) => s !== '#bonus', r), '');
});
