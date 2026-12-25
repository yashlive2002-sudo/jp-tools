import test from 'node:test';
import assert from 'node:assert/strict';
import { calcShoyo, shoyoRate, shoyoTax, SHOYO_TABLES, SHOYO_RATES } from '../assets/js/lib/shoyo.js';

const base = { bonus: 500000, pay: 300000, pref: '東京都', age: 'under40', year: 2026 };

test('算出率の表：列は20段階で、下限が小さい順（並びの写し間違いを防ぐ）', () => {
  assert.equal(SHOYO_RATES.length, 21);
  for (const year of [2026, 2027]) {
    assert.equal(SHOYO_TABLES[year].length, 8);
    for (const col of SHOYO_TABLES[year]) {
      assert.equal(col.length, 20);
      col.reduce((a, b) => { assert.ok(a <= b, `${year}: ${a} > ${b}`); return b; });
    }
  }
});

test('算出率の表：境目は「以上・未満」', () => {
  assert.equal(shoyoRate(81999, 0, 2026), 0);
  assert.equal(shoyoRate(82000, 0, 2026), 2042);
  assert.equal(shoyoRate(94000, 0, 2026), 4084);
  assert.equal(shoyoRate(3495000, 0, 2026), 45945);
  assert.equal(shoyoRate(86999, 0, 2027), 0);
  assert.equal(shoyoRate(285454, 9, 2026), 0); // 7人以上の列（317千円未満は0%）
  assert.throws(() => shoyoRate(1, 0, 2028), /ありません/);
});

test('国税庁 No.2523 の例：通常の場合は一致する', () => {
  assert.deepEqual(shoyoTax({ after: 389558, prevAfter: 285454, dependents: 3, year: 2026 }), { method: 'table', rate: 2042, months: 6, tax: 7954 });
});

test('国税庁 No.2523 の例：月額表を使う場合は、電算機計算の特例で代用するので少しだけ違う', () => {
  const over = shoyoTax({ after: 1668062, prevAfter: 166531, dependents: 1, year: 2026 });
  assert.equal(over.method, 'over10'); assert.equal(over.tax, 87420); // 月額表では 87,540円
  const none = shoyoTax({ after: 769300, prevAfter: 0, dependents: 0, year: 2026 });
  assert.equal(none.method, 'noprev'); assert.equal(none.tax, 7860); // 月額表では 7,800円
  // ちょうど10倍は表を使う
  assert.equal(shoyoTax({ after: 1000000, prevAfter: 100000, year: 2026 }).method, 'table');
});

test('東京・月給30万・賞与50万の手取り', () => {
  const r = calcShoyo(base);
  assert.deepEqual([r.kenko, r.shienkin, r.nenkin, r.koyo], [24625, 575, 45750, 2500]);
  assert.equal(r.prevAfter, 255930);
  assert.equal(r.rate, 4084);
  assert.equal(r.tax, 17420);
  assert.equal(r.tedori, 409130);
});

test('社会保険料の上限と年齢', () => {
  const big = calcShoyo({ ...base, bonus: 2000000, pay: 1000000 });
  assert.equal(big.nenkin, 137250); // 厚生年金は150万円が上限
  const capped = calcShoyo({ ...base, priorBonus: 5500000 }); // 健保は残り23万円分
  assert.equal(capped.kenko, 11327); // 230,000×9.85%÷2＝11,327.5 → 50銭以下切り捨て
  assert.equal(capped.nenkin, 45750);
  assert.equal(calcShoyo({ ...base, priorBonus: 9000000 }).kenko, 0);
  assert.equal(calcShoyo({ ...base, age: '70over' }).nenkin, 0);
  assert.ok(calcShoyo({ ...base, age: '40to64' }).kenko > 24625);
  assert.equal(calcShoyo({ ...base, bonus: 500999 }).kenko, 24625); // 1,000円未満は切り捨て
});

test('前月の社会保険料を入れた場合と、入力の確認', () => {
  assert.equal(calcShoyo({ ...base, prevShakai: 50000 }).prevAfter, 250000);
  assert.equal(calcShoyo({ ...base, pay: 0 }).method, 'noprev');
  assert.equal(calcShoyo({ ...base, bonus: 0 }).tedori, 0);
  assert.throws(() => calcShoyo({ ...base, bonus: NaN }), /賞与/);
  assert.throws(() => calcShoyo({ ...base, commute: 400000 }), /通勤手当/);
  assert.throws(() => calcShoyo({ ...base, dependents: 1.5 }), /整数/);
});
