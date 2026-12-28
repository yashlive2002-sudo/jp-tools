import test from 'node:test';
import assert from 'node:assert/strict';
import { menjo, tsuino, fuka, PREMIUM_R8, TSUINO_R8 } from '../assets/js/lib/kokunen.js';
import { kabuTax, sell, priceFor, average } from '../assets/js/lib/kabu.js';
import { entai, twoMonths, iso } from '../assets/js/lib/entai.js';
import { convert, twos } from '../assets/js/lib/shinsu.js';
import { gcdLcm, factor, divisors, parseList } from '../assets/js/lib/yakusu.js';
import { jigyo, NENKIN_YEAR } from '../assets/js/lib/jigyo.js';

test('国民年金：免除の基準と、減額された保険料', () => {
  assert.equal(menjo({ income: 670000 }).hit.key, 'full'); assert.equal(menjo({ income: 670001 }).hit.key, 'q3');
  assert.equal(menjo({ income: 1680001 }).hit, null); assert.equal(menjo({ income: 1370000, dependents: 2 }).hit.key, 'full');
  assert.deepEqual(menjo({ income: 0 }).lines.map((l) => l.pay), [0, PREMIUM_R8 / 4, PREMIUM_R8 / 2, (PREMIUM_R8 * 3) / 4]);
});
test('国民年金：学生納付特例の基準（本人の所得だけ）', () => {
  assert.equal(menjo({ income: 1280000 }).gakusei, 1280000); assert.equal(menjo({ income: 0, dependents: 1, shakai: 100000 }).gakusei, 1760000);
});
test('国民年金：追納で増える額（年金機構の目安：1年分で全額免除は約1万円、猶予・学生特例は約2万円）', () => {
  assert.equal(tsuino({ months: 12, monthly: 17510, from: 'none' }).gain, 21183); assert.equal(tsuino({ months: 12, monthly: 17510, from: 'full' }).gain, 10591);
  const r = tsuino({ months: 24, monthly: 16980, from: 'none' }); assert.equal(r.cost, 407520); assert.ok(Math.abs(r.years - 9.62) < 0.01);
  assert.deepEqual(fuka(120), { cost: 48000, gain: 24000, years: 2 }); assert.equal(TSUINO_R8.length, 10);
});

test('株：税金・損失・NISA', () => {
  assert.deepEqual(kabuTax(1000000), { shotoku: 153150, jumin: 50000, total: 203150 });
  const r = sell({ shares: 100, buy: 2000, price: 3000, fee: 1000 }); assert.equal(r.gain, 99000); assert.equal(r.tax.total, 15161 + 4950); assert.equal(r.net, 299000 - 20111);
  assert.equal(sell({ shares: 100, buy: 2000, price: 3000, nisa: true }).tax.total, 0);
  const l = sell({ shares: 100, buy: 2000, price: 3000, loss: 150000 }); assert.equal(l.tax.total, 0); assert.equal(l.leftLoss, 50000);
  assert.equal(sell({ shares: 100, buy: 3000, price: 2000 }).tax.total, 0);
});
test('株：目標の利益に届くいちばん低い売値', () => {
  for (const nisa of [true, false]) for (const target of [0, 1, 50000, 1234567]) {
    const o = { shares: 300, buy: 1234, fee: 550, nisa }, p = priceFor({ ...o, target });
    assert.ok(sell({ ...o, price: p }).profit >= target); assert.ok(sell({ ...o, price: p - 1 }).profit < target);
  }
});
test('株：平均の取得費（国税庁 No.1466 の例）', () => {
  assert.equal(average([[5000, 800], [2000, 850]]).tax, 815);
  // 815円×4,000株＋870円×5,000株＝7,610,000円 → 9,000株で割って切り上げ846円
  const r = average([[4000, 815], [5000, 870]]); assert.equal(r.cost, 7610000); assert.equal(r.tax, 846);
});

test('延滞税：2か月の数え方', () => {
  const f = (d) => iso(twoMonths(Date.parse(`${d}T00:00:00Z`)));
  assert.equal(f('2026-03-16'), '2026-05-16'); assert.equal(f('2026-04-30'), '2026-06-30'); assert.equal(f('2026-12-30'), '2027-02-28'); assert.equal(f('2026-12-31'), '2027-02-28');
});
test('延滞税：期限内申告・期限後申告・年またぎ・端数', () => {
  // 50万円を60日遅れ（2か月以内）：500,000×2.8%×60/365＝2,301円 → 2,300円
  const a = entai({ tax: 505000, legal: '2026-03-16', paid: '2026-05-15' }); assert.equal(a.base, 500000); assert.equal(a.days, 60); assert.equal(a.total, 2300);
  // 61日は2.8%、その後の61日は9.1%
  const b = entai({ tax: 1000000, legal: '2026-03-16', paid: '2026-07-16' }); assert.equal(b.low.amount, Math.floor(1000000 * 0.028 * 61 / 365)); assert.equal(b.high.amount, Math.floor(1000000 * 0.091 * 61 / 365)); assert.equal(b.total, 19800);
  // 期限後申告は、申告した日から2か月まで低い割合
  const c = entai({ tax: 1000000, legal: '2026-03-16', kind: 'late', filed: '2026-07-16', paid: '2026-07-16' }); assert.equal(c.high.amount, 0); assert.equal(c.total, 9300);
  const d = entai({ tax: 1000000, legal: '2026-03-16', kind: 'late', filed: '2026-12-01', paid: '2027-01-10' }); assert.deepEqual(d.low.rows.map((r) => [r.days, r.rate]), [[290, 2.8], [10, 3.2]]);
  assert.equal(entai({ tax: 9999, legal: '2026-03-16', paid: '2026-12-31' }).total, 0);
  assert.equal(entai({ tax: 100000, legal: '2026-03-16', paid: '2026-04-16' }).total, 0);
  assert.equal(entai({ tax: 1000000, legal: '2026-03-16', paid: '2026-03-16' }).total, 0);
  // 期限内申告から1年を過ぎた修正申告：1年分（365日）＋申告後の日数だけ
  const e = entai({ tax: 1000000, legal: '2024-03-15', kind: 'fix', filed: '2026-06-30', paid: '2026-07-10' });
  assert.equal(e.skip, true); assert.equal(e.days, 375); assert.equal(e.low.amount, Math.floor((1000000 * (0.024 * 365 + 0.028 * 10)) / 365));
  assert.equal(entai({ tax: 1000000, legal: '2024-03-15', kind: 'late', filed: '2026-06-30', paid: '2026-07-10' }).days, 847);
  assert.throws(() => entai({ tax: 1, legal: '2026-03-16', kind: 'late', filed: '2026-03-01', paid: '2026-04-01' }), /法定納期限より後/);
  assert.throws(() => entai({ tax: 1000000, legal: '2026-03-16', paid: '2028-02-01' }), /2027年/);
});

