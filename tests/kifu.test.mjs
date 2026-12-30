import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kifu, plan } from '../assets/js/lib/kifu.js';

test('寄附金控除：手引きの計算例（265,000円 → 263,000円）と、所得の40%まで', () => {
  assert.equal(plan({ shotoku: 8450400, kojo: 5000000, other: 265000 }).deduction, 263000);
  assert.equal(plan({ shotoku: 1000000, kojo: 0, other: 900000 }).deduction, 398000);
  assert.equal(plan({ shotoku: 1000000, kojo: 0, other: 1500 }).deduction, 0);
});
test('税額控除：40%・30%、2,000円の扱い、所得税の25%まで', () => {
  const b = { shotoku: 5000000, kojo: 2000000 }; // 課税300万円、所得税202,500円、25%は50,600円
  assert.deepEqual(plan({ ...b, gifts: { npo: 52000 }, credit: ['npo'] }).credits, { npo: 20000 });
  assert.deepEqual(plan({ ...b, gifts: { seito: 52000 }, credit: ['seito'] }).credits, { seito: 15000 });
  // ふるさと納税などで2,000円を引いていれば、税額控除では引かない
  assert.deepEqual(plan({ ...b, other: 2000, gifts: { npo: 50000 }, credit: ['npo'] }).credits, { npo: 20000 });
  assert.deepEqual(plan({ ...b, other: 500, gifts: { npo: 51500 }, credit: ['npo'] }).credits, { npo: 20000 });
  // 公益とNPOは合わせて25%まで、政党は別に25%まで
  assert.deepEqual(plan({ ...b, gifts: { koeki: 102000, npo: 100000, seito: 300000 }, credit: ['koeki', 'npo', 'seito'] }).credits, { koeki: 40000, npo: 10600, seito: 50600 });
  // 所得の40%（200万円）の残りまで
  assert.deepEqual(plan({ shotoku: 5000000, kojo: 0, other: 1990000, gifts: { npo: 100000 }, credit: ['npo'] }).credits, { npo: 4000 });
});
test('いちばん得な選び方は、所得税の率で変わる', () => {
  const pick = (kazei, gifts) => kifu({ shotoku: kazei + 2000000, kojo: 2000000, gifts }).best.credit;
  assert.deepEqual(pick(3000000, { npo: 50000 }), ['npo']);
  assert.deepEqual(pick(20000000, { npo: 52000 }), []); // 40%の人は同じ額なので、所得控除のまま
  assert.deepEqual(pick(12000000, { seito: 100000 }), []); // 33% は政党の30%より多い
  assert.deepEqual(pick(12000000, { seito: 100000, npo: 100000 }), ['npo']);
  assert.deepEqual(pick(500000, { npo: 100000 }), ['npo']); // 5%：上限25%でも 6,200円 > 4,900円
});
test('最善は、全部の選び方のうちの最大。税金はマイナスにならない', () => {
  let s = 11; const rnd = (n) => (s = (s * 48271) % 2147483647) % n;
  for (let i = 0; i < 3000; i++) {
    const p = { shotoku: rnd(30000000), kojo: rnd(5000000), other: rnd(2) ? rnd(300000) : 0, gifts: { koeki: rnd(2) ? rnd(500000) : 0, npo: rnd(2) ? rnd(500000) : 0, seito: rnd(2) ? rnd(500000) : 0 } };
    const r = kifu(p);
    assert.ok(r.best.saved >= Math.max(r.allDeduct.saved, r.allCredit.saved, 0) && r.best.tax >= 0 && r.best.saved <= r.total);
  }
  assert.throws(() => kifu({ shotoku: NaN, kojo: 0 }), /所得/);
});
test('本文の早見表（3万円の寄附）と一致', () => {
  const html = readFileSync(new URL('../pages/kifu.html', import.meta.url), 'utf8');
  const rows = [...html.matchAll(/<tr><th>(\d+)%<\/th><td>約([\d,]+)円<\/td><td>約([\d,]+)円<\/td><td>約([\d,]+)円<\/td><\/tr>/g)].map((m) => m.slice(1).map((x) => Number(x.replace(/,/g, ''))));
  assert.equal(rows.length, 7);
  for (const [r, a, b, c] of rows) assert.deepEqual([a, b, c], [28000 * r / 100, 11200, 8400].map((x) => Math.round(x * 1.021 / 100) * 100));
  for (const [kazei, a, c] of [[1500000, 1400, 11400], [2500000, 2900, 11400], [5000000, 5700, 11400], [10000000, 9400, 11400]]) { const r = kifu({ shotoku: kazei, kojo: 0, gifts: { npo: 30000 } }); assert.ok(Math.abs(r.allDeduct.saved - a) <= 150 && Math.abs(r.allCredit.saved - c) <= 150); }
});

test('大きすぎる寄附の額は「単位を確かめて」と知らせる', () => {
  assert.throws(() => kifu({ shotoku: 3560000, kojo: 1760000, gifts: { npo: 1e11 } }), /大きすぎます/);
});
