import test from 'node:test';
import assert from 'node:assert/strict';
import { incomeTax, fromShotoku, kiso, nenkinShotoku, nenkinTax } from '../assets/js/lib/shotokuzei.js';
import { shotokuzei as nenshuTax, kisoKojo } from '../assets/js/lib/nenshu.js';
import { risoku } from '../assets/js/lib/risoku.js';
import { shape, SHAPES } from '../assets/js/lib/zukei.js';
import { fourth, simplify, share, real, onMap, scaleOf } from '../assets/js/lib/hi.js';
import { clock, clockCs, duration, until } from '../assets/js/lib/timer.js';
import { secureInt, parseNames, shuffle, pick, teams, numbers } from '../assets/js/lib/kuji.js';
import { encode, capacity, svg, wifi, wifiNotes } from '../assets/js/lib/qr.js';

test('所得税：国税庁 No.2260 の例と、段の境目', () => {
  assert.deepEqual(incomeTax(7000000), { kazei: 7000000, rate: 23, base: 974000, fukko: 20454, total: 994400 });
  for (const k of [1949000, 1950000, 3299000, 3300000, 6949000, 6950000, 8999000, 9000000, 17999000, 18000000, 39999000]) assert.equal(incomeTax(k).total, nenshuTax(k), String(k));
  assert.equal(incomeTax(40000000).base, 13204000); assert.equal(incomeTax(39999999).kazei, 39999000);
  for (const s of [4890000, 4890001, 6550000, 6550001, 23500000]) assert.equal(kiso(s), kisoKojo(s));
  assert.deepEqual([24000000, 24000001, 25000000, 25000001].map(kiso), [480000, 320000, 160000, 0]);
  assert.equal(fromShotoku(5000000, 1000000).kazei, 3330000); assert.equal(fromShotoku(1000000, 0).total, 0);
});
test('年金の税金：国税庁 No.1600 の例と、区分の境目', () => {
  assert.equal(nenkinShotoku(3500000, true), 2350000);
  for (const s of [true, false]) for (const b of [1300000, 3300000, 4100000, 7700000, 10000000]) assert.ok(Math.abs(nenkinShotoku(b, s) - nenkinShotoku(b - 1, s)) <= 1, `${b}`);
  assert.equal(nenkinShotoku(1100000, true), 0); assert.equal(nenkinShotoku(600000, false), 0); assert.equal(nenkinShotoku(1300000, false), 700000);
  const a = nenkinTax({ income: 1550000 }); assert.equal(a.tax + a.jumin, 0); assert.equal(a.net, 1550000);
  const r = nenkinTax({ income: 2400000, shakai: 160000 }); assert.equal(r.shotoku, 1300000); assert.equal(r.kazei, 100000); assert.equal(r.tax, 5100); assert.ok(r.jumin > 60000 && r.jumin < 80000);
});

