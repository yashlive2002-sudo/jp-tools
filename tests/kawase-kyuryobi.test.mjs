import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exchange, compare, move } from '../assets/js/lib/kawase.js';
import { payday, period, schedule, dayIn } from '../assets/js/lib/kyuryobi.js';
const iso = (t) => new Date(t).toISOString().slice(0, 10);

test('両替: 手数料はレートに足す・引く', () => {
  assert.deepEqual(exchange({ to: 'foreign', amount: 153000, rate: 150, fee: 3 }), { get: 1000, real: 153, loss: 3000 });
  assert.deepEqual(exchange({ to: 'yen', amount: 1000, rate: 150, fee: 3 }), { get: 147000, real: 147, loss: 3000 });
  assert.equal(exchange({ to: 'foreign', amount: 10000, rate: 10, unit: 100 }).get, 100000);
  assert.equal(exchange({ to: 'foreign', amount: 15500, rate: 150, flat: 500 }).get, 100);
  assert.throws(() => exchange({ to: 'yen', amount: 100, rate: 150, fee: 150 }));
  assert.throws(() => exchange({ to: 'foreign', amount: 0, rate: 150 }));
  assert.throws(() => exchange({ to: 'foreign', amount: 100, rate: NaN }));
  assert.throws(() => exchange({ to: 'foreign', amount: 100, rate: 150, flat: 100 }));
});
test('カードと現金: 3%は1ドル150円なら4.5円の手数料と同じ', () => {
  const r = compare({ foreign: 100, rate: 150, pct: 3, fee: 4.5 });
  assert.equal(r.even, 4.5); assert.equal(r.card, r.cash); assert.equal(r.card, 15450);
});
test('円安・円高', () => {
  assert.equal(move({ foreign: 500, before: 150, after: 160 }).diff, 5000);
  assert.equal(move({ foreign: 500, before: 150, after: 140 }).weak, false);
});
test('給料日: 土日・祝日・年末年始をよける', () => {
  assert.equal(iso(payday(2027, 4, 25).date), '2027-04-23'); // 日曜
  assert.equal(iso(payday(2027, 4, 25, 'after').date), '2027-04-26');
  assert.equal(iso(payday(2027, 4, 25, 'none').date), '2027-04-25');
  assert.equal(iso(payday(2026, 12, 31).date), '2026-12-30'); // 銀行の休み
  assert.equal(iso(payday(2027, 1, 1, 'after').date), '2027-01-04');
  assert.equal(iso(payday(2027, 5, 5).date), '2027-04-30'); // 連休をまたぐ
  assert.equal(iso(dayIn(2027, 2, 31)), '2027-02-28');
  assert.throws(() => payday(2027, 1, 0));
});
test('締め日: 対象の期間', () => {
  const p = (...a) => { const r = period(...a); return [iso(r.from), iso(r.to)]; };
  assert.deepEqual(p(2027, 5, 31, 1), ['2027-04-01', '2027-04-30']);
  assert.deepEqual(p(2027, 1, 15, 0), ['2026-12-16', '2027-01-15']);
  assert.deepEqual(p(2027, 1, 31, 2), ['2026-11-01', '2026-11-30']);
  assert.deepEqual(p(2027, 3, 31, 1), ['2027-02-01', '2027-02-28']);
});
test('一覧: 今日の後の分だけ、祝日のある年まで', () => {
  const l = schedule({ from: Date.UTC(2026, 11, 26), until: Date.UTC(2027, 11, 31), day: 25, shift: 'before' });
  assert.equal(l.length, 12); assert.equal(iso(l[0].date), '2027-01-25');
  const n = schedule({ from: Date.UTC(2027, 0, 1), until: Date.UTC(2027, 11, 31), day: 15, shift: 'before', months: [2, 4, 6, 8, 10, 12] });
  assert.deepEqual(n.map((x) => iso(x.date)), ['2027-02-15', '2027-04-15', '2027-06-15', '2027-08-13', '2027-10-15', '2027-12-15']);
});

test('月末払いが休日で翌月にずれ込んだときも、次の支払日に出す（毎日の総当たり）', () => {
  assert.equal(schedule({ from: Date.UTC(2026, 10, 1), until: Date.UTC(2027, 11, 31), day: 31, shift: 'after', n: 1 })[0].date, Date.UTC(2026, 10, 2));
  assert.equal(schedule({ from: Date.UTC(2027, 0, 1), until: Date.UTC(2027, 11, 31), day: 31, shift: 'after', n: 1 })[0].date, Date.UTC(2027, 0, 4));
  for (const shift of ['before', 'after', 'none']) for (const day of [1, 5, 25, 28, 30, 31]) {
    const all = []; for (let i = 0; i < 26; i++) all.push(payday(2025 + Math.floor((i + 11) / 12), ((i + 11) % 12) + 1, day, shift).date);
    for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2027, 10, 30); t += 864e5) assert.equal(schedule({ from: t, until: Date.UTC(2027, 11, 31), day, shift, n: 1 })[0].date, all.find((x) => x >= t), `${shift} ${day} ${new Date(t).toISOString()}`);
  }
});
test('給料日: 2027年1月と年末年始（ページの本文の日付）', () => {
  assert.equal(iso(payday(2027, 1, 10).date), '2027-01-08');
  assert.equal(iso(payday(2027, 1, 10, 'after').date), '2027-01-12');
  for (const d of [15, 20, 25]) assert.equal(payday(2027, 1, d).moved, false);
  for (const d of [1, 2, 3]) {
    assert.equal(iso(payday(2027, 1, d).date), '2026-12-30');
    assert.equal(iso(payday(2027, 1, d, 'after').date), '2027-01-04');
  }
  assert.equal(iso(payday(2027, 12, 31).date), '2027-12-30');
});
