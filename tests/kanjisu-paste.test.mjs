import test from 'node:test';
import assert from 'node:assert/strict';
import { fromKanji } from '../assets/js/lib/kanjisu.js';

test('貼り付けた金額の書き方を読む', () => {
  for (const s of ['¥30,000-', '¥30,000ー', '¥30,000−', '¥30,000–', '￥３０，０００．－', '30,000.-', '金¥30,000', '金30,000円也。']) {
    assert.equal(fromKanji(s), 30000, s);
  }
});

test('大きすぎる数は、上限を伝える', () => {
  assert.throws(() => fromKanji('1000000000000000'), /999兆まで/);
});

test('マイナスや記号だけは読まない', () => {
  for (const s of ['-3', '-', 'ー', '金', '¥']) assert.throws(() => fromKanji(s), Error, s);
});

test('金額の後ろの（税込）（税抜）は外して読む', () => {
  for (const [s, v] of [['金30,000円（税込）', 30000], ['12,000円(税抜き)', 12000], ['¥5,500（税込み）', 5500]]) assert.equal(fromKanji(s), v, s);
  assert.throws(() => fromKanji('30000(予備)'));
});
