import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, simplifiable } from '../assets/js/lib/heihoukon.js';

const eq = (s, want) => assert.equal(evaluate(s).text, want, s);

test('heihoukon：√を簡単にして、まとめる', () => {
  eq('√72', '6√2');
  eq('√12+√27', '5√3');
  eq('√50−√8', '3√2');
  eq('2√3×√6', '6√2');
  eq('√18÷√2', '3');
  eq('(√3+1)²', '4 + 2√3');
  eq('(√7+√2)(√7−√2)', '5');
  eq('√2(√6+3)', '3√2 + 2√3');
  eq('√5−3', '√5 − 3');
  eq('3−√10', '3 − √10');
  eq('√2−√3', '√2 − √3');
  eq('−√2+√5', '√5 − √2');
  eq('√0', '0');
  eq('√8−2√2', '0');
  eq('(√2)^0', '1');
  eq('−3^2', '−9');
  eq('(−3)^2', '9');
  eq('√2^2', '2');
});

test('heihoukon：分母の有理化', () => {
  eq('1/√2', '√2/2');
  eq('6÷√3', '2√3');
  eq('10/(2√5)', '√5');
  eq('1/(√5−√2)', '(√2 + √5)/3');
  eq('2/(√3+1)', '√3 − 1');
  eq('1/(2−√3)', '2 + √3');
  eq('1/(3−√10)', '−3 − √10');
  eq('(√5+√3)/(√5−√3)', '4 + √15');
  eq('√(1/2)', '√2/2');
  eq('√0.25', '1/2');
  const r = evaluate('1/(√5−√2)');
  assert.deepEqual(r.steps, [{ den: '√5 − √2', by: '√2 + √5', result: '3' }]);
  assert.deepEqual(evaluate('6/√3').steps, [{ den: '√3', by: '√3', result: '3' }]);
});

test('heihoukon：3つの√がある分母も、有理化できる（小数で確かめる）', () => {
  for (const [s, v] of [['1/(1+√2+√3)', 1 / (1 + Math.SQRT2 + Math.sqrt(3))], ['1/(√2+√3+√5+√7)', 1 / (Math.SQRT2 + Math.sqrt(3) + Math.sqrt(5) + Math.sqrt(7))], ['(√6+1)/(√10−√15+2)', (Math.sqrt(6) + 1) / (Math.sqrt(10) - Math.sqrt(15) + 2)]]) {
    const got = Number(evaluate(s).decimal.replace('−', '-').replace(/,/g, ''));
    assert.ok(Math.abs(got - v) < 1e-8 * Math.abs(v), `${s} ${got} ${v}`);
  }
});

test('heihoukon：×を省いたものはひとまとまり。読み取った式を返す', () => {
  eq('6÷2√3', '√3');
  assert.equal(evaluate('6÷2√3').input, '6 ÷ (2√3)');
  eq('1/2×√3', '√3/2');
  eq('√3/2', '√3/2');
  assert.equal(evaluate('(√3+1)^2').input, '(√3 + 1)^2');
});

test('heihoukon：貼り付けの書き方（全角・ルート・sqrt・末尾の＝）', () => {
  eq('√１２＋√２７＝', '5√3');
  eq('ルート8 × ルート2', '4');
  eq('sqrt(12)*2', '4√3');
  eq('2√3x√3', '6');
  eq('√1,000', '10√10');
  assert.equal(evaluate('√2').decimal, '1.414213562');
  assert.equal(evaluate('√100000−√99999').decimal, '0.001581142783');
});

test('heihoukon：読めない式・範囲の外は、日本語で知らせる', () => {
  for (const [s, re] of [['', /式を入れて/], ['√', /形が読めません/], ['(√2', /閉じていません/], ['2 3', /形が読めません/], ['√-4', /形が読めません/], ['√(-4)', /マイナス/], ['1/0', /0で割る/], ['1/(√8−2√2)', /0で割る/], ['√(1+√2)', /二重根号/], ['³√8', /3乗根/], ['√2000000', /100万まで/], ['2^99', /指数/], ['a+1', /読めません/], ['1234567890123456', /大きく/], ['((999999^10)^10)', /大きく/], ['('.repeat(45) + '1' + ')'.repeat(45), /形が読めません/]]) {
    assert.throws(() => evaluate(s), re, s);
  }
});

test('heihoukon：√を簡単にできる数の一覧', () => {
  const list = simplifiable(100);
  assert.equal(list[0].text, '2√2');
  assert.equal(list.find((x) => x.n === 72).text, '6√2');
  assert.ok(!list.some((x) => x.n === 49));
  for (const { n, text } of list) { const [k, m] = text.split('√').map(Number); assert.equal(k * k * m, n); }
});

test('heihoukon：問題を写した番号や「計算しなさい」を読み飛ばす', () => {
  for (const s of ['②√50－√32', '問2 √50−√32', '問題2．√50−√32', '(2) √50−√32', '（２） √50−√32', '√50−√32を計算しなさい。', '√50−√32を簡単にせよ', '√50−√32=□', '√50−√32 ＝ ？']) eq(s, '√2');
  // 空けずに書いた「(2)√3」と、番号ではない「(3) − √2」は、式として読む
  eq('(2)√3', '2√3');
  eq('(3) − √2', '3 − √2');
  assert.throws(() => evaluate('√2＋②'), /丸数字/);
});
