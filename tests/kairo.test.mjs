import test from 'node:test';
import assert from 'node:assert/strict';
import { fill, KEYS, label } from '../assets/js/lib/kairo.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} と ${b}`);
const want = (r, o) => { assert.deepEqual(r.unknown, []); for (const k in o) near(r.values[k], o[k]); };

test('直列回路：抵抗2つと電源の電圧から全部出る', () => {
  want(fill('series', { R1: 10, R2: 20, V: 6 }), { R: 30, I: 0.2, I1: 0.2, I2: 0.2, V1: 2, V2: 4 });
  want(fill('series', { V: 6, V1: 2, I: 0.2 }), { V2: 4, R1: 10, R2: 20, R: 30 });
  want(fill('series', { V1: 3, R1: 15, R: 40 }), { R2: 25, I: 0.2, V: 8, V2: 5 });
});
test('並列回路：抵抗2つと電源の電圧から全部出る', () => {
  want(fill('parallel', { R1: 20, R2: 30, V: 6 }), { V1: 6, V2: 6, I1: 0.3, I2: 0.2, I: 0.5, R: 12 });
  want(fill('parallel', { I: 0.5, I1: 0.3, V2: 6 }), { I2: 0.2, R1: 20, R2: 30, R: 12 });
  want(fill('parallel', { R: 12, R1: 20, I: 0.5 }), { R2: 30, V: 6 });
  want(fill('parallel', { I: 0.5, R1: 20, R2: 30 }), { V: 6 });
});
test('回路：足りないときは、決まる値だけ出す', () => {
  const r = fill('series', { R1: 10, R2: 20 });
  near(r.values.R, 30); assert.deepEqual(r.unknown, ['V1', 'I1', 'V2', 'I2', 'V', 'I']);
  assert.deepEqual(r.steps, [['R', '10 ＋ 20', 30]]);
});
test('回路：つじつまの合わない値は知らせる', () => {
  assert.throws(() => fill('series', { V: 6, V1: 8 }), /つじつま/);
  assert.throws(() => fill('series', { V: 6, I: 1, R: 10 }), /つじつま/);
  assert.throws(() => fill('series', { I1: 1, I2: 2 }), /つじつま/);
  assert.throws(() => fill('parallel', { R: 30, R1: 20 }), /つじつま/);
  assert.throws(() => fill('parallel', { R1: 20, R2: 30, R: 50 }), /つじつま/);
  assert.throws(() => fill('series', {}), /入れてください/);
  // 四捨五入した値（合成抵抗 13.3Ω）は通す
  assert.equal(fill('parallel', { R1: 20, R2: 40, R: 13.33, V: 4 }).unknown.length, 0);
});
test('回路：どの3つを入れても、正しい値と同じになるか、足りないかのどちらか', () => {
  for (const [kind, truth] of [['series', { V1: 2, I1: 0.2, R1: 10, V2: 4, I2: 0.2, R2: 20, V: 6, I: 0.2, R: 30 }], ['parallel', { V1: 6, I1: 0.3, R1: 20, V2: 6, I2: 0.2, R2: 30, V: 6, I: 0.5, R: 12 }]]) {
    for (const a of KEYS) for (const b of KEYS) for (const c of KEYS) {
      const r = fill(kind, { [a]: truth[a], [b]: truth[b], [c]: truth[c] });
      for (const k in r.values) near(r.values[k], truth[k]);
    }
  }
  assert.equal(label('I2'), '抵抗2の電流'); assert.equal(label('R'), '全体の抵抗');
});
