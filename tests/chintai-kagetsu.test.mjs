import test from 'node:test';
import assert from 'node:assert/strict';
import { chintai } from '../assets/js/lib/chintai.js';

// pages/chintai.html の「初期費用は家賃の何か月分？」の文と合っていること
test('chintai: 家賃4万〜12万円の初期費用は、敷礼ありで約5〜5.6か月分、なしで約3〜3.6か月分', () => {
  for (const man of [4, 5, 6, 7, 8, 10, 12]) {
    const t = (n) => chintai({ rent: man * 10000, shiki: n, rei: n, chukai: 1.1, hosho: 50, other: 40000, move: { y: 2027, m: 4, d: 1 }, nextMonth: false }).times;
    assert.ok(t(1) > 4.9 && t(1) <= 5.6, `${man}万 ${t(1)}`);
    assert.ok(t(0) > 2.9 && t(0) <= 3.6, `${man}万 ${t(0)}`);
  }
});
