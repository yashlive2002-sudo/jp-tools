import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLines } from '../assets/js/lib/amida.js';
import { parseList } from '../assets/js/lib/sekigae.js';
import { parseDay } from '../assets/js/lib/jikanwari.js';

test('あみだくじ：1行に並べた名前を分ける。複数行ならそのまま', () => {
  assert.deepEqual(parseLines('佐藤、鈴木, 高橋'), ['佐藤', '鈴木', '高橋']);
  assert.deepEqual(parseLines('A、B\nC'), ['A、B', 'C']);
  assert.deepEqual(parseLines(' \n'), []);
});

test('席替え：番号と名前の2列を貼ったら、番号は外す。数字だけの並びは残す', () => {
  assert.deepEqual(parseList('1\t佐藤\n２ \t 鈴木 花子'), ['佐藤', '鈴木 花子']);
  assert.deepEqual(parseList('1\t2\t3'), ['1', '2', '3']);
  assert.deepEqual(parseList('1番\t2番'), ['1番', '2番']);
  assert.deepEqual(parseList('1\n2、3'), ['1', '2', '3']);
});

test('時間割：全角や長いダッシュも空きの時間', () => {
  assert.deepEqual(parseDay('国語 － — ― - 算数 --', 7), ['国語', '', '', '', '', '算数', '']);
});
