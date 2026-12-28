import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNum, humidity, cooling, parseTable, parseTemp, dewPoint } from '../assets/js/lib/shitsudo.js';

test('shitsudo：2つから残りが出る', () => {
  assert.equal(humidity({ w: 9.4, s: 17.3 }).h.toFixed(1), '54.3');
  assert.equal(humidity({ s: 17.3, h: 60 }).w, 10.38);
  assert.equal(humidity({ w: 10.38, h: 60 }).s, 17.3);
  assert.equal(humidity({ w: 0, s: 17.3 }).h, 0);
  assert.equal(humidity({ w: 17.3, s: 17.3 }).h, 100);
  assert.throws(() => humidity({ w: 9.4 }), /2つを入れて/);
  assert.throws(() => humidity({ w: 1, s: 2, h: 50 }), /2つだけ/);
  assert.throws(() => humidity({ w: 18, s: 17.3 }), /多くなれません/);
  assert.throws(() => humidity({ s: 17.3, h: 101 }), /100%まで/);
  assert.throws(() => humidity({ w: 1, s: 0 }), /0より大きい/);
  assert.throws(() => humidity({ w: 0, h: 0 }), /0より大きく/);
});

test('shitsudo：冷やしたときの水滴', () => {
  assert.deepEqual(cooling({ w: 12.8, s: 9.4, volume: 50 }), { drop: 3.4, total: 170, after: 9.4, h: 100, volume: 50 });
  const r = cooling({ w: 4.7, s: 9.4 });
  assert.equal(r.total, 0);
  assert.equal(r.h, 50);
  assert.equal(r.volume, 1);
  assert.throws(() => cooling({ w: 1, s: null }), /入れてください/);
  assert.throws(() => cooling({ w: 1, s: 1, volume: 0 }), /0より大きい/);
});

test('shitsudo：書き方', () => {
  assert.equal(parseNum('１７．３g/m³', 'x'), 17.3);
  assert.equal(parseNum('60％', 'x'), 60);
  assert.equal(parseNum('1,000m3', 'x'), 1000);
  assert.equal(parseNum('  ', 'x'), null);
  for (const t of ['abc', '-1', '1.2.3', '2×3']) assert.throws(() => parseNum(t, 'x'), /読めません/, t);
  assert.throws(() => parseNum('9'.repeat(30), 'x'), /大きすぎ/);
});

test('shitsudo：表の読み取り', () => {
  const want = [{ t: 10, s: 9.4 }, { t: 15, s: 12.8 }, { t: 20, s: 17.3 }];
  for (const text of [
    '10 9.4\n15 12.8\n20 17.3',
    '気温\t飽和水蒸気量\n20℃\t17.3g/m³\n10℃\t9.4g/m³\n15℃\t12.8g/m³',
    '気温[℃]　１０　１５　２０\n飽和水蒸気量[g/㎥]　９．４　１２．８　１７．３',
    '気温(℃),10,15,20\n飽和水蒸気量(g/m3),9.4,12.8,17.3',
    '| 気温 | 10 | 15 |\n| 量 | 9.4 | 12.8 |\n| 気温 | 20 |\n| 量 | 17.3 |',
  ]) assert.deepEqual(parseTable(text), want, text);
  assert.deepEqual(parseTable('気温 10 20\n量 9.4 17.3'), [{ t: 10, s: 9.4 }, { t: 20, s: 17.3 }]);
  assert.equal(parseTable('−5℃ 3.4\n0℃ 4.8')[0].t, -5);
  assert.throws(() => parseTable(''), /表」を貼って/);
  assert.throws(() => parseTable('10 9.4'), /2つ以上/);
  assert.throws(() => parseTable('10 9.4\n15'), /読めません/);
  assert.throws(() => parseTable('気温 10 15 20\n量 9.4 12.8'), /そろえて/);
  assert.throws(() => parseTable('10 9.4\n10 12.8'), /2回/);
  assert.throws(() => parseTable('10 12.8\n15 9.4'), /以下になって/);
  assert.equal(parseTemp('－５℃'), -5);
  assert.equal(parseTemp(''), null);
  assert.throws(() => parseTemp('二十'), /読めません/);
});

test('shitsudo：露点', () => {
  const table = parseTable('10 9.4\n15 12.8\n20 17.3');
  assert.equal(dewPoint({ table, w: 9.4 }).dew, 10);
  const r = dewPoint({ table, temp: 20, h: 60 });
  assert.equal(r.w, 10.38);
  assert.equal(r.dew.toFixed(1), '11.4');
  assert.equal(r.exact, false);
  assert.equal(dewPoint({ table, temp: 20, h: 100 }).dew, 20);
  assert.equal(dewPoint({ table, w: 5 }).out, 'low');
  assert.equal(dewPoint({ table, w: 20 }).out, 'high');
  assert.equal(dewPoint({ table, w: 8.65, temp: 20 }).h, 50);
  assert.equal(dewPoint({ table, w: 10, temp: 25 }).h, null);
  assert.throws(() => dewPoint({ table, w: 1, h: 50 }), /どちらか片方/);
  assert.throws(() => dewPoint({ table, temp: 25, h: 50 }), /25℃がありません/);
  assert.throws(() => dewPoint({ table, temp: 20 }), /気温と湿度/);
  assert.throws(() => dewPoint({ table, w: 18, temp: 20 }), /多くなっています/);
});
