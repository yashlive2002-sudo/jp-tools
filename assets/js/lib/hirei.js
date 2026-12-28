// 比例 y = ax と反比例 y = a/x（中学1年の数学）。分数（BigInt）で計算する。DOM に触らない純粋関数。
import { F, mulF, divF, text } from './renritsu.js';
import { toNum, lineText, graph } from './chokusen.js';

const ZERO = F(0n);
const wrap = (v) => (v.n < 0n ? `(${text(v)})` : text(v));
const name = (kind) => (kind === 'inverse' ? '反比例' : '比例');

/** 反比例・比例の式の文字。 */
export function formula(kind, a) {
  if (kind !== 'inverse') return lineText({ a, b: ZERO });
  const n = a.n < 0n ? -a.n : a.n;
  return `y ＝ ${a.n < 0n ? '−' : ''}${n}/${a.d === 1n ? 'x' : `(${a.d}x)`}`;
}

/** 比例定数 a を、1組の x と y から求める。 */
export function constant(kind, x, y) {
  if (x.n === 0n) throw new Error(`x が0の組からは、${name(kind)}の式は決まりません。0でない x を入れてください`);
  if (y.n === 0n) throw new Error(`y が0の組は、${name(kind)}の式になりません（比例定数は0ではありません）`);
  const inv = kind === 'inverse';
  const a = inv ? mulF(x, y) : divF(y, x);
  const steps = inv
    ? [`y ＝ a/x は a ＝ x × y と書ける。x ＝ ${text(x)}、y ＝ ${text(y)} を入れる`, `a ＝ ${wrap(x)} × ${wrap(y)} ＝ ${text(a)}`]
    : [`y ＝ ax に x ＝ ${text(x)}、y ＝ ${text(y)} を入れる：${text(y)} ＝ a × ${wrap(x)}`, `a ＝ ${wrap(y)} ÷ ${wrap(x)} ＝ ${text(a)}`];
  return { a, steps: [...steps, `式は ${formula(kind, a)}`] };
}

export function check(a) {
  if (a.n === 0n) throw new Error('比例定数は0以外の数を入れてください');
  return a;
}

/** x のときの y。反比例で x が0なら null。 */
export function yAt(kind, a, x) {
  if (kind !== 'inverse') return mulF(a, x);
  return x.n === 0n ? null : divF(a, x);
}

/** y のときの x。反比例で y が0なら null。 */
export function xAt(kind, a, y) {
  if (kind !== 'inverse') return divF(y, a);
  return y.n === 0n ? null : divF(a, y);
}

export const TABLE_X = [-3n, -2n, -1n, 0n, 1n, 2n, 3n];

/** 表の1行分。 */
export const table = (kind, a) => TABLE_X.map((n) => [F(n), yAt(kind, a, F(n))]);

/** 反比例の2本の曲線。|x|、|y| が max 以内の部分を点の列にする。 */
export function hyperbola(a, max) {
  const from = Math.abs(a) / max;
  if (!(from < max)) return [];
  const branch = Array.from({ length: 61 }, (_, i) => {
    const x = from * (max / from) ** (i / 60);
    return [x, a / x];
  });
  return [branch, branch.map(([x, y]) => [-x, -y])];
}

/** グラフの SVG。point は式を決めた1組（なければ null）。 */
export function plot(kind, a, point) {
  const v = toNum(a);
  const given = point ? [[toNum(point[0]), toNum(point[1]), '点']] : [];
  if (kind !== 'inverse') {
    const reach = point ? [] : [[1, v, ''], [5, 5, '']];
    return graph([{ a, b: ZERO }], [...given, ...reach]);
  }
  const R = Math.sqrt(Math.abs(v)) * 2.2;
  return graph([], [[R, R, ''], ...given], (max) => hyperbola(v, max));
}
