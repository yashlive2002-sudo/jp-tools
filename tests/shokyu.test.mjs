import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { raise, yearly, after, real } from '../assets/js/lib/shokyu.js';
import { calcNenshu } from '../assets/js/lib/nenshu.js';

test('昇給率・昇給額・新しい月給は、どれから計算しても同じ', () => {
  assert.deepEqual(raise({ now: 250000, rate: 4 }), { now: 250000, next: 260000, amount: 10000, rate: 4 });
  assert.deepEqual(raise({ now: 250000, amount: 10000 }), raise({ now: 250000, next: 260000 }));
  assert.equal(raise({ now: 100000, rate: 10 }).next, 110000); // 浮動小数の誤差で1円減らない
  assert.equal(raise({ now: 300000, next: 285000 }).rate, -5);
  for (let r = 1; r <= 200; r++) assert.equal(raise({ now: 200000, rate: r / 10 }).next, 200000 + 200 * r);
  assert.throws(() => raise({ now: 0, rate: 3 }), /今の月給/);
  assert.throws(() => raise({ now: 250000, rate: NaN }), /昇給率/);
});
test('年間の差は、昇給の前と後の年収の計算の差', () => {
  const r = yearly({ now: 250000, next: 260000, bonusMonths: 4, pref: '東京都', age: 'under40' });
  const f = (pay) => calcNenshu({ income: pay * 16, bonus: pay * 4, times: 2, pref: '東京都', age: 'under40' }).tedori;
  assert.equal(r.gross, 160000);
  assert.equal(r.net, f(260000) - f(250000));
  assert.ok(r.net > 0 && r.net < r.gross);
  assert.equal(yearly({ now: 2000000, next: 2100000, pref: '東京都', age: 'under40' }).net, null); // 2,000万円を超えると手取りは出さない
});
test('毎年の昇給と、物価を引いた実質', () => {
  assert.equal(after(250000, 0, 10), 250000);
  assert.equal(after(100000, 10, 2), 121000);
  assert.equal(real(5, 5), 0);
  assert.ok(Math.abs(real(3, 2) - 0.98039) < 1e-4);
});
test('本文の表と一致', () => {
  const html = readFileSync(new URL('../pages/shokyu.html', import.meta.url), 'utf8');
  const n = (s) => Number(s.replace(/,/g, ''));
  const a = [...html.matchAll(/<tr><th>([\d,]+)円<\/th><td>([\d,]+)円<\/td><td>([\d,]+)円<\/td><td>([\d,]+)円<\/td><\/tr>/g)];
  assert.equal(a.length, 5);
  for (const [, now, ...v] of a) assert.deepEqual(v.map(n), [1, 3, 5].map((rate) => raise({ now: n(now), rate }).amount));
  const b = [...html.matchAll(/<tr><th>(\d)%<\/th><td>([\d,]+)円<\/td><td>([\d,]+)円<\/td><td>([\d,]+)円<\/td><\/tr>/g)];
  assert.equal(b.length, 4);
  for (const [, rate, ...v] of b) assert.deepEqual(v.map(n), [5, 10, 20].map((y) => after(250000, Number(rate), y)));
});
