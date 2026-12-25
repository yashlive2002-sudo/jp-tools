import test from 'node:test';
import assert from 'node:assert/strict';
import { toKanji, fromKanji, positional, mixed, yomi, STYLES, MAX } from '../assets/js/lib/kanjisu.js';
import { anbun } from '../assets/js/lib/anbun.js';
import { parseDay, periods, totals } from '../assets/js/lib/jikanwari.js';
import { ASSETS } from '../assets/js/lib/genka.js';

test('漢数字：書き方ごとの例', () => {
  for (const [n, k, d, o, s] of [
    [10000, '一万', '壱万', '壱萬', '壱萬'], [30000, '三万', '参万', '参萬', '参萬'], [50000, '五万', '五万', '伍萬', '伍萬'],
    [100000, '十万', '壱拾万', '壱拾萬', '壱拾萬'], [5000, '五千', '五千', '伍仟', '伍仟'], [1234567, '百二十三万四千五百六十七', '壱百弐拾参万四千五百六拾七', '壱佰弐拾参萬肆仟伍佰陸拾漆', '壱百弐拾参萬四仟伍百六拾七'],
    [10000000, '一千万', '壱千万', '壱仟萬', '壱仟萬'], [1000, '千', '壱千', '壱仟', '壱仟'], [100010001, '一億一万一', '壱億壱万壱', '壱億壱萬壱', '壱億壱萬壱'], [0, '〇', '零', '零', '零'],
  ]) assert.deepEqual([toKanji(n), toKanji(n, 'daiji'), toKanji(n, 'old'), toKanji(n, 'shugi')], [k, d, o, s], String(n));
  assert.equal(positional(2027), '二〇二七');
  assert.equal(mixed(123456789), '1億2,345万6,789');
  assert.equal(mixed(100000000), '1億');
});
test('漢数字：どの書き方でも元の数に戻る', () => {
  const xs = [MAX, 0, 1, 10, 11, 101, 1001, 10000, 10001, 11110000, 100000001, 1e12, 100000000000000];
  let r = 12345; for (let i = 0; i < 3000; i++) { r = (r * 1103515245 + 12345) % 2147483648; xs.push(i % 3 ? r : Math.floor(r / 2147483648 * MAX)); }
  for (const n of xs) {
    for (const s of Object.keys(STYLES)) assert.equal(fromKanji(toKanji(n, s)), n, `${n} ${s}`);
    assert.equal(fromKanji(mixed(n)), n); assert.equal(fromKanji(positional(n)), n);
  }
});
test('漢数字：文書の書き方を読み、変な並びは断る', () => {
  for (const [s, n] of [['金壱百弐拾参万円也', 1230000], ['金伍萬圓', 50000], ['3万5千', 35000], ['１２，０００円', 12000], ['1億2,345万', 123450000], ['二〇二七', 2027], ['¥5,000-', 5000], ['拾萬圓也', 100000]]) assert.equal(fromKanji(s), n, s);
  for (const s of ['', '万', '十百', '一万二億', '三十千', '12十', 'あ', '1.5万', '五万円五']) assert.throws(() => fromKanji(s), Error, s);
  assert.throws(() => toKanji(MAX + 1), /999兆/); assert.throws(() => toKanji(1.5), /整数/);
});
test('漢数字：読み方の音の変化', () => {
  for (const [n, y] of [[300, 'さんびゃく'], [600, 'ろっぴゃく'], [800, 'はっぴゃく'], [3000, 'さんぜん'], [8000, 'はっせん'], [1000, 'せん'], [10000000, 'いっせんまん'], [1e12, 'いっちょう'], [8e12, 'はっちょう'], [1e13, 'じゅっちょう'], [11e12, 'じゅういっちょう'], [1234567, 'ひゃくにじゅうさんまん よんせんごひゃくろくじゅうなな'], [0, 'ゼロ']]) assert.equal(yomi(n), y);
});

test('按分：合計が必ず合い、どの行も本来の額から1円未満のずれ', () => {
  assert.deepEqual(anbun(100000, [1, 1, 1]).shares.map((x) => x.amount), [33334, 33333, 33333]);
  assert.deepEqual(anbun(10000, [30, 50, 20]).shares.map((x) => x.amount), [3000, 5000, 2000]);
  assert.deepEqual(anbun(1000, [12.5, 20.25, 7.3]).shares.map((x) => x.amount), [312, 506, 182]); // 312.10… 505.61… 182.27…
  assert.deepEqual(anbun(100, [1, 1, 1], 'first').shares.map((x) => x.amount), [34, 33, 33]);
  const r = anbun(100, [1, 1, 1], 'round'); assert.deepEqual([r.sum, r.diff], [99, -1]);
  let s = 7; const rnd = (m) => { s = (s * 1103515245 + 12345) % 2147483648; return s % m; };
  for (let i = 0; i < 2000; i++) {
    const total = rnd(1e7), w = Array.from({ length: 2 + rnd(8) }, () => rnd(100000) / 100), W = w.reduce((a, b) => a + b, 0); if (!W) continue;
    const a = anbun(total, w); assert.equal(a.diff, 0);
    a.shares.forEach((x, k) => assert.ok(Math.abs(x.amount - total * w[k] / W) < 1 + 1e-6));
  }
});
test('按分：0の行には配らず、入力の間違いを断る', () => {
  assert.deepEqual(anbun(101, [0, 1, 1]).shares.map((x) => x.amount), [0, 51, 50]);
  assert.deepEqual(anbun(101, [0, 1, 1], 'first').shares.map((x) => x.amount), [0, 51, 50]);
  assert.throws(() => anbun(100, [0, 0]), /1つ以上/); assert.throws(() => anbun(100, [1]), /2つ以上/); assert.throws(() => anbun(1.5, [1, 1]), /整数/); assert.throws(() => anbun(100, [1, NaN]), /比率/);
});

test('時間割：教科の区切り・時刻・時間数', () => {
  assert.deepEqual(parseDay('国語　算数、体育 - 音楽', 6), ['国語', '算数', '体育', '', '音楽', '']);
  assert.throws(() => parseDay('a b c', 2), /多く/);
  const p = periods({ start: '8:45', len: 45, gap: 5, mid: 20, lunch: 65, count: 6 });
  assert.deepEqual(p.map((x) => `${x.from}-${x.to}`), ['8:45-9:30', '9:35-10:20', '10:40-11:25', '11:30-12:15', '13:20-14:05', '14:10-14:55']);
  assert.throws(() => periods({ start: '', len: 45, gap: 5, mid: 5, lunch: 5, count: 3 }), /始まり/);
  assert.deepEqual(totals([['国語', '算数'], ['算数', '']]), [['算数', 2], ['国語', 1]]);
});

test('減価償却：国税庁の耐用年数表と同じ値（カメラは5年）', () => {
  const all = Object.fromEntries(Object.values(ASSETS).flat());
  assert.deepEqual(all, { 'パソコン（サーバー用を除く）': 4, 'サーバー': 5, 'コピー機': 5, 'カメラ': 5, 'テレビ・音響機器': 5, 'エアコン・暖房器具（置き型など）': 6, '冷蔵庫・洗濯機': 6, '普通自動車': 6, '軽自動車（660cc以下）': 4, 'トラック・バン（貨物自動車）': 5, 'バイク': 3, '自転車': 2, '机・いす・棚（主に金属製）': 15, '机・いす・棚（木製など）': 8, '応接セット（接客業用でない）': 8, '木造（住宅用・店舗用）': 22, '木造（事務所用）': 24, '鉄筋コンクリート造（住宅用）': 47, '鉄筋コンクリート造（事務所用）': 50 });
});
