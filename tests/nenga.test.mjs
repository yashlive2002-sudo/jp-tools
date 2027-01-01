import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCards, parseWinning, check, MAX_CARDS } from '../assets/js/lib/nenga.js';

test('年賀はがきの番号の読み取り：全角・組の表示・名前のメモ・1行に複数', () => {
  assert.deepEqual(parseCards('１２３４５６ 佐藤さん\nA2001組 004567\n111111、222222\n\n').cards, ['123456', '004567', '111111', '222222']);
  assert.deepEqual(parseCards('佐藤さん\n333333 2枚').bad, []);
});
test('6けたでない数字は気づけるようにする', () => {
  const r = parseCards('12345\n123 456\n1234567\n123456');
  assert.deepEqual(r.cards, ['123456']);
  assert.deepEqual(r.bad.map((b) => b.line), [1, 2, 3]);
});
test('枚数の上限', () => {
  assert.throws(() => parseCards('123456\n'.repeat(MAX_CARDS + 1)), /枚まで/);
});
test('当せん番号の欄', () => {
  assert.deepEqual(parseWinning('下2けた 12、３４　56 12'), ['12', '34', '56']);
  assert.deepEqual(parseWinning('3等：78'), ['78']);
  assert.deepEqual(parseWinning(''), []);
  assert.throws(() => parseWinning('7'), /2〜6けた/);
  assert.throws(() => parseWinning('1234567'), /2〜6けた/);
});
test('照合：下のけたが合えば当せん。上の等を優先し、0で始まる番号も扱う', () => {
  const cards = ['123456', '994567', '000056', '565600'];
  const r = check(cards, [['123456'], ['4567'], ['56', '00']]);
  assert.deepEqual(r.hits.map((h) => [h.card, h.grade]), [['123456', 1], ['994567', 2], ['000056', 3], ['565600', 3]]);
  assert.deepEqual(r.count, [1, 1, 2]);
  assert.equal(check(cards, [[], [], []]), null);
});
test('名前の「組合」「組長」で番号が消えない。同じ番号の2枚は、それぞれの行を返す', () => {
  assert.deepEqual(parseCards('123456 組合の田中\nA1234組 234567').cards, ['123456', '234567']);
  const r = parseCards('111111 佐藤\n111111 鈴木');
  assert.deepEqual(r.lines, ['111111 佐藤', '111111 鈴木']);
});
