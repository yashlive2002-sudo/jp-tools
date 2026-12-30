// 国税庁「令和8年分 確定申告の手引き」の計算例と表を、そのまま計算に当てて確かめる
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kyuyoShotoku } from '../assets/js/lib/nenshu.js';
import { incomeTax, kiso, nenkinShotoku, nenkinTax } from '../assets/js/lib/shotokuzei.js';
import { seimeiKojo, haigushaTokubetsu } from '../assets/js/lib/kojo.js';
import { fuyoKojo } from '../assets/js/lib/kabe.js';
import { jishinKojo } from '../assets/js/lib/nencho.js';
import { zassonKojo } from '../assets/js/lib/zasson.js';
import { iryohiKojo } from '../assets/js/lib/iryohi.js';
import { summarize, kojoCalc, toTsv, guessKubun } from '../assets/js/lib/iryomeisai.js';

test('手引き：給与・年金・課税所得・税額・復興特別所得税の計算例', () => {
  assert.equal(kyuyoShotoku(2320500), 1544000);
  assert.equal(nenkinShotoku(580100, false), 0);
  const t = incomeTax(8450400 - 5121282);
  assert.deepEqual([t.kazei, t.base], [3329000, 238300]);
  assert.equal(Math.floor((212300 * 21) / 1000), 4458);
});
test('手引き：給与所得の表の境目（別に書いた式と、74万円〜900万円で一致）', () => {
  const b = (a) => Math.floor(a / 4000) * 1000;
  for (let a = 700000; a < 9000000; a += 37) {
    const e = a <= 740999 ? 0 : a <= 2190999 ? a - 740000 : a <= 2192999 ? 1451000 : a <= 2195999 ? 1453000 : a <= 2199999 ? 1456000 : a <= 3599999 ? Math.round(b(a) * 2.8) - 80000 : a <= 6599999 ? Math.round(b(a) * 3.2) - 440000 : a <= 8499999 ? Math.floor((a * 9) / 10) - 1100000 : a - 1950000;
    assert.equal(kyuyoShotoku(a), e, `${a}`);
  }
});
test('手引き：基礎控除と、年金以外の所得が1,000万円・2,000万円を超えるときの年金の所得', () => {
  assert.deepEqual([4890000, 4890001, 6550001, 23500001, 24000001, 24500001, 25000001].map(kiso), [1040000, 670000, 620000, 480000, 320000, 160000, 0]);
  for (const senior of [true, false]) for (const a of [1500000, 3500000, 5000000, 8000000, 12000000]) {
    const base = nenkinShotoku(a, senior);
    assert.equal(nenkinShotoku(a, senior, 10000000), base);
    assert.equal(nenkinShotoku(a, senior, 10000001), base + 100000);
    assert.equal(nenkinShotoku(a, senior, 20000001), base + 200000);
  }
  assert.equal(nenkinShotoku(1000000, true, 10000001), 0); assert.equal(nenkinShotoku(400000, false, 20000001), 0);
  assert.equal(nenkinTax({ income: 2000000, salary: 13000000 }).nenkin, 1000000);
});
test('手引き：生命保険料・地震保険料・医療費・雑損の計算例', () => {
  assert.equal(seimeiKojo({ general: 204000 }, true)[0], 60000);
  assert.equal(jishinKojo(25000), 25000);
  assert.equal(iryohiKojo({ paid: 3000000, shotoku: 1500000 }).threshold, 75000);
  // 手引きの「損害金額」580万円は、災害関連支出28万円を含む額
  const z = zassonKojo({ loss: 5800000 - 280000, insurance: 4800000, expense: 280000, income: 8450400 });
  assert.deepEqual([z.a, z.b, z.kojo], [154960, 230000, 230000]);
});
test('手引き：配偶者特別控除・特定親族特別控除の表', () => {
  const top = [95, 100, 105, 110, 115, 120, 125, 130, 133], want = [[38, 36, 31, 26, 21, 16, 11, 6, 3], [26, 24, 21, 18, 14, 11, 8, 4, 2], [13, 12, 11, 9, 7, 6, 4, 2, 1]];
  want.forEach((row, i) => top.forEach((t, j) => assert.equal(haigushaTokubetsu([9000000, 9500000, 10000000][i], t * 10000)[0], row[j] * 10000)));
  const kin = [[850000, 63], [900000, 61], [950000, 51], [1000000, 41], [1050000, 31], [1100000, 21], [1150000, 11], [1200000, 6], [1230000, 3], [1230001, 0]];
  for (const [s, v] of kin) assert.equal(fuyoKojo({ pay: s + 740000, age: 20, relation: 'parent' }).amount, v * 10000, `${s}`);
});

