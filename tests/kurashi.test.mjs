import test from 'node:test';
import assert from 'node:assert/strict';
import { tsumitate, requiredMonthly, drawdown, doubleYears } from '../assets/js/lib/tsumitate.js';
import { parseDuration, parseClock, durationText, colonText, toDecimal, workTime, nightMinutes, sumDurations } from '../assets/js/lib/jikan.js';
import { fuelEconomy, tripCost, commute, commuteLimit } from '../assets/js/lib/nenpi.js';
import { hensachi, scoreFor, topPercent, parseScores, analyze } from '../assets/js/lib/hensachi.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('積立：1か月ずつ足した結果と式が一致する', () => {
  for (const [monthly, initial, rate, years] of [[30000, 0, 5, 20], [0, 1000000, 3, 10], [12345, 500000, -4, 7], [10000, 0, 0, 3]]) {
    let v = initial;
    for (let i = 0; i < years * 12; i++) v = v * (1 + rate / 1200) + monthly;
    const r = tsumitate({ monthly, initial, rate, years });
    near(r.value, v, 1e-3);
    assert.equal(r.paid, initial + monthly * 12 * years);
    assert.equal(r.rows.length, years);
  }
  // 毎月3万円・年5%・20年は約1,233万円
  assert.equal(Math.round(tsumitate({ monthly: 30000, rate: 5, years: 20 }).value / 10000), 1233);
  assert.equal(tsumitate({ monthly: 10000, rate: -5, years: 5 }).tax, 0);
});
test('積立：目標からの逆算は、その額で届き、1円少ないと届かない', () => {
  for (const o of [{ goal: 20000000, rate: 5, years: 30 }, { goal: 1000000, initial: 100000, rate: 0, years: 3 }, { goal: 5000000, rate: -2, years: 10 }]) {
    const m = requiredMonthly(o);
    assert.ok(tsumitate({ ...o, monthly: m }).value >= o.goal - 1e-3);
    assert.ok(tsumitate({ ...o, monthly: m - 1 }).value < o.goal);
  }
  assert.equal(requiredMonthly({ goal: 1000000, initial: 1000000, rate: 1, years: 1 }), 0);
  assert.equal(requiredMonthly({ goal: 360000, rate: 0, years: 3 }), 10000);
});
test('取り崩し：回数と残り', () => {
  assert.deepEqual(drawdown({ principal: 1200000, monthly: 100000, rate: 0 }), { months: 12, rest: 0 });
  assert.equal(drawdown({ principal: 20000000, monthly: 50000, rate: 3 }).months, Infinity);
  const d = drawdown({ principal: 20000000, monthly: 100000, rate: 3 });
  near(d.months, Math.floor(-Math.log(1 - (20000000 * 0.0025) / 100000) / Math.log(1.0025)), 0);
  near(doubleYears(7), 10.2448, 1e-3);
});
test('積立：入力の範囲', () => {
  assert.throws(() => tsumitate({ monthly: 0, rate: 3, years: 10 }), /積立額/);
  assert.throws(() => tsumitate({ monthly: 1, rate: 3, years: 1.5 }), /整数/);
  assert.throws(() => tsumitate({ monthly: 1, rate: 99, years: 5 }), /利回り/);
});

