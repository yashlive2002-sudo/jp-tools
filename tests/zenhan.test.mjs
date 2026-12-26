import test from 'node:test';
import assert from 'node:assert/strict';
import { convert, swapKana, PRESETS } from '../assets/js/lib/zenhan.js';

const run = (s, o) => convert(s, o).text;
const { standard, han, zen } = PRESETS;

test('全角⇔半角：英数字・記号・スペースは種類ごとに変わる', () => {
  assert.equal(run('ＡＢｃ１２３！？', { alpha: 'han' }), 'ABc１２３！？');
  assert.equal(run('ＡＢｃ１２３！？', { digit: 'han' }), 'ＡＢｃ123！？');
  assert.equal(run('ＡＢｃ１２３！？', { symbol: 'han' }), 'ＡＢｃ１２３!?');
  assert.equal(run('a 1　b', { space: 'zen' }), 'a　1　b');
  assert.equal(run('a 1　b', { space: 'han' }), 'a 1 b');
  assert.equal(run('￥1,000', zen.opts), '￥１，０００');
  assert.equal(run('￥１，０００', han.opts), '¥1,000');
});

test('全角⇔半角：ASCII の94文字は往復で元に戻る', () => {
  const all = Array.from({ length: 94 }, (_, i) => String.fromCharCode(0x21 + i)).join('');
  assert.equal(run(run(all, zen.opts), han.opts), all);
});

test('カタカナ：濁点・半濁点と往復', () => {
  assert.equal(run('ﾊﾟｿｺﾝのﾃﾞｰﾀ、ｳﾞｧｲｵﾘﾝ', standard.opts), 'パソコンのデータ、ヴァイオリン');
  assert.equal(run('パソコンのデータ、ヴァイオリン', han.opts), 'ﾊﾟｿｺﾝのﾃﾞｰﾀ､ｳﾞｧｲｵﾘﾝ');
  const kana = 'ァアィイゥウェエォオカガキギクグケゲコゴサザシジスズセゼソゾタダチヂッツヅテデトドナニヌネノハバパヒビピフブプヘベペホボポマミムメモャヤュユョヨラリルレロワヲンヴヷヺー。「」、・';
  assert.equal(run(run(kana, han.opts), zen.opts), kana);
  // Mac などの分かれた濁点
  assert.equal(run('カ\u3099ラス', { kana: 'han' }), 'ｶﾞﾗｽ');
  // 合わない濁点は、記号のまま残す
  assert.equal(run('ｱﾞﾟ', { kana: 'zen' }), 'ア゛゜');
});

test('カタカナ：ひらがなの「ー」と、半角にない字は変えない', () => {
  assert.equal(run('らーめんとラーメン', { kana: 'han' }), 'らーめんとﾗｰﾒﾝ');
  assert.equal(run('ヰヱヮヵヶ', { kana: 'han' }), 'ヰヱヮヵヶ');
});

test('そのままの指定では何も変えず、丸数字や改行も残る', () => {
  const s = 'Ａ1 ｱア①㈱〜\n\t絵文字👨‍👩‍👧';
  assert.deepEqual(convert(s, {}), { text: s, changed: 0 });
  assert.equal(run('①㈱㎡〜－', han.opts), '①㈱㎡〜-');
  assert.equal(convert('ＡＢ\nｶﾞ', standard.opts).changed, 4);
});

test('ひらがな⇔カタカナ', () => {
  assert.equal(swapKana('やまだ たろう ゔ', 'kata'), 'ヤマダ タロウ ヴ');
  assert.equal(swapKana('ヤマダ タロー', 'hira'), 'やまだ たろー');
  assert.equal(run('やまだ', { kanaType: 'kata', kana: 'han' }), 'ﾔﾏﾀﾞ');
  assert.deepEqual(convert('ﾔﾏﾀﾞ', { kanaType: 'hira', kana: 'zen' }), { text: 'やまだ', changed: 4 });
  assert.equal(run('か\u3099っこう', { kanaType: 'kata' }), 'ガッコウ');
});

test('電話番号の数字の間の「−」「‐」は半角の「-」にし、ほかの場所は変えない', () => {
  assert.equal(convert('０３−１２３４‐５６７８', PRESETS.han.opts).text, '03-1234-5678');
  assert.equal(convert('−5℃ と A−B', PRESETS.han.opts).text.replace(' ℃', '℃'), '−5℃ と A−B');
  assert.equal(convert('1−2', PRESETS.zen.opts).text, '１−２');
});
