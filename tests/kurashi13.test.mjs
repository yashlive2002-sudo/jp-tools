import test from 'node:test';
import assert from 'node:assert/strict';
import { nthDay, list, which } from '../assets/js/lib/daiyobi.js';
import { HOLIDAYS } from '../assets/js/lib/holidays.js';
import { chintai, perMonth } from '../assets/js/lib/chintai.js';

test('第○曜日：全部の月を1日ずつ数えた答えと同じ', () => {
  for (let y = 2020; y <= 2045; y++) for (let m = 1; m <= 12; m++) for (let dow = 0; dow < 7; dow++) {
    const days = [];
    for (let d = 1; d <= 31; d++) { const t = new Date(Date.UTC(y, m - 1, d)); if (t.getUTCMonth() === m - 1 && t.getUTCDay() === dow) days.push(d); }
    for (let k = 1; k <= 5; k++) assert.equal(nthDay(y, m, k, dow), days[k - 1] ?? null);
    assert.equal(nthDay(y, m, 'last', dow), days.at(-1));
    days.forEach((d, i) => assert.deepEqual(which(Date.UTC(y, m - 1, d)), { nth: i + 1, dow, last: i === days.length - 1 }));
  }
});
test('第○曜日：祝日の一覧と一致し、年をまたいで続く', () => {
  assert.ok(Object.keys(HOLIDAYS).length > 0);
  const r = list({ year: 2026, month: 11, count: 12, nths: [2, 4], dow: 2 });
  assert.deepEqual([r[0].year, r[0].month, r[2].year, r[2].month, r[11].month], [2026, 11, 2027, 1, 10]);
  assert.deepEqual(r[2].days.map((d) => d.day), [12, 26]);
  const mon = list({ year: 2027, month: 1, count: 12, nths: [2, 3], dow: 1 }).flatMap((x) => x.days.filter((d) => d.holiday).map((d) => `${x.month}/${d.day}${d.holiday}`));
  for (const x of ['1/11成人の日', '7/19海の日', '9/20敬老の日', '10/11スポーツの日']) assert.ok(mon.includes(x), x);
  assert.equal(list({ year: 2027, month: 2, count: 1, nths: [4, 'last'], dow: 1 })[0].days.length, 1); // 2月は第4と最後が同じ
  assert.throws(() => list({ year: 2027, month: 1, nths: [], dow: 1 }), /1つ以上/);
});
test('賃貸の初期費用：内訳・日割り・1か月あたり', () => {
  const base = { rent: 60000, kanri: 3000, shiki: 1, rei: 1, chukai: 1.1, hosho: 50, other: 40000, move: { y: 2027, m: 4, d: 16 } };
  const r = chintai(base);
  assert.deepEqual(r.items, { shiki: 60000, rei: 60000, chukai: 66000, hosho: 31500, daily: 31500, next: 63000, other: 40000 });
  assert.equal(r.total, 352000); assert.equal(r.once, 60000 + 66000 + 31500 + 40000); assert.equal(perMonth(r, 2), 63000 + 197500 / 24);
  assert.equal(chintai({ ...base, move: { y: 2028, m: 2, d: 29 } }).items.daily, Math.floor(63000 / 29));
  assert.equal(chintai({ ...base, move: { y: 2027, m: 4, d: 1 } }).items.daily, 63000); assert.equal(chintai({ ...base, nextMonth: false }).items.next, 0);
  assert.throws(() => chintai({ ...base, rent: 0 }), /家賃/); assert.throws(() => chintai({ ...base, shiki: 13 }), /敷金/); assert.throws(() => chintai({ ...base, move: { y: 2027, m: 2, d: 30 } }), /入居日/);
});
