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

test('表計算の「番号・値」の2列を貼ると、1からの番号は外す', async () => {
  const { parseNumbers, dropSerialColumn, serialNote } = await import('../assets/js/lib/heikin.js');
  const { parseScores } = await import('../assets/js/lib/hensachi.js');
  assert.deepEqual(parseScores('1\t72\n2\t65\n3\t80\n'), [72, 65, 80]);
  assert.deepEqual(parseNumbers('番号\t点数\r\n１\t72点\r\n２\t\r\n３\t80点'), [72, 80]);
  assert.match(serialNote('1\t5\n2\t6\n3\t7'), /1〜3/);
  // 1から続いていない・2行だけ・3列は、そのまま読む
  for (const s of ['5\t72\n6\t65\n7\t80', '1\t72\n2\t65', '1\t72\t60\n2\t65\t50\n3\t80\t70']) assert.equal(dropSerialColumn(s).numbered, 0, s);
  assert.deepEqual(parseNumbers('5\t72\n6\t65'), [5, 72, 6, 65]);
});

test('会社の休み：2つめの日を名前として読み捨てない', async () => {
  const { parseClosedDays } = await import('../assets/js/lib/holidays.js');
  for (const s of ['8/13(木)・14(金)', '8/13 ・14', '8/13 と14日']) assert.throws(() => parseClosedDays(s), /読み取れません/, s);
  assert.equal(parseClosedDays('8/13(木)夏季休業')[0].name, '夏季休業');
  assert.equal(parseClosedDays('8/13(お盆)')[0].name, 'お盆');
});
