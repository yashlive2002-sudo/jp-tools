import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapTitle, fitTitle, textWidth, ogpSvg, ogpImages, svgHash } from '../scripts/ogp-svg.mjs';
import { site, categories, tools } from '../site.config.mjs';

test('文字幅：全角1・半角0.55', () => {
  assert.equal(textWidth('和暦'), 2);
  assert.equal(textWidth('ab'), 1.1);
});

test('タイトルの折り返し：区切り文字や空白の後ろで切り、語の途中では切らない', () => {
  assert.deepEqual(wrapTitle('和暦・西暦 変換と年齢・学年早見表', 11), ['和暦・西暦', '変換と年齢・学年早見表']);
  assert.deepEqual(wrapTitle('時給・月給・年収 換算', 20), ['時給・月給・年収 換算']);
  assert.deepEqual(wrapTitle('時給・月給・年収 換算', 6), ['時給・月給・', '年収 換算']);
  // 区切りのない長い語は文字数で切る
  assert.deepEqual(wrapTitle('あいうえおかきくけこ', 4), ['あいうえ', 'おかきく', 'けこ']);
  // 行頭に空白や「・」が来ない
  for (const l of wrapTitle('坪・㎡・畳 換算と面積の早見表', 5)) assert.ok(!/^[\s・]/.test(l), l);
});

test('文字の大きさ：短いタイトルは大きく、すべて3行以内', () => {
  assert.equal(fitTitle('日数計算').size, 88);
  for (const t of tools) {
    const { lines } = fitTitle(t.title);
    assert.ok(lines.length >= 1 && lines.length <= 3, t.slug);
    assert.equal(lines.join('').replace(/\s/g, ''), t.title.replace(/\s/g, ''), `${t.slug} の文字が欠けない`);
  }
});

test('SVG：特殊文字をエスケープし、1200×630', () => {
  const svg = ogpSvg({ title: 'A&B<C>', label: '数', siteName: 'S', tagline: 'T', host: 'h' });
  assert.ok(svg.includes('A&amp;B&lt;C&gt;'));
  assert.ok(svg.includes('width="1200" height="630"'));
});

test('ツールごと＋トップの画像があり、内容が変わるとハッシュも変わる', () => {
  const imgs = ogpImages({ site, categories, tools });
  assert.deepEqual(imgs.map((i) => i.name), ['top', ...tools.map((t) => t.slug)]);
  assert.notEqual(svgHash(imgs[1].svg), svgHash(imgs[2].svg));
  assert.equal(svgHash(imgs[1].svg), svgHash(ogpImages({ site, categories, tools })[1].svg));
});
