import test from 'node:test';
import assert from 'node:assert/strict';
import { ikujiPlan, plusPeriod } from '../assets/js/lib/ikuji.js';

const d = (y, m, day) => Date.UTC(y, m - 1, day);

test('パパ・ママ育休プラス：1歳2か月に達する日の前日まで（厚労省の手引きの例の日付）', () => {
  assert.equal(plusPeriod(d(2025, 12, 9), 'father', d(2026, 8, 2)).end, d(2027, 2, 7));
  const r = ikujiPlan({ monthly: 250000, birth: d(2027, 1, 15), who: 'father', length: 'plus', start: d(2027, 12, 1) });
  assert.equal(r.end, d(2028, 3, 13));
  assert.equal(r.supportDays, 0);
  assert.equal(r.supportOutside, true);
});

test('パパ・ママ育休プラス：1人あたり最大1年（母親は出産日と産後休業を含む）', () => {
  const birth = d(2027, 1, 15);
  // 産後休業のあとすぐ取ると、1年の上限で1歳の誕生日の前日まで
  const m = plusPeriod(birth, 'mother', birth + 57 * 86400000);
  assert.deepEqual([m.end, m.limitedByYear], [d(2028, 1, 14), true]);
  // 父親が先に300日取っていれば、残りは65日
  const f = plusPeriod(birth, 'father', d(2027, 12, 1), 300);
  assert.equal(f.end, d(2028, 2, 3));
  assert.throws(() => plusPeriod(birth, 'father', d(2028, 1, 16)), /1歳の誕生日まで/);
  assert.throws(() => plusPeriod(birth, 'mother', birth), /産後休業/);
  assert.throws(() => plusPeriod(birth, 'father', d(2027, 12, 1), 365), /最大1年/);
  assert.throws(() => plusPeriod(birth, 'father', NaN), /始める日/);
});

test('パパ・ママ育休プラス：先に取った日数は180日に数える', () => {
  const r = ikujiPlan({ monthly: 300000, birth: d(2027, 1, 15), who: 'father', length: 'plus', start: d(2027, 9, 1), taken: 170 });
  assert.deepEqual(r.periods.slice(0, 2).map((p) => p.high), [10, 0]);
});

test('育休中の給料による減額（厚労省の手引きの例：日額1万円・30日・給料12万円）', () => {
  const o = { monthly: 300000, birth: d(2027, 1, 15), who: 'father', length: 'y1' };
  const r = ikujiPlan({ ...o, wage: 120000 });
  assert.equal(r.periods[0].pay, 120000);
  assert.equal(r.supportPay, 36400);
  // 13%以下は減らない（181日目からは30%以下）
  const a = ikujiPlan({ ...o, wage: 39000 });
  assert.equal(a.periods[0].pay, 201000);
  assert.equal(a.periods[6].pay, 150000);
  const b = ikujiPlan({ ...o, wage: 90000 });
  assert.equal(b.periods[0].pay, 150000);
  assert.equal(b.periods[6].pay, 150000);
  // 80%以上は不支給。13%の上乗せも出ない
  const c = ikujiPlan({ ...o, wage: 240000 });
  assert.deepEqual([c.benefit, c.supportPay], [0, 0]);
  assert.throws(() => ikujiPlan({ ...o, wage: -1 }), /給料/);
});
