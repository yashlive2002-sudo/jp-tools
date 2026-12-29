// 平方根（√）をふくむ式の計算。分数と√をそのまま持つので誤差が出ない。DOM に触らない純粋関数。
// 値は Map<√の中の数（平方因子のない BigInt。1 は有理数）, {n, d}（分数の係数）>。
const MAX_LEN = 100, MAX_ROOT = 1000000n, MAX_DIGITS = 40, MAX_TERMS = 64, MAX_POW = 10;

const abs = (a) => (a < 0n ? -a : a);
const gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };
const tooBig = () => new Error('数が大きくなりすぎました。小さい数の式で試してください');

function frac(n, d = 1n) {
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  n /= g; d /= g;
  if (String(abs(n)).length > MAX_DIGITS || String(d).length > MAX_DIGITS) throw tooBig();
  return { n, d };
}
const fadd = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const fmul = (a, b) => frac(a.n * b.n, a.d * b.d);

function put(map, m, c) {
  const v = map.has(m) ? fadd(map.get(m), c) : c;
  if (v.n === 0n) map.delete(m); else map.set(m, v);
  if (map.size > MAX_TERMS) throw tooBig();
  return map;
}
const rat = (n, d = 1n) => put(new Map(), 1n, frac(n, d));
const add = (a, b, sign = 1n) => [...b].reduce((r, [m, c]) => put(r, m, { n: c.n * sign, d: c.d }), new Map(a));

function mul(a, b) {
  const r = new Map();
  for (const [m1, c1] of a) for (const [m2, c2] of b) {
    const g = gcd(m1, m2);
    put(r, (m1 / g) * (m2 / g), fmul(fmul(c1, c2), { n: g, d: 1n }));
  }
  return r;
}

/** n を k²m（m は平方因子のない数）に分ける。 */
function split(n) {
  let k = 1n, m = n;
  for (let p = 2n; p * p <= m; p++) while (m % (p * p) === 0n) { m /= p * p; k *= p; }
  return { k, m };
}
const smallestPrime = (n) => { for (let p = 2n; p * p <= n; p++) if (n % p === 0n) return p; return n; };
const value = (map) => [...map].reduce((s, [m, c]) => s + (Number(c.n) / Number(c.d)) * Math.sqrt(Number(m)), 0);

/** 分母の有理化。x × y ＝ 有理数になる y を順にかけて 1/x を出す。steps には、かけた式を残す。 */
function inverse(x, steps) {
  if (x.size === 0) throw new Error('0で割ることはできません');
  if (x.size === 1) {
    const [[m, c]] = x;
    if (m === 1n) return rat(c.d, c.n);
    const by = new Map([[m, frac(1n)]]);
    steps.push({ den: format(x), by: format(by), result: format(mul(x, by)) });
    return put(new Map(), m, frac(c.d, c.n * m));
  }
  const p = [...x.keys()].filter((m) => m > 1n).map(smallestPrime).reduce((a, b) => (a < b ? a : b));
  const A = new Map(), B = new Map();
  for (const [m, c] of x) (m % p === 0n ? B : A).set(m, c);
  // 教科書のように（大きいほう − 小さいほう）の形をかける
  const [big, small] = Math.abs(value(A)) >= Math.abs(value(B)) ? [A, B] : [B, A];
  let by = add(big, small, -1n);
  if ([...by.values()].every((c) => c.n < 0n)) by = add(new Map(), by, -1n);
  const result = mul(x, by);
  steps.push({ den: format(x), by: format(by), result: format(result) });
  return mul(by, inverse(result, steps));
}

/** 値を「3 + 2√2」「(√2 + √5)/3」の形の文字にする。 */
export function format(x) {
  if (x.size === 0) return '0';
  let terms = [...x].sort(([a], [b]) => (a < b ? -1 : 1));
  if (terms[0][1].n < 0n) terms = [...terms.filter(([, c]) => c.n > 0n), ...terms.filter(([, c]) => c.n < 0n)];
  const L = terms.reduce((l, [, c]) => (l / gcd(l, c.d)) * c.d, 1n);
  const body = terms.map(([m, c], i) => {
    const n = c.n * (L / c.d), a = abs(n);
    const t = m === 1n ? a.toLocaleString('ja-JP') : `${a === 1n ? '' : a.toLocaleString('ja-JP')}√${m}`;
    return `${n < 0n ? (i ? ' − ' : '−') : i ? ' + ' : ''}${t}`;
  }).join('');
  if (L === 1n) return body;
  return `${terms.length > 1 ? `(${body})` : body}/${L.toLocaleString('ja-JP')}`;
}

