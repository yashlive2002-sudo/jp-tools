import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePoints, ratio, atHeight, speed, block, fmt } from '../assets/js/lib/rikigaku.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} と ${b}`);
const page = readFileSync(new URL('../pages/rikigaku.html', import.meta.url), 'utf8');
const cells = (name) => [...page.match(new RegExp(`<tr><th>${name}</th>(.*?)</tr>`))[1].matchAll(/<td>([^<]*)<\/td>/g)].map((m) => m[1]);

test('点の読み取り：名前・単位・全角', () => {
  assert.deepEqual(parsePoints('15、10, 0'), [{ name: '点1', h: 0.15 }, { name: '点2', h: 0.1 }, { name: '点3', h: 0 }]);
  const p = parsePoints('Ｂ＝１５ cm、C：0.1m　点D = 5');
  assert.deepEqual(p.map((x) => x.name), ['B', 'C', '点D']);
  near(p[0].h, 0.15); near(p[1].h, 0.1); near(p[2].h, 0.05);
  near(parsePoints('2', 'm')[0].h, 2);
  assert.deepEqual(parsePoints('  '), []);
  assert.throws(() => parsePoints('-5'), /読めません/);
  assert.throws(() => parsePoints('<b>1'), /読めません/);
  assert.throws(() => parsePoints('あ'), /読めません/);
  assert.throws(() => parsePoints(Array(13).fill('1').join('、')), /12個/);
});

test('比と、本文の表', () => {
  assert.deepEqual(ratio(3, 1), [3, 1]); assert.deepEqual(ratio(0.15, 0.05), [3, 1]);
  assert.deepEqual(ratio(1, 0), [1, 0]); assert.deepEqual(ratio(0, 2), [0, 1]); assert.deepEqual(ratio(2, 5), [2, 5]);
  assert.equal(ratio(0, 0), null); assert.equal(ratio(1, Math.PI), null);
  const got = [20, 15, 10, 5, 0].map((h) => { const s = atHeight(20, h).share; return ratio(s, 1 - s).join('：'); });
  assert.deepEqual(cells('位置：運動'), got);
  assert.equal(atHeight(0.3, 0.1 * 3).share, 1);
  assert.throws(() => atHeight(1, 1.1), /とどきません/);
  assert.throws(() => atHeight(0, 0));
  assert.deepEqual(cells('速さ'), [1, 5, 10, 20].map((h) => `${fmt(speed(h))}m/s`));
});

test('木片の実験：3つの向きに解ける', () => {
  const base = { m: 20, h: 10, d: 4 };
  assert.equal(block(base, { m: 60, h: 15 }).d, 18);
  near(block(base, { m: 60, d: 18 }).h, 15);
  near(block(base, { h: 15, d: 18 }).m, 60);
  assert.throws(() => block(base, { m: 60 }), /2つ/);
  assert.throws(() => block(base, { m: 1, h: 1, d: 1 }), /2つ/);
});
