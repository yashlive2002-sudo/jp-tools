import { test } from 'node:test';
import assert from 'node:assert/strict';
import { juminshinkoku, KINDS, OTHER } from '../assets/js/lib/juminshinkoku.js';
const to = (kind, o = {}) => juminshinkoku({ kind, ...o }).to;

test('住民税の申告：西宮市のフローチャート（令和9年度）と同じ行き先', () => {
  assert.equal(to('kyuyo'), 'none'); // 年末調整した給料だけ：申告義務なし
  assert.equal(to('kyuyo', { other: 'small' }), 'city'); assert.equal(to('kyuyo', { other: 'big' }), 'zei');
  assert.equal(to('nenkin'), 'none'); assert.equal(to('nenkin', { other: 'small' }), 'city'); assert.equal(to('nenkin', { other: 'big' }), 'zei'); assert.equal(to('nenkin4'), 'zei');
  assert.equal(to('jigyo', { tax: true }), 'zei'); assert.equal(to('jigyo'), 'city');
  assert.equal(to('none'), 'city'); assert.equal(to('kyuyo2'), 'check');
});
test('住民税の申告：控除を足すとき、確定申告をした人', () => {
  assert.equal(to('nenkin', { add: true, gensen: false }), 'city'); assert.equal(to('nenkin', { add: true, gensen: true }), 'either'); assert.equal(to('kyuyo', { other: 'small', add: true }), 'either');
  for (const k in KINDS) for (const o in OTHER) assert.equal(to(k, { other: o, filed: true, add: true, tax: true }), 'none');
  assert.throws(() => to('x'), /選んで/);
});
