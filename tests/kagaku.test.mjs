import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, parseNumber, byRatio, partial, simpleRatio, fromTable } from '../assets/js/lib/kagaku.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} と ${b}`);
const cu = PRESETS.cu.ratio, mg = PRESETS.mg.ratio;

test('化学変化：比から残りの質量を出す（銅4：1、マグネシウム3：2）', () => {
  const a = byRatio(cu, 'metal', 1.2); near(a.oxygen, 0.3); near(a.oxide, 1.5);
  const b = byRatio(cu, 'oxide', 2); near(b.metal, 1.6); near(b.oxygen, 0.4);
  const c = byRatio(mg, 'metal', 2.4); near(c.oxygen, 1.6); near(c.oxide, 4);
  const d = byRatio(mg, 'oxygen', 1); near(d.metal, 1.5); near(d.oxide, 2.5);
  assert.throws(() => byRatio(cu, 'metal', null)); assert.throws(() => byRatio([0, 1], 'metal', 1));
});
test('化学変化：一部だけ反応した場合', () => {
  // 銅2.0gを加熱して2.3g：酸素0.3g、反応した銅1.2g、残り0.8g、酸化銅1.5g
  const r = partial(cu, 2, 2.3); near(r.oxygen, 0.3); near(r.reacted, 1.2); near(r.rest, 0.8); near(r.oxide, 1.5); near(r.rate, 0.6);
  assert.equal(partial(cu, 2, 2.5).rest, 0); assert.equal(partial(cu, 0.4, 0.5).rest, 0); assert.equal(partial(mg, 0.3, 0.5).rest, 0);
  near(partial(cu, 2, 2).rest, 2);
  assert.throws(() => partial(cu, 2, 2.6), /2.5 g まで/); assert.throws(() => partial(cu, 2, 1.9), /小さくなりません/); assert.throws(() => partial(cu, 2, null));
});
test('化学変化：表から比を出す（縦・横・見出しつき）', () => {
  const a = fromTable('銅の質量(g) 酸化銅の質量(g)\n0.40 0.50\n0.80 1.00\n1.20 1.50');
  assert.deepEqual(a.simple, [4, 1]); assert.equal(a.list.length, 3); assert.equal(a.odd.length, 0);
  const b = fromTable('マグネシウム\t0.3\t0.6\t0.9\n酸化物\t0.5\t1.0\t1.5'); assert.deepEqual(b.simple, [3, 2]); assert.equal(b.list.length, 3);
  assert.deepEqual(fromTable('０．４ｇ，０．５ｇ').simple, [4, 1]);
  // 1組だけ十分に加熱できていない
  assert.equal(fromTable('0.4 0.5\n0.8 1.0\n1.2 1.4').odd.length, 1);
  assert.throws(() => fromTable('')); assert.throws(() => fromTable('1 2 3')); assert.throws(() => fromTable('0.5 0.4'), /増えていません/);
});
test('化学変化：数の読み取りと整数の比', () => {
  assert.equal(parseNumber('１．２ｇ', '質量'), 1.2); assert.equal(parseNumber(' ', '質量'), null); assert.equal(parseNumber('2グラム', '質量'), 2);
  for (const bad of ['0', '-1', 'abc', '1e9', '2000000', '1,2']) assert.throws(() => parseNumber(bad, '質量'), bad);
  assert.deepEqual(simpleRatio(4), [4, 1]); assert.deepEqual(simpleRatio(1.5), [3, 2]); assert.equal(simpleRatio(0.001), null);
});