function isqrt(n) {
  if (n < 2n) return n;
  let x = 1n << BigInt((n.toString(2).length >> 1) + 1);
  for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; }
}

/** 小数の近似値（有効数字10けた）。引き算で桁が落ちないように、整数で小数点以下40けたまで計算する。 */
export function decimal(x) {
  const E = 10n ** 40n;
  let s = 0n;
  for (const [m, c] of x) s += (c.n * isqrt(m * E * E)) / c.d;
  if (abs(s) < 10n ** 12n) return '0';
  const digits = String(abs(s)).padStart(41, '0');
  const v = Number(`${s < 0n ? '-' : ''}${digits.slice(0, -40)}.${digits.slice(-40)}`);
  return Number(v.toPrecision(10)).toLocaleString('ja-JP', { maximumSignificantDigits: 10 }).replace('-', '−');
}

/**
 * 問題を写したときの番号（①、問1、(2) など）と、後ろの「を計算しなさい」などを外す。
 * 番号を残すと「②√50」が 2×√50 になって、違う答えになる。
 */
function question(text) {
  // 「(2)√3」のように空けずに書いたものは、番号とは決めずに、かけ算として読む
  const s = String(text).trim()
    .replace(/^(?:[①-⑳⑴-⒇]|問題?\s*[0-9０-９]{1,3}[.．:：、）)]?(?=\s|[√(（ル])|[(（]\s*[0-9０-９]{1,2}\s*[)）](?=\s+[^\s×÷+＋\-−/／^)）]))\s*/, '')
    .replace(/[。.．]+$/, '')
    .replace(/(を)?(簡単にし|計算し|求め)(なさい|てください|て下さい|ましょう|よ)$|(を)?(簡単に|計算)(せよ|しろ)$/, '')
    .replace(/[=＝]\s*[□?？]?\s*$/, '');
  if (/[①-⓿❶-➓]/.test(s)) throw new Error('式の中の丸数字は読めません。問題番号は先頭だけにするか、消してください');
  return s;
}

function tokenize(text) {
  let s = question(text);
  if (/[³∛]\s*√|∛|3乗根/.test(s)) throw new Error('3乗根（³√）には対応していません');
  // NFKC は ² をふつうの 2 にしてしまうので、先に置きかえる
  s = s.replace(/²/g, '^2').replace(/³/g, '^3').normalize('NFKC')
    .replace(/sqrt|ルート/gi, '√').replace(/[×✕・*x]/gi, '×').replace(/÷/g, '÷').replace(/[−‐‑–—―ー-]/g, '-')
    .replace(/\d{1,3}(,\d{3})+(?!\d)/g, (m) => m.replace(/,/g, '')).trim();
  if (s === '') throw new Error('式を入れてください（例：√12＋√27、6÷√3）');
  if (s.length > MAX_LEN) throw new Error(`式は${MAX_LEN}字までで入れてください`);
  const out = [];
  const re = /\s*(\d+(?:\.\d*)?|\.\d+|[√()+\-×÷/^])/y;
  while (re.lastIndex < s.length) {
    const at = re.lastIndex, m = re.exec(s);
    if (!m) throw new Error(`「${s.slice(at).trim().slice(0, 8)}」が読めません。数字と √ ( ) ＋ − × ÷ ^ で入れてください`);
    out.push(m[1]);
  }
  return out;
}

/**
 * 「√12+√27」「6/√3」「1/(√5−√2)」「(√3+1)^2」を計算する。
 * 「2√3」のように×を書かずにつなげたものは、ひとまとまり（6÷2√3 は 6÷(2√3)）。
 */
