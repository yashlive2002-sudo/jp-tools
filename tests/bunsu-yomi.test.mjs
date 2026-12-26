import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, text } from '../assets/js/lib/bunsu.js';

test('分数：日本語の読み方と桁区切りを読む', () => {
  for (const [s, want] of [['3分の2', '2/3'], ['３分の２', '2/3'], ['1と3分の2', '5/3'], ['1と2/3', '5/3'], ['-3分の1', '-1/3'], ['1,000/3', '1000/3'], ['3/1,000', '3/1000'], ['1,234,567', '1234567']]) {
    assert.equal(text(parse(s)), want, s);
  }
  for (const s of ['1,00/3', '1.5分の2', '3分の', '分の2', '1と2', '3分の2と1']) assert.throws(() => parse(s), Error, s);
});
