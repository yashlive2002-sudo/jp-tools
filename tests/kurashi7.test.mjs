import test from 'node:test';
import assert from 'node:assert/strict';
import { monthGrid, weekdayByYear, renkyu, bridge, md } from '../assets/js/lib/calendar.js';
import { discounted, compare, stack } from '../assets/js/lib/tanka.js';
import { parseTime, clock, bedtime, waketime, slept, judge, longest } from '../assets/js/lib/suimin.js';
import { ribo, bunkatsu } from '../assets/js/lib/ribo.js';

test('カレンダー：週の並び、祝日、うるう年', () => {
  const g = monthGrid(2027, 2); // 2027年2月1日は月曜、28日で日曜
  assert.equal(g.length, 5);
  assert.equal(g[0][0], null); assert.equal(g[0][1].day, 1);
  assert.equal(g.flat().find((c) => c?.day === 11).holiday, '建国記念の日');
  const m = monthGrid(2027, 2, true);
  assert.equal(m.length, 4); assert.equal(m[0][0].day, 1); assert.equal(m[3][6].day, 28);
  for (const [y, len] of [[2024, 29], [2027, 28], [1900, 28], [2000, 29], [2100, 28]]) assert.equal(monthGrid(y, 2).flat().filter(Boolean).length, len);
  assert.throws(() => monthGrid(1899, 1)); assert.throws(() => monthGrid(2027, 13));
  assert.deepEqual(weekdayByYear(2, 29, 2025, 3).map((x) => x.year), [2028, 2032, 2036]);
  assert.equal(weekdayByYear(12, 25, 2026, 1)[0].weekday, '金');
  assert.throws(() => weekdayByYear(2, 30, 2026, 1));
});

test('連休：2027年の3日以上の連休と、1日休むとつながる日', () => {
  assert.deepEqual(renkyu(2027).map((r) => [md(r.from), md(r.to), r.days]), [
    ['1月1日（金）', '1月3日（日）', 3], ['1月9日（土）', '1月11日（月）', 3], ['3月20日（土）', '3月22日（月）', 3],
    ['5月1日（土）', '5月5日（水）', 5], ['7月17日（土）', '7月19日（月）', 3], ['9月18日（土）', '9月20日（月）', 3], ['10月9日（土）', '10月11日（月）', 3],
  ]);
  const b = bridge(2027).map((r) => [md(r.day), r.days]);
  assert.ok(b.some(([d, n]) => d === '4月30日（金）' && n === 7));
  assert.ok(b.every(([, n]) => n >= 4));
  assert.throws(() => renkyu(2028));
});

test('単価：割引、順位、同じ値段', () => {
  assert.equal(discounted(1980, 30), 1386);
  assert.equal(discounted(1000, 30, 200), 500);
  assert.throws(() => discounted(100, 0, 100)); assert.throws(() => discounted(100, 100));
  const r = compare([{ price: 398, amount: 500 }, { price: 298, amount: 350 }, { price: 796, amount: 500, count: 2 }]);
  assert.deepEqual(r.map((x) => x.rank), [1, 3, 1]);
  assert.ok(r[0].best && r[2].best && !r[1].best);
  assert.equal(r[1].more.toFixed(1), '7.0');
  assert.throws(() => compare([{ price: 1, amount: 1 }]));
  const s = stack(10000, [30, 20]);
  assert.equal(s.pay, 5600); assert.equal(s.total.toFixed(1), '44.0'); assert.equal(s.plain, 50);
});

test('睡眠：日をまたぐ逆算と目安', () => {
  assert.equal(clock(bedtime(parseTime('06:30'), 7.5, 15)), '22:45');
  assert.equal(clock(waketime(parseTime('23:30'), 7, 30)), '7:00');
  assert.deepEqual(slept(parseTime('23:00'), parseTime('06:30'), 20, 10), { inBed: 450, sleep: 420 });
  assert.throws(() => slept(0, 0)); assert.throws(() => slept(0, 30, 30)); assert.throws(() => parseTime(''));
  assert.deepEqual([5.9, 6, 8, 8.1].map((h) => judge(h, 'adult')), ['short', 'ok', 'ok', 'long']);
  assert.equal(judge(8.5, 'child'), 'short');
  // 高齢者は、寝床にいる時間（眠る時間＋寝つくまで）が8時間未満
  assert.equal(longest('senior', 15), 7.5); assert.equal(longest('senior', 0), 7.5); assert.equal(longest('senior', 30), 7);
  assert.equal(longest('adult', 30), 8);
});

test('リボ・分割：手数料、完済までの回数、減らない場合', () => {
  const g = ribo({ balance: 100000, rate: 15, pay: 10000 }); // 1,250＋1,125＋…＋125＝6,875
  assert.equal(g.months, 10); assert.equal(g.interest, 6875); assert.equal(g.total, 106875);
  const r = ribo({ balance: 300000, rate: 15, pay: 5000, method: 'ganri' });
  assert.equal(r.rows[0].fee, 3750); assert.equal(r.rows.at(-1).balance, 0);
  assert.equal(r.total, 300000 + r.interest);
  assert.throws(() => ribo({ balance: 400000, rate: 15, pay: 5000, method: 'ganri' }), /減りません/);
  assert.equal(ribo({ balance: 100000, rate: 0, pay: 30000 }).months, 4);
  const b = bunkatsu({ balance: 120000, rate: 0, times: 12 });
  assert.equal(b.monthly, 10000); assert.equal(b.interest, 0);
  const c = bunkatsu({ balance: 100000, rate: 15, times: 10 });
  assert.equal(c.total, 100000 + c.interest); assert.ok(c.interest > 6875 && c.interest < 7100);
});