export function evaluate(text) {
  const tok = tokenize(text), roots = [], steps = [];
  let i = 0, depth = 0;
  const peek = () => tok[i];
  const broken = () => new Error('式の形が読めません。かっこや記号の並びを確かめてください');

  function sqrtOf(node) {
    const v = node.v;
    if (v.size > 1 || (v.size === 1 && !v.has(1n))) throw new Error('√の中に√がある式（二重根号）には対応していません');
    const c = v.get(1n) ?? { n: 0n, d: 1n };
    if (c.n < 0n) throw new Error('√の中がマイナスになっています');
    if (c.n > MAX_ROOT || c.d > MAX_ROOT) throw new Error('√の中は100万までの数にしてください');
    const top = split(c.n), bottom = split(c.d);
    const r = c.n === 0n ? new Map() : put(new Map(), top.m * bottom.m, frac(top.k, bottom.k * bottom.m));
    const src = `√${node.atom ? node.s : `(${node.s})`}`;
    if (format(r) !== src && !roots.some((x) => x.from === src)) roots.push({ from: src, square: top.k > 1n && c.d === 1n ? `${top.k}² × ${top.m}` : '', to: format(r) });
    return { v: r, s: src, atom: true };
  }

  function atom() {
    if (++depth > 40) throw broken();
    const t = tok[i++];
    let r;
    if (t === '(') {
      const e = expr();
      if (tok[i++] !== ')') throw new Error('かっこが閉じていません');
      r = { v: e.v, s: e.s, atom: false, paren: true };
    } else if (t === '√') r = sqrtOf(atom());
    else if (t !== undefined && /^[\d.]/.test(t)) {
      const [a, b = ''] = t.split('.');
      if ((a + b).length > 15) throw tooBig();
      r = { v: rat(BigInt((a || '0') + b), 10n ** BigInt(b.length)), s: t, atom: true };
    } else throw broken();
    depth--;
    return r;
  }
  const wrap = (node) => (node.paren ? { ...node, s: `(${node.s})`, atom: false, paren: false } : node);

  function power() {
    const root = peek() === '√';
    const raw = atom();
    let node = raw;
    while (peek() === '^') {
      i++;
      const e = tok[i++];
      if (!/^\d+$/.test(e ?? '') || Number(e) > MAX_POW) throw new Error(`指数は0〜${MAX_POW}の整数にしてください`);
      let v = rat(1n);
      for (let k = 0; k < Number(e); k++) v = mul(v, node.v);
      node = { v, s: `${wrap(node).s}^${e}`, atom: false, paren: false };
    }
    return root || node !== raw ? node : wrap(node);
  }

  function juxta() {
    let node = power();
    let joined = false;
    while (peek() === '√' || peek() === '(') {
      const next = power();
      node = { v: mul(node.v, next.v), s: `${node.s}${next.s}`, atom: false, paren: false };
      joined = true;
    }
    return { ...node, joined };
  }

  function unary() {
    if (peek() === '-' || peek() === '+') {
      const sign = tok[i++];
      const n = unary();
      return sign === '+' ? n : { v: add(new Map(), n.v, -1n), s: `−${n.s}`, atom: false, paren: false };
    }
    return juxta();
  }

  function term() {
    let node = unary();
    while (['×', '÷', '/'].includes(peek())) {
      const op = tok[i++], next = unary();
      const div = op !== '×';
      // つなげて書いた分母は、かっこをつけて読み方を示す
      const ns = div && next.joined ? `(${next.s})` : next.s;
      const v = mul(node.v, div ? inverse(next.v, steps) : next.v);
      node = { v, s: op === '/' ? `${node.s}/${ns}` : `${node.s} ${op} ${ns}`, atom: false, paren: false };
    }
    return node;
  }

  function expr() {
    let node = term();
    while (peek() === '+' || peek() === '-') {
      const op = tok[i++], next = term();
      node = { v: add(node.v, next.v, op === '+' ? 1n : -1n), s: `${node.s} ${op === '+' ? '+' : '−'} ${next.s}`, atom: false, paren: false };
    }
    return node;
  }

  const top = expr();
  if (i !== tok.length) throw broken();
  return { input: top.s, text: format(top.v), decimal: decimal(top.v), rational: [...top.v.keys()].every((m) => m === 1n), roots, steps };
}

/** 100までの、√の外に数を出せる数の一覧。 */
export function simplifiable(max = 100) {
  const out = [];
  for (let n = 2; n <= max; n++) {
    const { k, m } = split(BigInt(n));
    if (k > 1n && m > 1n) out.push({ n, text: `${k}√${m}` });
  }
  return out;
}
