// トーナメント表とリーグ戦（総当たり）。DOM に触らない純粋関数。
import { dropNumberColumn } from './kuji.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const r2 = (x) => Math.round(x * 100) / 100;
export function parseTeams(text, max) {
  const list = dropNumberColumn(text).split(/[\n,、，\t]+/).map((s) => s.trim()).filter(Boolean);
  if (list.length < 2) throw new Error('名前を2つ以上入れてください');
  if (list.length > max) throw new Error(`${max}組までにしてください（今 ${list.length}組）`);
  const dup = list.find((x, i) => list.indexOf(x) !== i); if (dup) throw new Error(`同じ名前が2回入っています：${dup}`);
  return list;
}
/** 総当たり。円卓法（1つを固定して残りを回す）。戻り値は [{ games: [[a, b], …], rest: 休みの組か null }]。 */
export function roundRobin(names) {
  const a = names.length % 2 ? [...names, null] : [...names], n = a.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    const games = []; let rest = null;
    for (let i = 0; i < n / 2; i++) {
      const p = a[i], q = a[n - 1 - i];
      if (p === null || q === null) rest = p ?? q; else games.push(i === 0 && r % 2 ? [q, p] : [p, q]);
    }
    out.push({ games, rest }); a.splice(1, 0, a.pop());
  }
  return out;
}
/** 強い順の番号を、強いものどうしが早く当たらないように並べた順。size は2の累乗。 */
export function seedOrder(size) { let s = [1]; while (s.length < size) { const m = s.length * 2 + 1; s = s.flatMap((x, i) => (i % 2 ? [m - x, x] : [x, m - x])); } return s; }
/**
 * トーナメント。byStrength なら names を強い順とみなし、不戦勝（1回戦なし）は強い順につく。そうでなければ、書いた順に上から並べる。
 * 戻り値 { root, leaves, rounds, matches }。組は { name, y }、試合は { a, b, round, no }。
 */
export function tournament(names, byStrength = false) {
  let size = 2; while (size < names.length) size *= 2;
  const order = seedOrder(size); let k = 0;
  const slots = order.map((s) => (s > names.length ? null : byStrength ? names[s - 1] : names[k++]));
  const leaves = slots.filter((x) => x !== null).map((name, y) => ({ name, y })); let q = 0;
  let level = slots.map((x) => (x === null ? null : leaves[q++])); const matches = []; let round = 0;
  while (level.length > 1) {
    round++; const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const [a, b] = [level[i], level[i + 1]];
      if (!a || !b) { next.push(a ?? b); continue; }
      const m = { a, b, round, no: matches.length + 1, y: (a.y + b.y) / 2 }; matches.push(m); next.push(m);
    }
    level = next;
  }
  return { root: level[0], leaves, rounds: round, matches };
}
export const roundName = (r, rounds) => (r === rounds ? '決勝' : r === rounds - 1 ? '準決勝' : r > 1 && r === rounds - 2 ? '準々決勝' : `${r}回戦`);
const width = (s) => [...s].reduce((w, c) => w + (/[\x00-\xff｡-ﾟ]/.test(c) ? 0.6 : 1), 0);
/** トーナメント表の SVG（mm の単位）。幅は名前の長さと回戦の数で決まり、最大190。戻り値は { svg, w, print }。print は A4 に収まる印刷の幅。 */
export function bracketSvg(t) {
  const n = t.leaves.length, h = Math.min(14, 236 / n), fs = r2(Math.min(4.4, h * 0.5)), N = r2(Math.min(52, Math.max(20, Math.max(...t.leaves.map((l) => width(l.name))) * fs + 6)));
  const step = Math.min(24, (176 - N) / t.rounds), W = r2(N + t.rounds * step + 14), top = 8, H = r2(top + n * h + 2), out = [];
  const y = (o) => r2(top + (o.y + 0.5) * h), x = (o) => (o.round ? N + o.round * step : N);
  for (let r = 1; r <= t.rounds; r++) out.push(`<text x="${r2(N + r * step)}" y="4.5" font-size="3.6" text-anchor="middle" fill="#555">${roundName(r, t.rounds)}</text>`);
  for (const l of t.leaves) {
    const f = r2(Math.min(fs, (N - 5) / width(l.name)));
    out.push(`<rect x="0.3" y="${r2(y(l) - h * 0.4)}" width="${N - 0.3}" height="${r2(h * 0.8)}" rx="1" fill="#fff" stroke="#999" stroke-width=".25"/><text x="2.5" y="${y(l)}" font-size="${f}" dominant-baseline="central">${esc(l.name)}</text>`);
  }
  for (const m of t.matches) {
    const X = r2(N + m.round * step), a = y(m.a), b = y(m.b);
    out.push(`<path d="M${r2(x(m.a))} ${a}H${X}V${b}H${r2(x(m.b))}M${X} ${y(m)}H${r2(X + (m.round === t.rounds ? 10 : 0))}" fill="none" stroke="#222" stroke-width=".5"/><text x="${r2(X - 1.2)}" y="${y(m)}" font-size="${r2(Math.min(3.4, h * 0.42))}" text-anchor="end" dominant-baseline="central" fill="#1f6f5c">${m.no}</text>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="トーナメント表" font-family="sans-serif">${out.join('')}</svg>`;
  return { svg, w: W, print: Math.floor(W * Math.min(190 / W, 250 / H, 1.4)) };
}
