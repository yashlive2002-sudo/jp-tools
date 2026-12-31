import test from 'node:test';
import assert from 'node:assert/strict';
import { convert, toFraction, scaleLine, scale } from '../assets/js/lib/ryori.js';
import { layout, sheet, KINDS, PAPERS } from '../assets/js/lib/yoshi.js';
import { sekigae, parseList } from '../assets/js/lib/sekigae.js';

const lcg = (seed) => { let s = seed; return (n) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); }; };

test('レシピ：分数の書き方', () => {
  for (const [x, s] of [[0.5, '1/2'], [1.5, '1と1/2'], [1 / 3, '1/3'], [2.75, '2と3/4'], [2, '2'], [0.98, '1'], [1.98, '2'], [0.13, '0.1'], [1.4, '1.4'], [0.05, '少々'], [0, '0'], [1.02, '1'], [0.1, '0.1']]) assert.equal(toFraction(x), s, String(x));
});
test('レシピ：行ごとの換算と、変えてはいけない数', () => {
  for (const [line, k, want] of [
    ['しょうゆ 大さじ2', 1.5, 'しょうゆ 大さじ3'], ['塩 小さじ1/2', 2, '塩 小さじ1'], ['砂糖 大さじ1と1/2', 2, '砂糖 大さじ3'], ['砂糖 大さじ1½', 2, '砂糖 大さじ3'], ['酢 大さじ½', 3, '酢 大さじ1と1/2'],
    ['豚肉 ２００ｇ', 1.5, '豚肉 300g'], ['水 300ml', 0.5, '水 150ml'], ['卵 2〜3個', 2, '卵 4〜6個'], ['玉ねぎ 1個(200g)', 2, '玉ねぎ 2個(200g)'], ['玉ねぎ 1個（200g）', 2, '玉ねぎ 2個(200g)'],
    ['にんじん（3cmに切る） 1本', 2, 'にんじん(3cmに切る) 2本'], ['しょうが 2cm', 2, 'しょうが 2cm'], ['米 1.5kg', 2, '米 3kg'], ['塩 少々', 2, '塩 少々'], ['180℃で20分', 2, '180℃で20分'], ['バター 5g', 0.5, 'バター 2.5g'], ['塩 小さじ1/8', 0.5, '塩 少々'],
  ]) assert.equal(scaleLine(line, k).text, want, line);
  assert.equal(scaleLine('塩 少々', 2).changed, false);
  assert.equal(scale('卵 2個\n\n水 100ml', 2, 5)[1].text, '水 250ml');
  assert.throws(() => scale('卵 1個', 0, 2), /元の人数/); assert.throws(() => scale(' ', 2, 2), /1行に1つ/);
});
test('レシピ：いろいろな書き方と、量ではない数', () => {
  for (const [line, want] of [
    ['水 1,000cc', '水 2,000cc'], ['牛乳 １，０００ml', '牛乳 2,000ml'], ['酒 大さじ1 1/2', '酒 大さじ3'], ['しょうゆ　大さじ１　１／２', 'しょうゆ　大さじ3'], ['だし 1・1/2カップ', 'だし 3カップ'], ['だし 1カップ半', 'だし 3カップ'],
    ['①塩 小さじ1', '①塩 小さじ2'], ['B1 塩 1g', 'B1 塩 2g'], ['2種類のチーズ 50g', '2種類のチーズ 100g'], ['6枚切り食パン 2枚', '6枚切り食パン 4枚'], ['2人分の麺 2玉', '2人分の麺 4玉'], ['青じそ 10枚入り 1袋', '青じそ 10枚入り 2袋'],
    ['3倍濃縮めんつゆ 50ml', '3倍濃縮めんつゆ 100ml'], ['4等分に切る 1個', '4等分に切る 2個'], ['1cm角のベーコン 50g', '1cm角のベーコン 100g'], ['水 1/0個', '水 1/0個'], ['★みりん…大さじ1', '★みりん…大さじ2'], ['豚肉200g～250g', '豚肉400g～500g'],
    ['粉 100g(1/2カップ)', '粉 200g(1/2カップ)'], ['水 ５００㎖', '水 1,000ml'], ['牛乳 0.5L', '牛乳 1L'], ['オーブン 200度', 'オーブン 200度'], ['切り身 2切れ', '切り身 4切れ'], ['豚肉 2枚', '豚肉 4枚'], ['1/2個の玉ねぎ', '1個の玉ねぎ'], ['12個', '24個'],
  ]) assert.equal(scaleLine(line, 2).text, want, line);
});
test('計量スプーンの換算', () => {
  assert.deepEqual(convert(1, '大さじ'), { ml: 15, 小さじ: 3, 大さじ: 1, 合: 15 / 180, カップ: 0.075 });
  assert.equal(convert(2, 'カップ').ml, 400); assert.throws(() => convert(-1, 'ml'), /0〜/);
});

