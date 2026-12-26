import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nenkinTedori } from '../assets/js/lib/nenkintedori.js';
import { nenkinTax } from '../assets/js/lib/shotokuzei.js';
import { hikazei } from '../assets/js/lib/hikazei.js';
import { juminzei } from '../assets/js/lib/nenshu.js';

test('1人・200万円・65〜74歳・中野区：部品の合計と一致する', () => {
  const r = nenkinTedori({ pension: 2000000 }), p = r.people[0];
  assert.equal(p.kaigo, 82800);
  const t = nenkinTax({ income: 2000000, shakai: p.kaigo + p.iryo }); assert.deepEqual([p.tax, p.jumin], [t.tax, t.jumin]);
  assert.equal(r.net, 2000000 - p.kaigo - p.iryo - p.tax - p.jumin);
});
test('内訳を足すと年金に戻る。どの額でも手取りは0〜年金の間', () => {
  for (const city of ['nakano', 'nishinomiya']) for (const age of ['young', 'old']) for (let v = 300000; v <= 6000000; v += 130000) for (const spouse of [null, 0, 780000, 1700000, 1800000, v]) {
    const r = nenkinTedori({ pension: v, spouse, age, city });
    assert.equal(r.kaigo + r.iryo + r.tax + r.jumin + r.net, r.pension); assert.ok(r.net > 0 && r.net < r.pension);
  }
});
test('夫婦を入れ替えても、税金と介護保険料の合計は変わらない（75歳以上）', () => {
  const a = nenkinTedori({ pension: 2500000, spouse: 800000, age: 'old' }), b = nenkinTedori({ pension: 800000, spouse: 2500000, age: 'old' });
  assert.deepEqual([a.kaigo, a.iryo, a.tax, a.jumin, a.net], [b.kaigo, b.iryo, b.tax, b.jumin, b.net]);
});
test('住民税がかからない境目は、非課税世帯の判定・介護保険料と同じ（1人155万円、夫婦211万円）', () => {
  for (const [v, spouse, free] of [[1550000, null, true], [1550001, null, false], [2110000, 800000, true], [2110001, 800000, false]]) {
    const p = nenkinTedori({ pension: v, spouse, age: 'old' }).people[0];
    const h = hikazei({ cls: 1, members: [{ age: 'senior', pension: v, people: spouse === null ? 0 : 1 }] }).list[0].state;
    assert.equal(h === 'free', free); assert.equal(p.stage < 6, free); if (free) assert.equal(p.jumin, 0);
  }
});
test('配偶者特別控除：配偶者の所得62万円を境に、控除が急になくならない', () => {
  const a = nenkinTax({ income: 3500000, spouse: true }), b = nenkinTax({ income: 3500000, spouse: { tokubetsu: 620001 } }), c = nenkinTax({ income: 3500000 });
  assert.equal(a.tax, b.tax); assert.ok(b.jumin - a.jumin <= 2600 && b.jumin < c.jumin); assert.equal(nenkinTax({ income: 3500000, spouse: { tokubetsu: 1400000 } }).tax, c.tax);
});