test('預金の利息：税引き後', () => {
  assert.deepEqual(risoku({ principal: 1000000, rate: 1, months: 12 }), { interest: 10000, tax: { shotoku: 1531, chiho: 500, total: 2031 }, net: 7969, total: 1007969 });
  assert.equal(risoku({ principal: 1000000, rate: 1, months: 36, type: 'half' }).interest, Math.floor(1e6 * (1.005 ** 6 - 1))); assert.equal(risoku({ principal: 1000000, rate: 1, months: 6, type: 'year' }).interest, 5000);
  assert.equal(risoku({ principal: 1000000, rate: 0.3, months: 12 }).interest, 3000);
});
test('面積・体積', () => {
  const v = (k, a, u) => shape(k, a, u).value, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`);
  near(v('rect', [3, 4]), 12); near(v('tri', [3, 4]), 6); near(v('tri3', [3, 4, 5]), 6); near(v('circle', [10]), 314.15926536); near(v('trap', [2, 4, 3]), 9); near(v('sector', [10, 90]), 78.539816340); near(v('rect', [1, 2], 'm'), 20000);
  near(v('box', [10, 10, 10]), 1000); near(v('cylinder', [1, 2]), 6.2831853072); near(v('cone', [1, 3]), Math.PI); near(v('pyramid', [3, 4, 5]), 20); near(v('sphere', [3]), 113.09733553); near(v('sector', [1, 180], 'm'), 15707.963268);
  assert.throws(() => v('tri3', [1, 2, 3])); assert.throws(() => v('sector', [1, 361])); assert.throws(() => v('circle', [0]));
  for (const [k, d] of Object.entries(SHAPES)) assert.ok(d[3].length === d[1].length, k);
});
test('比・縮尺', () => {
  assert.equal(fourth(2, 3, 10), 15); assert.deepEqual(simplify([12, 18]), [2n, 3n]); assert.deepEqual(simplify([0.5, 1.25, 2]), [2n, 5n, 8n]); assert.deepEqual(simplify([1920, 1080]), [16n, 9n]);
  assert.deepEqual(share(1000, [2, 3]), [400, 600]); assert.equal(real(4, 25000), 100000); assert.equal(onMap(100000, 25000), 4); assert.equal(scaleOf(2, 100000), 50000);
  assert.throws(() => simplify([1])); assert.throws(() => simplify([1, 0])); assert.throws(() => simplify([1, 0.0000001]));
});
test('タイマー', () => {
  assert.equal(clock(0), '00:00'); assert.equal(clock(59001, true), '01:00'); assert.equal(clock(59999), '00:59'); assert.equal(clock(3723000), '1:02:03'); assert.equal(clockCs(61239), '01:01.23');
  assert.equal(duration(0, 3, 0), 180000); assert.throws(() => duration(0, 0, 0)); assert.throws(() => duration(100, 0, 0));
  assert.deepEqual(until(90061000, 0), { past: false, days: 1, hours: 1, minutes: 1, seconds: 1, total: 90061 }); assert.equal(until(0, 5000).past, true);
});
test('抽選・乱数', () => {
  const zero = () => 0, names = parseNames('佐藤\n鈴木、 田中\n\n高橋');
  assert.deepEqual(names, ['佐藤', '鈴木', '田中', '高橋']); assert.deepEqual([...shuffle(names)].sort(), [...names].sort()); assert.equal(pick(names, 2, zero).length, 2);
  assert.deepEqual(teams([1, 2, 3, 4, 5, 6, 7], 3).map((t) => t.length), [3, 2, 2]); assert.throws(() => pick(names, 5)); assert.throws(() => parseNames('一人'));
  const u = numbers({ min: 1, max: 43, count: 6 }); assert.equal(new Set(u).size, 6); assert.ok(u.every((x) => x >= 1 && x <= 43));
  assert.equal(new Set(numbers({ min: 0, max: 1e6, count: 1000 })).size, 1000); assert.throws(() => numbers({ min: 1, max: 3, count: 4 })); assert.equal(numbers({ min: 1, max: 6, count: 10, unique: false }).length, 10);
  const c = [0, 0, 0]; for (let i = 0; i < 6000; i++) c[secureInt(3)]++; assert.ok(c.every((x) => x > 1700 && x < 2300), String(c));
});
test('QRコード：型番・大きさ・決まった位置の模様（読み取りは、開発時に別のライブラリで型番1〜20・全レベルを確認済み）', () => {
  const q = encode('https://example.com/', 'M'); assert.equal(q.version, 2); assert.equal(q.size, 25);
  for (const [r, c] of [[0, 0], [0, 18], [18, 0]]) assert.equal(q.modules[r].slice(c, c + 7).join(''), '1111111');
  assert.equal(q.modules[6].slice(8, 17).join(''), '101010101'); assert.equal(q.modules[17][8], 1);
  assert.equal(capacity(1, 'L'), 17); assert.equal(capacity(1, 'M'), 14); assert.equal(capacity(10, 'M'), 213); assert.equal(capacity(20, 'H'), 382);
  // 読み取りを確認した時点の模様と同じであること
  let h = 0; for (const x of encode('くらしの計算ツール', 'Q', 3).modules.flat()) h = (h * 31 + x) >>> 0; assert.equal(h, 187623402);
  assert.throws(() => encode('あ'.repeat(300), 'M'), /多すぎます/); assert.throws(() => encode('')); assert.match(svg(q), /^<svg/);
  assert.equal(wifi({ ssid: 'my;wifi', pass: 'a:b' }), 'WIFI:T:WPA;S:my\\;wifi;P:a\\:b;;'); assert.throws(() => wifi({ ssid: 'x', pass: '' }));
});

test('Wi-FiのQR：つながらないかもしれない入力には注意を出す', () => {
  const n = (pass, type = 'WPA', ssid = 'home') => wifiNotes({ ssid, pass, type }).join('');
  assert.equal(n('password123'), ''); assert.equal(n('a'.repeat(8)), ''); assert.equal(n('a'.repeat(63)), ''); assert.equal(n('0'.repeat(64)), '');
  assert.match(n('a'.repeat(7)), /8〜63文字/); assert.match(n('g'.repeat(64)), /8〜63文字/);
  assert.match(n('ｐａｓｓｗｏｒｄ'), /全角/); assert.match(n('password123 '), /空白/); assert.doesNotMatch(n('password123 '), /全角/);
  assert.match(n('　password123'), /空白/); assert.match(n('password123', 'WPA', 'home '), /ネットワーク名/);
  assert.equal(n('abc', 'WEP'), ''); assert.equal(n('ｘ ', 'nopass'), '');
});
