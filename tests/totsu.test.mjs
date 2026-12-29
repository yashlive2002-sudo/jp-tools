import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLength, image, focalLength, objectDistance, diagram } from '../assets/js/lib/totsu.js';

const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, `${x} と ${y}`);

test('凸レンズ：物体の位置ごとの像', () => {
  const far = image(10, 30); near(far.b, 15); near(far.m, 0.5); assert.equal(far.zone, 'far'); assert.equal(far.kind, 'real');
  const t = image(10, 20); near(t.b, 20); near(t.m, 1); assert.equal(t.zone, 'twice');
  const mid = image(10, 15); near(mid.b, 30); near(mid.m, 2); assert.equal(mid.zone, 'between');
  assert.equal(image(10, 10).kind, 'none');
  const v = image(10, 5); near(v.b, -10); near(v.m, 2); assert.equal(v.kind, 'virtual'); assert.equal(v.zone, 'inside');
  // 小数の誤差があっても、焦点と2倍の位置と判定する
  assert.equal(image(0.1 + 0.2, 0.3).zone, 'focus'); assert.equal(image(0.1 + 0.2, 0.6).zone, 'twice');
  assert.throws(() => image(null, 10)); assert.throws(() => image(10, null));
});
test('凸レンズ：焦点距離と物体の位置を逆に出す', () => {
  near(focalLength(30, 15), 10); near(focalLength(20, 20), 10);
  near(objectDistance(10, 15), 30); near(objectDistance(10, 20), 20);
  assert.throws(() => objectDistance(10, 10), /うつりません/); assert.throws(() => objectDistance(10, 8)); assert.throws(() => focalLength(1, null));
});
test('凸レンズ：長さの読み取り', () => {
  assert.equal(parseLength('１５ｃｍ', 'x'), 15); assert.equal(parseLength('150mm', 'x'), 15); assert.equal(parseLength('15㎝', 'x'), 15);
  assert.equal(parseLength('15センチ', 'x'), 15); assert.equal(parseLength(' ', 'x'), null);
  for (const bad of ['0', '-5', 'abc', '15m', '1,5', '1e9', '999999']) assert.throws(() => parseLength(bad, 'x'), bad);
});
test('凸レンズ：作図の3本の光は像の先端で交わる', () => {
  const y = ([x0, y0], [x1, y1], x) => y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  for (const [f, a] of [[10, 30], [10, 20], [10, 15], [10, 5], [10, 8]]) {
    const d = diagram(f, a);
    for (const r of d.rays) {
      const line = d.b > 0 ? [r.solid[1], r.solid[2]] : r.dashed;
      near(y(line[0], line[1], d.b), d.tip);
      if (d.b < 0) near(y(r.solid[1], r.solid[2], d.b), d.tip);
    }
    // 3本目の光は、手前の焦点を通る直線の上にある
    near(y([-a, 1], d.rays[2].solid[1], -f), 0);
  }
  assert.equal(diagram(10, 10), null); assert.equal(diagram(10, 10.5), null); assert.equal(diagram(10, 500), null);
});
