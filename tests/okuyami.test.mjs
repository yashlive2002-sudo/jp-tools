import test from 'node:test';
import assert from 'node:assert/strict';
import { okuyami, monthsEnd, nextOpen } from '../assets/js/lib/okuyami.js';
const D = (s) => Date.parse(s), iso = (t) => new Date(t).toISOString().slice(0, 10), at = (o, k) => { const x = okuyami(o).find((y) => y.key === k); return x && iso(x.date); };

test('国税庁の例：1月6日 → 10か月以内は11月6日', () => { assert.equal(iso(monthsEnd(D('2027-01-06'), 10)), '2027-11-06'); });
test('月末の数え方（翌日から数える）', () => {
  for (const [a, n, b] of [['2026-12-31', 3, '2027-03-31'], ['2026-11-30', 3, '2027-02-28'], ['2026-11-29', 3, '2027-02-28'], ['2027-02-28', 3, '2027-05-31'], ['2026-08-31', 6, '2027-02-28'], ['2026-06-30', 4, '2026-10-31'], ['2028-02-29', 24, '2030-02-28'], ['2026-12-27', 60, '2031-12-27']]) assert.equal(iso(monthsEnd(D(a), n)), b, `${a} ${n}`);
});
test('1日ずつ進めて数えた結果と一致する', () => {
  let c = 0; for (let t = D('2026-01-01'); t < D('2030-01-01'); t += 864e5) for (const n of [3, 4, 10, 24, 36, 60]) {
    // 起算日（翌日）の n か月後の同じ日の前日。同じ日がなければ月末
    const s = new Date(t + 864e5), ym = s.getUTCFullYear() * 12 + s.getUTCMonth() + n; let x = t, same = null, last = null;
    for (x = Date.UTC(Math.floor(ym / 12), ym % 12, 1); new Date(x).getUTCMonth() === ym % 12; x += 864e5) { last = x; if (new Date(x).getUTCDate() === s.getUTCDate()) same = x; }
    assert.equal(monthsEnd(t, n), same === null ? last : same - 864e5); c += 1;
  } assert.equal(c, 8766);
});
test('死亡届は知った日を1日目として7日目。閉庁日は次の平日', () => {
  assert.equal(at({ died: D('2027-01-08') }, 'todoke'), '2027-01-14');
  const r = okuyami({ died: D('2026-12-27') })[0]; assert.deepEqual([r.key, iso(r.date), iso(r.moved)], ['todoke', '2027-01-02', '2027-01-04']);
  assert.equal(iso(nextOpen(D('2027-01-09'))), '2027-01-12'); // 土→日→成人の日→火
});
test('青色申告の引き継ぎ（国税庁 No.2070 の区分）', () => {
  const f = (d) => at({ died: D(d), work: true, blue: true }, 'ao');
  assert.deepEqual([f('2027-01-10'), f('2027-08-31'), f('2027-09-01'), f('2027-10-31'), f('2027-11-01'), f('2027-12-31')], ['2027-05-10', '2027-12-31', '2027-12-31', '2027-12-31', '2028-02-15', '2028-02-15']);
});
test('条件で出し分ける・早い順', () => {
  const o = { died: D('2027-03-10') }, keys = (x) => okuyami({ ...o, ...x }).map((y) => y.key);
  assert.ok(keys({ hoken: 'kaisha' }).includes('maiso') && !keys({ hoken: 'kaisha' }).includes('sosai')); assert.ok(keys({ hoken: 'kouki' }).includes('sosai'));
  assert.ok(!keys({ pension: true }).includes('ichijikin') && keys({ pension: true }).includes('mishikyu')); assert.ok(!keys({}).includes('jun') && !keys({}).includes('touki') && !keys({ blue: true }).includes('ao'));
  const d = okuyami({ ...o, pension: true, work: true, blue: true, house: true }).map((x) => x.date); assert.deepEqual(d, [...d].sort((a, b) => a - b));
  for (const x of [{ died: NaN }, { hoken: 'x' }, { died: D('1999-01-01') }]) assert.throws(() => okuyami({ ...o, ...x }));
});

test('青色申告の申請が年末年始に当たるときは、次の平日も出す', () => {
  const x = okuyami({ died: D('2027-10-20'), work: true, blue: true }).find((y) => y.key === 'ao');
  assert.deepEqual([iso(x.date), iso(x.moved)], ['2027-12-31', '2028-01-04']);
});
