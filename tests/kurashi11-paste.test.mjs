import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNames } from '../assets/js/lib/kuji.js';
import { parseTeams } from '../assets/js/lib/taisen.js';
import { parseLines } from '../assets/js/lib/amida.js';
import { parseList } from '../assets/js/lib/sekigae.js';
import { tidy } from '../assets/js/lib/seiri.js';

test('表計算の「番号・名前」2列の貼り付けは、番号を外す', () => {
  const pasted = '1\t佐藤\r\n２\t鈴木\r\n';
  for (const read of [parseNames, (t) => parseTeams(t, 32), parseLines, parseList]) assert.deepEqual(read(pasted), ['佐藤', '鈴木']);
  // 数字だけの並びや、横に並べた名前はそのまま
  assert.deepEqual(parseNames('1\t2\t3'), ['1', '2', '3']);
  assert.deepEqual(parseNames('佐藤\t鈴木'), ['佐藤', '鈴木']);
});

test('整理：最後の改行は行として数えない', () => {
  const r = tidy('b\r\na\r\n', { number: true, sort: 'asc' });
  assert.equal(r.text, '1. a\n2. b');
  assert.equal(r.before, 2);
  assert.equal(tidy('a\n\n', {}).before, 2); // 自分で入れた空の行は残す
  assert.equal(tidy('\n', {}).before, 0);
});