test('時間：いろいろな書き方を分にする', () => {
  for (const [s, m] of [['1:30', 90], ['１：３０', 90], ['1時間30分', 90], ['90分', 90], ['1.5時間', 90], ['1.5h', 90], ['-0:45', -45], ['－45分', -45], ['100:00', 6000], ['2時間', 120], ['0:00', 0]]) assert.equal(parseDuration(s), m, s);
  for (const s of ['', '90', '1:60', 'あ', '1:3', '時間']) assert.equal(parseDuration(s), null, s);
  for (const [s, m] of [['9:00', 540], ['0900', 540], ['９：３０', 570], ['18時', 1080], ['18時5分', 1085], ['25:30', 1530], ['0:00', 0]]) assert.equal(parseClock(s), m, s);
  for (const s of ['', '30:00', '9:60', '9']) assert.equal(parseClock(s), null, s);
});
test('時間：表示と小数', () => {
  assert.equal(durationText(90), '1時間30分'); assert.equal(durationText(45), '45分'); assert.equal(durationText(0), '0時間'); assert.equal(durationText(-60), '−1時間');
  assert.equal(colonText(5), '0:05'); assert.equal(colonText(-65), '−1:05');
  assert.deepEqual(toDecimal(465), { value: 7.75, exact: true });
  assert.deepEqual(toDecimal(20), { value: 0.33, exact: false });
  assert.equal(sumDurations('7:45\n8:15、-0:30').total, 930);
  assert.throws(() => sumDurations('1:00\nabc'), /abc/);
});
test('時間：勤務時間・日またぎ・深夜・休憩', () => {
  assert.deepEqual(workTime({ start: 540, end: 1080, rest: 60 }), { stay: 540, work: 480, overnight: false, restNeeded: 45, night: 0 });
  const n = workTime({ start: 1320, end: 420, rest: 60 });
  assert.equal(n.work, 480); assert.equal(n.overnight, true); assert.equal(n.night, 420);
  assert.equal(workTime({ start: 540, end: 900, rest: 0 }).restNeeded, 0); // ちょうど6時間
  assert.equal(workTime({ start: 540, end: 1081, rest: 60 }).restNeeded, 60); // 8時間を1分超える
  assert.equal(nightMinutes(0, 1440), 420);
  assert.equal(nightMinutes(1080, 1530), 210); // 18:00〜25:30
  assert.throws(() => workTime({ start: 540, end: 600, rest: 60 }), /休憩/);
});

test('ガソリン代と燃費', () => {
  assert.equal(fuelEconomy(450, 30), 15);
  const t = tripCost({ km: 300, economy: 15, price: 170, extra: 5000, people: 4 });
  assert.equal(t.liters, 20); assert.equal(t.fuel, 3400); assert.equal(t.total, 8400); assert.equal(t.each, 2100);
  const c = commute({ oneWay: 12, days: 20, economy: 16, price: 160 });
  assert.equal(c.km, 480); assert.equal(c.month, 4800); assert.equal(c.limit, 7300);
  assert.deepEqual([1.9, 2, 9.9, 10, 94.9, 95].map(commuteLimit), [0, 4200, 4200, 7300, 59600, 66400]);
  assert.throws(() => tripCost({ km: 100, economy: 0, price: 170 }), /燃費/);
});

test('偏差値：定義・逆算・正規分布の割合', () => {
  assert.equal(hensachi(70, 60, 10), 60); assert.equal(scoreFor(60, 60, 10), 70);
  // 標準正規分布表の値
  for (const [h, p] of [[50, 50], [60, 15.8655], [70, 2.27501], [80, 0.134990], [40, 84.1345], [55, 30.8538], [90, 0.00316712]]) near(topPercent(h), p, p * 1e-5);
  near(topPercent(79.999), topPercent(80.001), 1e-4); // 計算方法の切り替わりでずれない
  assert.throws(() => hensachi(70, 60, 0), /標準偏差/);
});
test('偏差値：得点の一覧', () => {
  const r = analyze(parseScores('50 60、70\n60'));
  assert.equal(r.mean, 60); near(r.sd, Math.sqrt(50)); assert.equal(r.median, 60);
  assert.deepEqual(r.rows.map((x) => x.rank), [4, 2, 1, 2]);
  near(r.rows.reduce((s, x) => s + x.hensachi, 0) / 4, 50);
  assert.deepEqual(analyze([80, 80, 80]).rows.map((x) => x.hensachi), [50, 50, 50]);
  assert.throws(() => parseScores('50 x'), /x/); assert.throws(() => parseScores('50'), /2つ以上/);
});
