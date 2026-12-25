// 計算ドリル（算数の練習問題）を作る。DOM に触らない純粋関数。同じ番号なら同じ問題になる。
/** 種類 [名前, 学年の目安, 問題を作る関数]。r(a,b) は a〜b の整数。 */
export const KINDS = {
  add1: ['たし算（1けた）', '1年生', (r) => q(r(1, 9), '+', r(1, 9))],
  addup: ['たし算（くり上がり）', '1年生', (r) => { const a = r(2, 9); return q(a, '+', r(11 - a, 9)); }],
  sub1: ['ひき算（10まで）', '1年生', (r) => { const a = r(2, 10); return q(a, '−', r(1, a - 1)); }],
  subdown: ['ひき算（くり下がり）', '1年生', (r) => { const a = r(11, 18); return q(a, '−', r(a - 9, 9)); }],
  add2: ['たし算（2けた）', '2年生', (r) => q(r(10, 99), '+', r(10, 99))],
  sub2: ['ひき算（2けた）', '2年生', (r) => { const a = r(20, 99); return q(a, '−', r(10, a - 1)); }],
  kuku: ['かけ算（九九）', '2年生', (r) => q(r(1, 9), '×', r(1, 9))],
  div: ['わり算（あまりなし）', '3年生', (r) => { const b = r(1, 9); return q(b * r(1, 9), '÷', b); }],
  divr: ['わり算（あまりあり）', '3年生', (r) => { const b = r(2, 9); return q(b * r(1, 9) + r(1, b - 1), '÷', b); }],
  mul21: ['かけ算（2けた×1けた）', '3年生', (r) => q(r(10, 99), '×', r(2, 9))],
  mul22: ['かけ算（2けた×2けた）', '3年生', (r) => q(r(10, 99), '×', r(10, 99))],
};
function q(a, op, b) {
  const rest = op === '÷' ? a % b : 0;
  const v = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : (a - rest) / b;
  return { a, op, b, answer: rest ? `${v} あまり ${rest}` : String(v) };
}
/** 番号から決まる乱数（mulberry32）。 */
function random(seed) {
  let s = seed >>> 0;
  const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return (a, b) => a + Math.floor(next() * (b - a + 1));
}
export const MAX_SEED = 9999;
const seedOk = (seed) => { if (!(Number.isInteger(seed) && seed >= 1 && seed <= MAX_SEED)) throw new Error(`プリントの番号は1〜${MAX_SEED}の整数で入れてください`); };

/** 問題を count 問。種類が足りるうちは、同じ問題を出さない。 */
export function drill({ kind, count, seed }) {
  if (!Object.hasOwn(KINDS, kind)) throw new Error('問題の種類を選んでください');
  if (!(Number.isInteger(count) && count >= 1 && count <= 100)) throw new Error('問題の数は1〜100の整数で入れてください');
  seedOk(seed);
  const r = random(seed * 131 + Object.keys(KINDS).indexOf(kind)), out = [], seen = new Set();
  for (let tries = 0; out.length < count; tries++) {
    const p = KINDS[kind][2](r), key = `${p.a},${p.b}`;
    if (seen.has(key) && tries < 5000) continue;
    seen.add(key); out.push(p);
  }
  return out;
}

/** 百ます計算。上と左に 0〜9（かけ算・たし算）を並べかえる。ひき算は上を10〜19にする。 */
export function masu({ op, seed }) {
  if (!['+', '−', '×'].includes(op)) throw new Error('計算の種類を選んでください');
  seedOk(seed);
  const r = random(seed * 131 + 100 + '+−×'.indexOf(op));
  const shuffle = (from) => { const a = Array.from({ length: 10 }, (_, i) => i + from); for (let i = 9; i > 0; i--) { const j = r(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const top = shuffle(op === '−' ? 10 : 0), side = shuffle(0);
  return { op, top, side, answers: side.map((s) => top.map((t) => (op === '+' ? t + s : op === '−' ? t - s : t * s))) };
}
