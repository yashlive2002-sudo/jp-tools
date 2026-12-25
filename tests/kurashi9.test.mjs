import test from 'node:test';
import assert from 'node:assert/strict';
import { kyufu, jitan, LIMITS } from '../assets/js/lib/jitan.js';
import { fromKcal, fromGrams, GROUPS } from '../assets/js/lib/pfc.js';
import { ratio, resize, need, dpiOn } from '../assets/js/lib/aspect.js';
import { count, seconds, chars, ms } from '../assets/js/lib/speech.js';

test('育児時短就業給付金：厚労省の冊子の計算例と支給率早見表', () => {
  assert.equal(kyufu(300000, 200000).pay, 20000);
  const b = kyufu(300000, 280000); assert.equal(b.rate, 643); assert.equal(b.pay, 18004);
  const c = kyufu(496200, 445000); assert.equal(c.pay, 39121); assert.ok(c.capped);
  const table = { 9950: 45, 9900: 91, 9850: 137, 9800: 184, 9750: 231, 9700: 278, 9650: 326, 9600: 375, 9550: 424, 9500: 474, 9450: 524, 9400: 574, 9350: 626, 9300: 677, 9250: 730, 9200: 783, 9150: 836, 9100: 890, 9050: 945, 9000: 1000 };
  // 45・91 は支給額が最低限度額以下になりやすいので、賃金月額40万円で確かめる
  for (const [x, rate] of Object.entries(table)) { const r = kyufu(400000, Number(x) * 40); if (r.pay) assert.equal(r.rate, rate, x); else assert.ok((x * 40 * rate) / 10000 <= LIMITS.min); }
});

test('時短：もらえない場合、上限・下限、給料の計算', () => {
  assert.equal(kyufu(300000, 300000).pay, 0); assert.equal(kyufu(700000, 490000).pay, 0); assert.equal(kyufu(700000, 500000).pay, 0);
  assert.equal(kyufu(700000, 400000).base, 496200); assert.equal(kyufu(700000, 400000).pay, 40000);
  assert.equal(kyufu(50000, 25620).pay, 0); assert.equal(kyufu(50000, 25630).pay, 2563); // 2,562円以下は支給なし
  for (let now = 1000; now < 484121; now += 777) { const r = kyufu(400000, now); assert.ok(now + r.pay <= Math.max(400000, now) + 40, String(now)); }
  const r = jitan({ basic: 280000, fixed: 20000, from: 8, to: 6 });
  assert.equal(r.before, 300000); assert.equal(r.now, 230000); assert.equal(r.kyufu.pay, 23000);
  assert.throws(() => jitan({ basic: 280000, from: 6, to: 6 })); assert.throws(() => jitan({ basic: 0, from: 8, to: 6 }));
});

test('PFC：グラムと割合、目標量の範囲', () => {
  const r = fromKcal({ kcal: 2000, p: 15, f: 25 });
  assert.deepEqual(r.map((x) => Math.round(x.g * 10) / 10), [75, 55.6, 300]);
  assert.deepEqual(r.map((x) => x.judge), ['ok', 'ok', 'ok']); assert.equal(r[2].pct, 60);
  assert.equal(fromKcal({ kcal: 2000, p: 14, f: 25, group: 'a65' })[0].judge, 'low');
  assert.throws(() => fromKcal({ kcal: 2000, p: 60, f: 50 }));
  const g = fromGrams({ p: 80, f: 80, c: 200 }); assert.equal(g.kcal, 1840); assert.deepEqual(g.rows.map((x) => x.judge), ['ok', 'high', 'low']);
  assert.throws(() => fromGrams({ p: 0, f: 0, c: 0 }));
  assert.deepEqual(Object.values(GROUPS).map((x) => x.p[0]), [13, 13, 13, 13, 14, 15, 13, 15]);
});

test('縦横比：約分、近い比、印刷の画素数', () => {
  let r = ratio(1920, 1080); assert.equal(`${r.w}:${r.h}`, '16:9'); assert.ok(r.near.exact);
  r = ratio(1366, 768); assert.equal(`${r.w}:${r.h}`, '683:384'); assert.equal(r.near.name, '16:9'); assert.ok(!r.near.exact);
  r = ratio(8.9, 12.7); assert.equal(`${r.w}:${r.h}`, '89:127'); assert.equal(ratio(1000, 300).near, null);
  assert.equal(resize({ rw: 16, rh: 9, w: 1280 }).h, 720); assert.equal(resize({ rw: 16, rh: 9, h: 1080 }).w, 1920);
  assert.deepEqual([need('l', 300).short, need('l', 300).long], [1052, 1500]); assert.equal(need('a4', 300).long, 3508);
  assert.ok(dpiOn('a4', need('a4', 300).long, need('a4', 300).short) >= 300);
  assert.throws(() => ratio(0, 1)); assert.throws(() => need('l', 1));
});

test('原稿の時間：文字数、秒、逆算', () => {
  assert.equal(count('あい う\nえ。'), 5); assert.equal(count('👨‍👩‍👧が'), 2);
  assert.equal(seconds(900, 300), 180); assert.equal(seconds(100, 300, 10), 30); assert.equal(chars(180, 300), 900); assert.equal(chars(60, 300, 10), 250);
  assert.equal(ms(0), '0秒'); assert.equal(ms(3600), '1時間'); assert.equal(ms(3725), '1時間2分5秒'); assert.equal(ms(180), '3分');
  assert.throws(() => chars(60, 300, 60)); assert.throws(() => seconds(1, 0));
});
