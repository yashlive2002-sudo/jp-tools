// 前に2回受け取っている場合の控除の調整（国税庁 No.2732）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { taishokuPlan, choufuku } from '../assets/js/lib/taishoku.js';

const now = { kind: 'company', year: 2030, start: '2012-04-01', end: '2030-03-31' };
const a = { kind: 'company', year: 2022, start: '2010-04-01', end: '2022-03-31', amount: 6000000 };
const dc = { kind: 'dc', year: 2027, start: '2015-04-01', end: '2027-03-31', amount: 2000000 };

test('ページの例：4年内より前の会社の退職金は対象外で、iDeCoの分だけ引く', () => {
  const r = taishokuPlan({ amount: 10000000, years: 0, past: { ...now, prev: a, prev2: dc } });
  assert.deepEqual(r.adjust.items, [{ within: 4, applies: false, deemed: null }, { within: 9, applies: true, deemed: 5 }]);
  assert.equal(r.adjust.years, 5);
  assert.equal(r.kojo, 5200000);
});

test('2026年以後の一時金が9年内にあると、2026年以後の会社の退職金も9年内が対象', () => {
  const company = { ...a, year: 2026, amount: 30000000 };
  const t = choufuku({ ...now, year: 2034, prev: company, prev2: dc });
  assert.deepEqual(t.items.map((i) => [i.within, i.applies]), [[9, true], [9, true]]);
  // 2025年までに受けたものは4年内のまま
  assert.equal(choufuku({ ...now, prev: { ...a, year: 2025 }, prev2: dc }).items[0].applies, false);
  // 一時金がなければ4年内
  assert.equal(choufuku({ ...now, prev: company, prev2: a }).applies, true);
  assert.equal(choufuku({ ...now, year: 2031, prev: company, prev2: a }).applies, false);
});

test('今回が一時金なら、どちらも19年内が対象', () => {
  const t = choufuku({ ...now, kind: 'dc', year: 2035, prev: a, prev2: { ...dc, year: 2027 } });
  assert.deepEqual(t.items.map((i) => [i.within, i.applies]), [[19, true], [19, true]]);
});

test('2つの重なりは二重に数えない', () => {
  const x = { ...a, year: 2028, start: '2012-04-01', end: '2022-03-31', amount: 30000000 };
  const y = { ...dc, start: '2018-04-01', end: '2027-03-31', amount: 30000000 };
  assert.equal(choufuku({ ...now, prev: x, prev2: y }).years, 15); // 2012年4月〜2027年3月
  assert.equal(choufuku({ ...now, prev: y, prev2: x }).years, 15);
});

test('離れた重なりは足してから1年未満を切り捨てる', () => {
  const x = { ...a, year: 2028, start: '2012-04-01', end: '2014-09-30', amount: 30000000 }; // 2年6か月
  const y = { ...dc, start: '2020-04-01', end: '2023-09-30', amount: 30000000 }; // 3年6か月
  const t = choufuku({ ...now, prev: x, prev2: y });
  assert.equal(t.years, 6);
  assert.equal(t.near, false);
});

test('同じ年の2つと、2つ目の入力の誤りは知らせる', () => {
  assert.throws(() => choufuku({ ...now, prev: dc, prev2: { ...a, year: 2027 } }), /前の2つを同じ年/);
  assert.throws(() => choufuku({ ...now, prev: a, prev2: { ...dc, amount: NaN } }), /2つ目の前に受け取った額/);
  assert.throws(() => choufuku({ ...now, prev: a, prev2: { ...dc, start: '' } }), /2つ目の前の期間/);
});
