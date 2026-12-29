// 抵抗2つの直列回路・並列回路の穴うめ。DOM に触らない純粋関数。V（ボルト）・I（アンペア）・R（オーム）。
// 値の名前は V1・I1・R1（抵抗1）、V2・I2・R2（抵抗2）、V・I・R（全体）。
const TOL = 0.005; // 問題の数字が四捨五入されていても通るように、0.5%のずれは認める
const WHO = { 1: '抵抗1の', 2: '抵抗2の', '': '全体の' };
const WHAT = { V: '電圧', I: '電流', R: '抵抗' };
export const KEYS = ['V1', 'I1', 'R1', 'V2', 'I2', 'R2', 'V', 'I', 'R'];
export const label = (k) => WHO[k.slice(1)] + WHAT[k[0]];
export const fmt = (v) => v.toLocaleString('ja-JP', { maximumSignificantDigits: 4 });

const near = (a, b) => Math.abs(a - b) <= TOL * Math.max(Math.abs(a), Math.abs(b));
const clash = (k) => new Error(`${label(k)}のところで、数字のつじつまが合いません。入れた値と、直列・並列の選び方を確かめてください`);

/** 3つの値の関係。[出る値, 使う値2つ, 計算, 式の文字]。 */
function rules(kind) {
  const list = [];
  const add = (out, a, b, f, sign) => list.push({ out, a, b, f, sign });
  const times = (x, y) => x * y, over = (x, y) => x / y, plus = (x, y) => x + y, minus = (x, y) => x - y;
  for (const n of ['1', '2', '']) {
    add(`V${n}`, `I${n}`, `R${n}`, times, '×');
    add(`I${n}`, `V${n}`, `R${n}`, over, '÷');
    add(`R${n}`, `V${n}`, `I${n}`, over, '÷');
  }
  const sum = (q) => { add(q, `${q}1`, `${q}2`, plus, '＋'); add(`${q}1`, q, `${q}2`, minus, '−'); add(`${q}2`, q, `${q}1`, minus, '−'); };
  const same = (q) => { for (const [o, i] of [[`${q}1`, q], [`${q}2`, q], [q, `${q}1`], [q, `${q}2`], [`${q}1`, `${q}2`], [`${q}2`, `${q}1`]]) add(o, i, null, (x) => x, '＝'); };
  if (kind === 'series') { same('I'); sum('V'); sum('R'); }
  else {
    same('V'); sum('I');
    add('R', 'R1', 'R2', (x, y) => x * y / (x + y), '並列');
    add('R1', 'R', 'R2', (x, y) => x * y / (y - x), '並列の逆');
    add('R2', 'R', 'R1', (x, y) => x * y / (y - x), '並列の逆');
  }
  return list;
}

function formula(r, v) {
  if (r.sign === '＝') return `${label(r.a)}と同じ ${fmt(v[r.a])}`;
  const [a, b] = [fmt(v[r.a]), fmt(v[r.b])];
  if (r.sign === '並列') return `${a} × ${b} ÷（${a} ＋ ${b}）`;
  if (r.sign === '並列の逆') return `1 ÷（1/${a} − 1/${b}）`;
  return `${a} ${r.sign} ${b}`;
}

/**
 * わかっている値（KEYS の一部）から、決まる値をすべて出す。kind は 'series' か 'parallel'。
 * steps は計算した順の [名前, 式, 値]。unknown は、まだ決まらない名前。
 */
export function fill(kind, given) {
  const v = {};
  for (const k of KEYS) if (given[k] !== null && given[k] !== undefined) v[k] = given[k];
  if (!Object.keys(v).length) throw new Error('わかっている値を入れてください');
  const list = rules(kind), steps = [];
  // 「同じ値」を先に、次に足し引き・かけ割りを使うと、教科書の解き方に近い順になる
  const order = [...list.filter((r) => r.sign === '＝'), ...list.filter((r) => r.sign !== '＝')];
  for (let found = true; found;) {
    found = false;
    for (const r of order) {
      if (v[r.out] !== undefined || v[r.a] === undefined || (r.b !== null && v[r.b] === undefined)) continue;
      const x = r.f(v[r.a], r.b === null ? undefined : v[r.b]);
      if (!(x > 0) || !Number.isFinite(x) || (r.sign === '−' && x <= v[r.a] * TOL)) throw clash(r.out);
      if (r.sign === '並列の逆' && v[r.b] - v[r.a] <= v[r.b] * TOL) throw clash(r.out);
      v[r.out] = x;
      steps.push([r.out, formula(r, v), x]);
      found = true;
      break;
    }
  }
  for (const r of list) {
    if (v[r.out] === undefined || v[r.a] === undefined || (r.b !== null && v[r.b] === undefined)) continue;
    // 引き算の式は、同じ関係を足し算の式で確かめるので、とばす
    if (r.sign === '−' || r.sign === '並列の逆') continue;
    if (!near(r.f(v[r.a], r.b === null ? undefined : v[r.b]), v[r.out])) throw clash(r.out);
  }
  return { values: v, steps, unknown: KEYS.filter((k) => v[k] === undefined) };
}
