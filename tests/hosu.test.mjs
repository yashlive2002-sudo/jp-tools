import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walk, SPEEDS } from '../assets/js/lib/hosu.js';
import { byKey, burn } from '../assets/js/lib/undo.js';
import { kurashiGenerators as G } from '../scripts/generators-kurashi.mjs';
const w = (o) => walk({ by: 'steps', value: 8000, stride: 70, speed: 'slow', weight: 60, ...o });
test('歩数・距離・時間・カロリー（本文の例）', () => {
  const r = w({}); assert.equal(r.km, 5.6); assert.deepEqual([r.minutes, r.total, r.extra].map(Math.round), [84, 251, 167]);
  assert.equal(Math.round(7000 / r.extra), 42); const t = w({ value: 10000 }); assert.equal(Math.round(t.km * 1000), 7000); assert.equal(Math.round(t.minutes), 104);
  assert.equal(Math.round(w({ by: 'min', value: 10 }).steps / 100), 10); assert.equal(Math.round(w({ by: 'km', value: 3 }).steps), 4286);
});
test('行って戻ると同じ・運動のページと同じ', () => {
  for (const [speed, , , mets] of SPEEDS) for (const stride of [45, 70, 88.5]) { const a = w({ speed, stride, value: 6543 }); for (const [by, value] of [['km', a.km], ['min', a.minutes]]) assert.ok(Math.abs(w({ by, value, speed, stride }).steps - 6543) < 1e-6); assert.ok(Math.abs(a.total - burn({ mets, weight: 60, minutes: a.minutes }).total) < 1e-9 && Math.abs(a.extra - burn({ mets, weight: 60, minutes: a.minutes }).extra) < 1e-9); }
  assert.deepEqual(SPEEDS.map((s) => s[3]), ['walk', 'walk2', 'walk3', 'walk4'].map((k) => byKey(k).mets));
});
test('入力の範囲', () => { for (const o of [{ value: 0 }, { value: NaN }, { stride: 0 }, { weight: 0 }, { speed: 'x' }, { by: 'x' }]) assert.throws(() => w(o)); });
test('早見表：円・整数の直角三角形・累乗', () => {
  assert.match(G['ougi-en'](), /<th>5cm<\/th><td>31\.4cm<\/td><td>78\.5㎠<\/td>/); assert.match(G['ougi-en'](), /<th>10cm<\/th><td>62\.8cm<\/td><td>314㎠<\/td>/);
  const rows = [...G['sankaku-seisu']().matchAll(/<tr><th>(\d+)<\/th><td>(\d+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td>/g)].map((m) => m.slice(1).map(Number));
  const want = []; for (let c = 1; c <= 50; c++) for (let a = 1; a < c; a++) for (let b = a; b < c; b++) if (a * a + b * b === c * c && ![2, 3, 5, 7].some((p) => a % p === 0 && b % p === 0)) want.push([a, b, c, (a * b) / 2]);
  assert.deepEqual(rows, want); assert.match(G['suretsu-ruijo'](), /<th>10<\/th><td>1,024<\/td><td>59,049<\/td><td>9,765,625<\/td>/);
});

test('文字数の表：1時間を超える読み上げの時間は、分を四捨五入する（20,000字 ÷ 300字 ＝ 66分40秒）', () => {
  assert.match(G['mojisu-table'](), /20,000字.*約1時間7分/s);
});

test('大さじ・カップの表：カップの列は正確な値（60mlは1/3ではなく0.3）', () => {
  const t = G['ryori-spoon']();
  const cup = (ml) => t.match(new RegExp(`>${ml}ml<.*?</tr>`, 's'))[0].match(/<td>([^<]*)<\/td><\/tr>/)[1];
  assert.deepEqual([50, 60, 75, 100, 150, 180, 200].map(cup), ['1/4', '0.3', '0.375', '1/2', '3/4', '0.9', '1']);
});
