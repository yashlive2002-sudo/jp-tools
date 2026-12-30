import test from 'node:test';
import assert from 'node:assert/strict';
import { card, cards, drawOrder, LINES, bingoAt, simulate, SPEED } from '../assets/js/lib/bingo.js';
import { hyotei, gaihyo, needed, gpa, round10 } from '../assets/js/lib/seiseki.js';
import { byTimes, byPercent, byParts, ml } from '../assets/js/lib/kishaku.js';
import { hikazeiLimit } from '../assets/js/lib/juminzei.js';
import { JUMINZEI_LIMIT } from '../assets/js/lib/kabe.js';

const lcg = (seed) => { let s = seed; return (n) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); }; };

test('住民税の非課税の年収が、2つのページで同じ', () => assert.equal(hikazeiLimit(0), JUMINZEI_LIMIT));

test('ビンゴ：列ごとの範囲、重なりなし、まん中は FREE', () => {
  const rand = lcg(3), list = cards(200, rand);
  assert.equal(new Set(list.map(String)).size, 200);
  for (const c of list) {
    assert.equal(c[2][2], 0); assert.equal(new Set(c.flat()).size, 25);
    c.forEach((row) => row.forEach((n, k) => assert.ok(n === 0 || (n > k * 15 && n <= k * 15 + 15))));
  }
  assert.deepEqual([...drawOrder(rand)].sort((a, b) => a - b), Array.from({ length: 75 }, (_, i) => i + 1));
  assert.equal(LINES.length, 12); assert.throws(() => cards(0), /1〜200/);
});
test('ビンゴ：1枚がk個目までにビンゴになる確率が、数えあげの式と合う', () => {
  const free = '2,2', C = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
  const exact = (k) => { let p = 0; for (let m = 1; m < 4096; m++) { const s = new Set(); let b = 0; LINES.forEach((l, i) => { if (m >> i & 1) { b++; l.forEach((x) => s.add(x.join())); } }); s.delete(free); p += (b % 2 ? 1 : -1) * C(75 - s.size, k - s.size) / C(75, k); } return p; };
  const rand = lcg(11), at = Array.from({ length: 20000 }, () => { const p = [0]; drawOrder(rand).forEach((n, i) => { p[n] = i + 1; }); return bingoAt(card(rand), p); });
  for (const k of [20, 30, 41, 50]) assert.ok(Math.abs(at.filter((x) => x <= k).length / 20000 - exact(k)) < 0.012, `${k}: ${exact(k)}`);
  assert.ok(Math.min(...at) >= 4);
});

test('ビンゴ：早見表の値が、ためし直した結果と2個以内で合う', () => {
  for (const [people, ...want] of SPEED.slice(0, 4)) simulate(people, 300, lcg(people + 5)).forEach((x, i) => assert.ok(Math.abs(x - want[i]) <= 2, `${people}人 ${x} ${want[i]}`));
});

test('評定平均：四捨五入と、目標に必要な合計', () => {
  assert.deepEqual(hyotei({ 5: 10, 4: 15, 3: 5 }), { n: 30, sum: 125, mean: 125 / 30, shown: 4.2 });
  assert.equal(round10(85, 20), 43); // 4.25 → 4.3
  assert.equal(round10(17, 4), 43); assert.equal(round10(424, 100), 42);
  for (let n = 1; n < 25; n++) for (const sum of [n, 3 * n, 4 * n + 1, 5 * n].filter((s) => s <= 5 * n)) for (const rest of [1, 7, 12]) for (const t of [2.5, 3.5, 4, 4.3, 5]) {
    const r = needed({ n, sum }, rest, t); let k = 0; while (round10(sum + k, n + rest) < Math.round(t * 10)) k++;
    assert.equal(r.need, k); assert.equal(r.status, k > 5 * rest ? 'impossible' : k <= rest ? 'sure' : 'ok');
  }
  assert.throws(() => hyotei({}), /1つ以上/); assert.throws(() => hyotei({ 5: 1.5 }), /整数/); assert.throws(() => needed({ n: 1, sum: 5 }, 3, 4.25), /小数第1位/);
});
test('GPA：単位数をかけた平均', () => {
  assert.deepEqual(gpa([{ point: 4, credit: 20 }, { point: 3, credit: 30 }, { point: 0, credit: 2 }]), { credits: 52, points: 170, gpa: 3.27 });
  assert.equal(gpa([{ point: 3, credit: 199 }, { point: 4, credit: 1 }]).gpa, 3.01); // 3.005
  assert.throws(() => gpa([{ point: 4, credit: 0 }]), /単位数/);
});

test('希釈：倍率・濃度・割合', () => {
  assert.deepEqual(byTimes({ amount: 1000, times: 500 }), { total: 1000, stock: 2, water: 998, times: 500 });
  assert.deepEqual(byTimes({ amount: 50, times: 3, base: 'stock' }), { total: 150, stock: 50, water: 100, times: 3 });
  const p = byPercent({ amount: 1000, from: 5, to: 0.05 }); assert.ok(Math.abs(p.stock - 10) < 1e-9 && Math.abs(p.water - 990) < 1e-9);
  assert.equal(byParts({ amount: 400, parts: 3 }).stock, 100);
  assert.throws(() => byPercent({ amount: 1, from: 5, to: 6 }), /濃くはなりません/); assert.throws(() => byTimes({ amount: 1, times: 0.5 }), /1以上/); assert.throws(() => byTimes({ amount: 0, times: 2 }), /0より大きい/);
  assert.equal(ml(0.333), '0.33ml'); assert.equal(ml(12.34), '12.3ml'); assert.equal(ml(1998), '1,998ml（1.998L）');
});

test('学習成績概評の境目（文部科学省の実施要項の区分）', () => {
  assert.deepEqual([5, 4.3, 4.2, 3.5, 3.4, 2.7, 2.6, 1.9, 1.8, 1].map(gaihyo), ['A', 'A', 'B', 'B', 'C', 'C', 'D', 'D', 'E', 'E']);
});