test('明細書の集計：手引きの記入例（病院12,000円、通院費1,560円）', () => {
  const r = summarize('2月18日 国税太郎 ○△病院 6,500円\n2/18 国税太郎 JR・○○バス 780\n2026-05-28\t国税太郎\t○△病院\t5500\n令和8年5月28日、国税太郎、JR・○○バス、780円');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.groups.map((g) => [g.person, g.payee.normalize('NFC'), g.paid, g.kubun, g.count]), [['国税太郎', '○△病院', 12000, [0], 2], ['国税太郎', 'JR・○○バス', 1560, [3], 2]]);
  assert.deepEqual(r.years, [2026]);
});
test('明細書の集計：区切り・3桁の「,」・区分・見出し・読めない行', () => {
  const one = (s) => { const r = summarize(s); return r.errors.length ? 'x' : r.groups.map((g) => [g.person, g.payee, g.kubun.join(''), g.paid, g.back].join('|')).join('/'); };
  assert.equal(one('花子,さくら病院,12000,3000'), '花子|さくら病院|0|12000|3000');
  assert.equal(one('花子,さくら病院,1,200'), '花子|さくら病院|0|1200|0');
  assert.equal(one('花子　さくら病院　１２，０００円　３０００円'), '花子|さくら病院|0|12000|3000');
  assert.equal(one('花子 みどり 総合病院 ¥1,234,567'), '花子|みどり 総合病院|0|1234567|0');
  assert.equal(one('花子 ○○ストア 薬 1200'), '花子|○○ストア|1|1200|0');
  assert.equal(one('花子 ○○ストア 1200 薬'), '花子|○○ストア|1|1200|0');
  assert.equal(one('花子 通院費 1560'), '花子|通院費|3|1560|0');
  assert.equal(one('花子 歯科 5000 0'), '花子|歯科|0|5000|0');
  assert.equal(one('花子 病院 診療 100\n花子 病院 薬 200'), '花子|病院|01|300|0');
  assert.equal(one('氏名\t支払先\t金額\n太郎\t病院\t100'), '太郎|病院|0|100|0');
  assert.equal(one('国税 太郎,病院,100\n国税太郎,病院,200'), '国税 太郎|病院|0|300|0');
  for (const s of ['花子 病院', '花子 1200', '1200', '花子 病院 -500', '花子 病院 1 2 3', '花子 病院 1200個', '花子 病院 999999999']) assert.equal(one(s), 'x', s);
  assert.deepEqual(['あおば薬局', 'ドラッグ', 'さくら病院', 'タクシー', '介護センター', 'ＪＲ'].map(guessKubun), [1, 1, 0, 3, 2, 3]);
});
test('明細書の集計：戻った額は同じ人・支払先の合計まで。控除額は医療費控除のツールと同じ', () => {
  const r = summarize('花子 病院 30000 100000\n花子 病院 50000\n花子 薬局 90000\n太郎 薬局 60000');
  assert.deepEqual([r.paid, r.back, r.groups[0].over], [230000, 80000, 20000]);
  assert.deepEqual(r.byPerson.map((p) => p.paid), [170000, 60000]);
  for (const shotoku of [0, 1999999, 2000000, 5000000]) assert.equal(kojoCalc({ ...r, shotoku }).g, iryohiKojo({ paid: r.paid, reimbursed: r.back, shotoku }).deduction);
  assert.deepEqual(kojoCalc({ paid: 1000, back: 0, notice: { paid: 5000, back: 9000 } }), { a: 6000, b: 5000, c: 1000 });
  assert.throws(() => kojoCalc({ paid: 0, back: 0, notice: { paid: -1, back: 0 } }), /0円以上/);
  assert.equal(toTsv(r.groups).split('\n')[1], '花子\t病院\t診療・治療\t80000\t80000');
  assert.match(toTsv(summarize('=1+1 病院 100').groups), /\n'=1\+1\t/);
});

test('金額の間に言葉がある行は、読み違えずに知らせる。横線は0円', () => {
  for (const s of ['太郎 さくら病院 6500 保険 1000', '太郎 さくら病院 6500円 戻り 3000']) {
    const r = summarize(s);
    assert.equal(r.count, 0, s);
    assert.match(r.errors[0].error, /金額の間に言葉/, s);
  }
  for (const s of ['太郎 さくら病院 6500 -', '太郎\tさくら病院\t¥6,500\t¥-', '太郎,さくら病院,6500,－']) {
    const r = summarize(s);
    assert.deepEqual([r.errors.length, r.paid, r.back], [0, 6500, 0], s);
  }
  assert.equal(summarize('太郎 クリニック 第2 3000').paid, 3000);
});
