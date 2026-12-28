import test from 'node:test';
import assert from 'node:assert/strict';
import { basic, observe, alert, parseTime, parseNumber, timeText, fmt } from '../assets/js/lib/jishin.js';

test('震源距離と初期微動継続時間：どちらからでも同じ組になる', () => {
  const a = basic({ vp: 6, vs: 3, d: 120 });
  assert.deepEqual([a.p, a.s, a.T, a.k], [20, 40, 20, 6]);
  assert.equal(basic({ vp: 6, vs: 3, T: 20 }).d, 120);
  assert.equal(basic({ vp: 7, vs: 4, d: 84 }).T, 9);
  assert.throws(() => basic({ vp: 3, vs: 6, d: 10 }), /P波はS波より/);
  assert.throws(() => basic({ vp: 6, vs: 3 }), /片方/);
  assert.throws(() => basic({ vp: 6, vs: 3, d: 1, T: 1 }), /片方/);
  assert.throws(() => basic({ vp: 6, vs: 3, d: 0 }), /0より大きい/);
});

test('数と時刻の読み取り', () => {
  assert.equal(parseNumber('秒速６km', 'x'), 6);
  assert.equal(parseNumber('3.5 km/s', 'x'), 3.5);
  assert.equal(parseNumber('1,200km', 'x'), 1200);
  assert.equal(parseNumber('', 'x'), null);
  assert.throws(() => parseNumber('-3', 'x'), /読めません/);
  assert.deepEqual(parseTime('７時３０分１５秒'), { sec: 27015, hours: true });
  assert.deepEqual(parseTime('7:30:15'), { sec: 27015, hours: true });
  assert.deepEqual(parseTime('30分15秒'), { sec: 1815, hours: false });
  assert.deepEqual(parseTime('15'), { sec: 15, hours: false });
  assert.equal(parseTime('7:30'), null);
  assert.equal(parseTime('午後2時15分30秒').sec, 14 * 3600 + 15 * 60 + 30);
  assert.equal(parseTime('午後12:00:05').sec, 43205);
  assert.equal(parseTime('午前7時30分10秒').sec, 27010);
  assert.equal(parseTime('午後13時0分0秒'), null);
  assert.equal(parseTime('午後15秒'), null);
  assert.equal(parseTime('25時0分0秒'), null);
  assert.equal(timeText(27000, true), '7時30分0秒');
  assert.equal(timeText(75, false), '1分15秒');
  assert.equal(fmt(10 / 3), '約3.33');
  assert.equal(fmt(8.4), '8.4');
});

const at = (d, p, s) => ({ d, p: parseTime(p), s: parseTime(s) });

test('2地点の観測データから速さと発生時刻', () => {
  const r = observe({ a: at(60, '7時30分10秒', '7時30分20秒'), b: at(120, '7時30分20秒', '7時30分40秒'), extra: 180 });
  assert.deepEqual([r.vp, r.vs, r.mismatch, r.T.a, r.T.b], [6, 3, false, 10, 20]);
  assert.equal(timeText(r.origin, r.hours), '7時30分0秒');
  assert.equal(timeText(r.extra.s, r.hours), '7時31分0秒');
  // 遠い地点を A に入れても同じ。0時をまたいでも計算できる
  const m = observe({ a: at(120, '0:00:10', '0:00:30'), b: at(60, '0:00:00', '0:00:10') });
  assert.equal(timeText(m.origin, m.hours), '23時59分50秒');
  assert.equal(observe({ a: at(60, '10', '20'), b: at(120, '20', '45') }).mismatch, true);
  assert.throws(() => observe({ a: at(60, '20', '10'), b: at(120, '20', '40') }), /後になる/);
  assert.throws(() => observe({ a: at(60, '30', '40'), b: at(120, '20', '45') }), /おそく/);
  assert.throws(() => observe({ a: at(60, '10', '20'), b: at(60, '20', '40') }), /違う値/);
});

test('緊急地震速報：S波が届くまでの残り時間', () => {
  const r = alert({ vp: 6, vs: 3, d1: 30, delay: 5, d2: 120 });
  assert.deepEqual([r.detect, r.issued, r.arrive, r.left], [5, 10, 40, 30]);
  assert.ok(alert({ vp: 6, vs: 3, d1: 30, delay: 5, d2: 15 }).left < 0);
});