test('用紙：マスの数が紙と余白に収まり、まん中に置かれる', () => {
  assert.deepEqual(layout({ paper: 'A4', size: 5, margin: 10 }), { w: 210, h: 297, cols: 38, rows: 55, x: 10, y: 11 });
  for (const paper of Object.keys(PAPERS)) for (const size of [3, 5, 7, 10, 12.5]) for (const landscape of [false, true]) {
    const l = layout({ paper, size, landscape, margin: 8 });
    assert.ok(l.x >= 8 - 1e-9 && l.y >= 8 - 1e-9 && l.w - 2 * l.x - l.cols * size < 0.02); assert.ok(l.w - 16 < (l.cols + 1) * size);
  }
  assert.throws(() => layout({ paper: 'はがき', size: 50, margin: 40 }), /入りません/);
});
test('用紙：どの種類も作れて、線が紙からはみ出さない', () => {
  for (const kind of Object.keys(KINDS)) for (const paper of Object.keys(PAPERS)) {
    const s = sheet({ kind, paper, landscape: false, size: 10, margin: 10, color: 'blue', sample: '学校<' });
    for (const [, x1, y1, x2, y2] of s.svg.matchAll(/M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)/g)) assert.ok([x1, x2].every((v) => v >= 5 && v <= s.w - 5) && [y1, y2].every((v) => v >= 5 && v <= s.h - 5), `${kind} ${paper}`);
    assert.ok(!s.svg.includes('学校<'));
  }
  assert.equal((sheet({ kind: 'genko', paper: 'A4' }).svg.match(/<path/g)).length, 20 * 23);
  assert.equal((sheet({ kind: 'kanji', paper: 'A4', size: 20, margin: 10, sample: '学校' }).svg.match(/<text/g)).length, 6);
});

test('席替え：全員が1回ずつ座り、前の席の希望と使わない席を守る', () => {
  const names = Array.from({ length: 28 }, (_, i) => `${i + 1}番`);
  for (let seed = 1; seed <= 200; seed++) {
    const g = sekigae({ names, rows: 5, cols: 6, front: ['3番', '28番'], frontRows: 2, empty: ['5-1'] }, lcg(seed));
    assert.deepEqual(g.flat().filter(Boolean).sort(), [...names].sort());
    assert.equal(g[4][0], undefined); assert.equal(g[4][5], null);
    for (const x of ['3番', '28番']) assert.ok(g.slice(0, 2).flat().includes(x));
  }
  const hit = Array(4).fill(0), rand = lcg(5); for (let i = 0; i < 12000; i++) hit[sekigae({ names: ['A', 'B', 'C', 'D'], rows: 2, cols: 2 }, rand).flat().indexOf('A')]++;
  assert.ok(hit.every((h) => Math.abs(h / 12000 - 0.25) < 0.02), hit.join());
});
test('席替え：入力の間違いを断る', () => {
  const b = { names: ['A', 'B', 'C'], rows: 2, cols: 2 };
  assert.throws(() => sekigae({ ...b, names: ['A', 'A'] }), /2回/); assert.throws(() => sekigae({ ...b, cols: 1 }), /席が1つ足りません/); assert.throws(() => sekigae({ ...b, front: ['Z'] }), /一覧にありません/);
  assert.throws(() => sekigae({ ...b, empty: ['3-1'] }), /使わない席/); assert.throws(() => sekigae({ ...b, front: ['A', 'B', 'C'], frontRows: 1 }), /入りません/);
  assert.deepEqual(parseList('A、B\n C '), ['A', 'B', 'C']);
});

test('料理の分量：掛け算は片方だけ、行の番号と型の大きさは変えない', async () => {
  const { scaleLine } = await import('../assets/js/lib/ryori.js');
  const t = (s) => scaleLine(s, 2).text;
  assert.equal(t('鶏もも肉 250g×2枚'), '鶏もも肉 250g×4枚');
  assert.equal(t('2枚×250g'), '4枚×250g');
  assert.equal(t('豆腐 1パック×2'), '豆腐 2パック×2');
  assert.equal(t('豆腐 1パック(150g)×2'), '豆腐 2パック(150g)×2');
  assert.equal(t('ホットケーキミックス 200g(1袋)×2袋'), 'ホットケーキミックス 200g(1袋)×4袋');
  assert.equal(t('豆腐 150g x 3パック'), '豆腐 150g x 6パック');
  assert.equal(t('大さじ1×2'), '大さじ2×2');
  assert.equal(t('型 18×8×6cm'), '型 18×8×6cm');
  assert.equal(t('1. 卵 2個'), '1. 卵 4個');
  assert.equal(t('1) 砂糖 大さじ1'), '1) 砂糖 大さじ2');
  assert.equal(t('1.5カップ'), '3カップ');
  assert.equal(t('2、3個'), '4、6個');
});

test('料理の分量：3枚おろしは変えず、「100g×2人分」「直径15cm×3枚」は数を変える', () => {
  const t = (s) => scaleLine(s, 2).text;
  assert.equal(t('3枚おろしのアジ 2尾'), '3枚おろしのアジ 4尾');
  assert.equal(t('鯛（3枚に下ろす） 1尾'), '鯛(3枚に下ろす) 2尾');
  assert.equal(t('パスタ 100g×2人分'), 'パスタ 100g×4人分');
  assert.equal(t('直径15cm×3枚'), '直径15cm×6枚');
  assert.equal(t('型 18×8×6cm'), '型 18×8×6cm');
});
