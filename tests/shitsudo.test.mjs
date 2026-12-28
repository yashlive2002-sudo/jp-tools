import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNum, humidity, cooling } from '../assets/js/lib/shitsudo.js';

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