test('個人事業：所得税と手取り', () => {
  const r = jigyo({ sales: 6000000, expenses: 1500000, aoiro: 650000, kokuho: 400000 });
  assert.equal(NENKIN_YEAR, 215040); assert.equal(r.shotoku, 3850000); assert.equal(r.kiso, 1040000);
  assert.equal(r.kazei, 2194000); // 3,850,000 − 615,040 − 1,040,000 ＝ 2,194,960
  assert.equal(r.tax, Math.floor((219400 - 97500) * 1.021 / 100) * 100); assert.equal(r.net, 4500000 - 615040 - r.tax - r.jumin);
  assert.equal(jigyo({ sales: 1000000, expenses: 700000, aoiro: 650000 }).special, 300000);
  assert.equal(jigyo({ sales: 6000000, expenses: 1500000, aoiro: 750000 }).shotoku, 3750000); // 2027年分から
  const loss = jigyo({ sales: 100, expenses: 1000 }); assert.equal(loss.tax, 0); assert.equal(loss.jumin, 0);
  assert.throws(() => jigyo({ sales: 30000000 }), /2,350万円/);
});

test('株の税金：小数の値段でも利益が1円ずれない', () => {
  const r = sell({ shares: 100, buy: 500, price: 1024.6 });
  assert.equal(r.gain, 52460); assert.equal(r.taxable, 52460);
});

test('進数変換', () => {
  assert.equal(convert('255', 10).hex, 'FF'); assert.equal(convert('0b1010', 2).dec, '10'); assert.equal(convert('ff', 16).bin, '11111111');
  assert.equal(convert('-26', 10).any(26), '-10'); assert.equal(convert('９０', 10).oct, '132');
  assert.equal(convert('123456789012345678901234567890', 10).dec, '123456789012345678901234567890');
  assert.throws(() => convert('12', 2), /2進数/); assert.throws(() => convert('', 10)); assert.throws(() => convert('1.5', 10));
  assert.equal(twos('-1', 8), '11111111'); assert.equal(twos('-128', 8), '10000000'); assert.equal(twos('127', 8), '01111111'); assert.equal(twos('-129', 8), null);
});
test('最大公約数・最小公倍数・素因数分解', () => {
  assert.deepEqual(gcdLcm([12, 18]), { gcd: 6n, lcm: 36n }); assert.deepEqual(gcdLcm([24, 36, 60]), { gcd: 12n, lcm: 360n });
  assert.deepEqual(factor(360), [[2, 3], [3, 2], [5, 1]]); assert.deepEqual(factor(97), [[97, 1]]); assert.deepEqual(factor(999999999989), [[999999999989, 1]]);
  assert.deepEqual(divisors(36), [1, 2, 3, 4, 6, 9, 12, 18, 36]); assert.equal(divisors(720720).length, 240);
  assert.deepEqual(parseList('12、18 24'), [12, 18, 24]); assert.throws(() => parseList('12')); assert.throws(() => parseList('12, 0')); assert.throws(() => parseList('1.5, 3'));
});

test('最大公約数：桁区切りの「,」を、区切りと読み違えない', () => {
  assert.deepEqual(parseList('1,000 2,500'), [1000, 2500]);
  assert.deepEqual(parseList('1,234、5,678'), [1234, 5678]);
  assert.deepEqual(parseList('1,000,000 300'), [1000000, 300]);
  assert.deepEqual(parseList('12,18'), [12, 18]);
  assert.deepEqual(parseList('12, 18, 24'), [12, 18, 24]);
  assert.deepEqual(parseList('100,200,300'), [100, 200, 300]);
  assert.deepEqual(parseList('12，18'), [12, 18]);
});
test('進数変換：全角の桁区切りつきで貼り付けても読める', () => {
  assert.equal(convert('１，０００', 10).value, 1000n);
  assert.equal(convert('11 111 010', 2).oct, '372');
});
