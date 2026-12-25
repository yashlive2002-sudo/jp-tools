import test from 'node:test';
import assert from 'node:assert/strict';
import { roundRobin, seedOrder, tournament, bracketSvg, roundName, parseTeams } from '../assets/js/lib/taisen.js';
import { assign, fullCycle, touban } from '../assets/js/lib/touban.js';
import { parseISODate } from '../assets/js/lib/dates.js';

const N = (n) => Array.from({ length: n }, (_, i) => `T${i + 1}`);
test('リーグ戦：どの組も1回ずつ当たり、同じ節に2回出ない', () => {
  for (let n = 2; n <= 16; n++) {
    const r = roundRobin(N(n)), seen = new Set();
    assert.equal(r.length, n % 2 ? n : n - 1);
    for (const { games, rest } of r) {
      const all = games.flat().concat(rest ?? []); assert.deepEqual([...all].sort(), N(n).sort());
      for (const g of games) { const k = [...g].sort().join(); assert.ok(!seen.has(k)); seen.add(k); }
    }
    assert.equal(seen.size, n * (n - 1) / 2);
    if (n % 2) assert.equal(new Set(r.map((x) => x.rest)).size, n); // 休みも1回ずつ
  }
});
test('トーナメント：試合数、強い順の配置、不戦勝', () => {
  assert.deepEqual(seedOrder(8), [1, 8, 5, 4, 3, 6, 7, 2]);
  for (let n = 2; n <= 32; n++) for (const s of [false, true]) {
    const t = tournament(N(n), s); assert.equal(t.matches.length, n - 1); assert.equal(t.leaves.length, n); assert.equal(t.rounds, Math.ceil(Math.log2(n)));
    assert.equal(new Set(t.leaves.map((l) => l.name)).size, n); assert.ok(t.matches.every((m) => m.a.y < m.b.y));
    const first = t.matches.filter((m) => m.round === 1).flatMap((m) => [m.a, m.b].map((x) => x.name)); assert.equal(first.length, 2 * n - 2 ** t.rounds);
    if (!s) assert.deepEqual(t.leaves.map((l) => l.name), N(n));
    else {
      // 強いほうが必ず勝つと、2位は決勝、3・4位は準決勝で負ける。1回戦がないのは強い順
      const no = (x) => (x.name ? Number(x.name.slice(1)) : Math.min(no(x.a), no(x.b)));
      const lose = Object.fromEntries(t.matches.map((m) => [Math.max(no(m.a), no(m.b)), m.round])); assert.equal(lose[2], t.rounds);
      if (n >= 4) assert.deepEqual([lose[3], lose[4]], [t.rounds - 1, t.rounds - 1]);
      assert.ok(first.every((x) => Number(x.slice(1)) > 2 ** t.rounds - n));
    }
  }
  assert.equal(roundName(5, 5), '決勝'); assert.equal(roundName(1, 5), '1回戦'); assert.equal(roundName(1, 3), '1回戦'); assert.equal(roundName(1, 2), '準決勝'); assert.equal(roundName(3, 5), '準々決勝');
  assert.ok(!bracketSvg(tournament(['<b>', 'B'])).svg.includes('<b>'));
  for (const n of [2, 5, 9, 32]) for (const name of ['', 'とても長い名前のチームです北町第二小学校']) { const v = bracketSvg(tournament(N(n).map((x) => x + name))); assert.ok(v.w <= 190.01 && v.print <= 190, `${n} ${v.w}`); } assert.throws(() => parseTeams('A\nA', 9), /2回/); assert.throws(() => parseTeams('A', 9), /2つ以上/);
});
test('当番：1周すると、全員が全部の係を同じ回数ずつ受け持つ', () => {
  for (let n = 1; n <= 20; n++) for (let d = 1; d <= 8; d++) {
    const c = fullCycle(n, d), cnt = Array.from({ length: n }, () => Array(d).fill(0));
    for (let k = 0; k < c; k++) { const a = assign(k, n, d); if (n >= d) assert.equal(new Set(a).size, d); a.forEach((p, j) => cnt[p][j]++); }
    assert.ok(cnt.flat().every((x) => x === c / n), `${n}人 ${d}係 ${JSON.stringify(cnt)}`);
  }
});
test('当番：日付の並びと、土日・祝日の除き方', () => {
  const b = { names: ['A', 'B', 'C'], duties: ['掃除', '給食'], count: 3 };
  assert.deepEqual(touban({ ...b, start: parseISODate('2026-12-28'), unit: 'week' }).map((r) => r.label), ['12/28〜1/3', '1/4〜1/10', '1/11〜1/17']);
  assert.deepEqual(touban({ ...b, start: parseISODate('2026-05-01'), unit: 'weekday' }).map((r) => r.label), ['5/1（金）', '5/7（木）', '5/8（金）']);
  assert.deepEqual(touban({ ...b, start: parseISODate('2026-05-01'), unit: 'day' }).map((r) => r.who), [['A', 'B'], ['C', 'A'], ['B', 'C']]);
  assert.throws(() => touban({ ...b, duties: [], start: 0, unit: 'day' }), /係は/);
});
