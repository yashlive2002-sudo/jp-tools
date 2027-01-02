// 相関係数・散布図・回帰直線。DOM に触らない純粋関数。
// 分散と共分散は、学校（数学Ⅰ「データの分析」）の決まりに合わせて、個数 n で割る。
import { parseNumbers, dropMaru } from './heikin.js';
import { niceStep, fmt } from './hakohige.js';

const MAX = 2000;
const LIMIT = 1e9;

/** 画面に出す数。6けたの精度で丸める（大きい数は整数まで）。 */
export const show = (v) => fmt(Math.abs(v) >= 1e6 ? Math.round(v) : Number(v.toPrecision(6)));

/** x と y の並び（別々の欄）。 */
export function fromColumns(x, y) {
  const xs = parseNumbers(x), ys = parseNumbers(y);
  // 「100,200,300」は桁区切りの1つの数（100200300）と読むので、個数が合わないときは区切り方を知らせる
  const joined = (text, v) => v.length === 1 && /\d,\d{3}/.test(String(text).normalize('NFKC'));
  if (joined(x, xs) || joined(y, ys)) throw new Error('「100,200」のように3けたをカンマでつなぐと、1つの数（100200）と読みます。数字の間は空白か改行で区切ってください');
  return pairs(xs, ys);
}

/** 表計算ソフトから貼り付けた「1行に x と y」。 */
export function fromRows(text) {
  const lines = dropMaru(text).normalize('NFKC').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) throw new Error('数字を入れてください');
  if (lines.length > MAX) throw new Error(`一度に計算できるのは${MAX.toLocaleString('ja-JP')}組までです`);
  // 表計算ソフトから列の見出し（「勉強時間 点数」「x,y」など）ごと貼ったときは、1行目を読み飛ばす
  const head = lines.length > 1 && !/\d/.test(lines[0]) && lines[0].split(/[\s,、;]+/).filter(Boolean).length === 2 ? 1 : 0;
  const rows = lines.slice(head).map((line, j) => {
    const i = j + head;
    let p = line.split(/[\s、;]+/).map((s) => s.replace(/^,+|,+$/g, '')).filter(Boolean);
    if (p.length === 1) {
      // 「1,200」は1200とも「1と200」とも読めるので、決めつけない
      if (/^[-+−]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(p[0])) throw new Error(`${i + 1}行目：x と y の間は、空白かタブで区切ってください`);
      p = p[0].split(',');
    }
    if (p.length !== 2) throw new Error(`${i + 1}行目は「x y」の2つの数字にしてください`);
    return p;
  });
  const column = (k) => {
    const xs = parseNumbers(rows.map((r) => r[k]).join(' '));
    if (xs.length !== rows.length) throw new Error(`${k ? 'y' : 'x'} に読めない書き方があります。数字だけを入れてください`);
    return xs;
  };
  return pairs(column(0), column(1));
}

function pairs(xs, ys) {
  if (xs.length !== ys.length) throw new Error(`x は${xs.length}個、y は${ys.length}個です。同じ個数にしてください`);
  if (xs.length < 2) throw new Error('2組以上入れてください');
  if (xs.length > MAX) throw new Error(`一度に計算できるのは${MAX.toLocaleString('ja-JP')}組までです`);
  if ([...xs, ...ys].some((v) => Math.abs(v) > LIMIT)) throw new Error('数字は、−10億〜10億で入れてください');
  return { xs, ys };
}

/** r ＝ 共分散 ÷（x の標準偏差 × y の標準偏差）。回帰直線は y ＝ a x ＋ b（最小二乗法）。
 * x か y が全部同じ値のときは r が決まらない（null）。x が全部同じなら直線も決まらない（a, b が null）。 */
export function soukan({ xs, ys }) {
  const n = xs.length, mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const flat = (v) => v.every((x) => x === v[0]);
  const mx = flat(xs) ? xs[0] : mean(xs), my = flat(ys) ? ys[0] : mean(ys);
  const dx = xs.map((x) => x - mx), dy = ys.map((y) => y - my);
  const prod = dx.map((d, i) => d * dy[i]);
  const sum = (v) => v.reduce((a, b) => a + b, 0);
  const vx = sum(dx.map((d) => d * d)) / n, vy = sum(dy.map((d) => d * d)) / n, cov = sum(prod) / n;
  const r = vx && vy ? Math.max(-1, Math.min(1, cov / Math.sqrt(vx * vy))) : null;
  const a = vx ? cov / vx : null;
  return { n, mx, my, vx, vy, sx: Math.sqrt(vx), sy: Math.sqrt(vy), cov, r, a, b: a === null ? null : my - a * mx, dx, dy, prod };
}

/** 相関の強さの言い方（目安。分野によって違う）。 */
export function strength(r) {
  if (r === null) return '相関係数は決まりません';
  const s = Math.abs(r), sign = r > 0 ? '正' : '負';
  if (s >= 0.7 - 1e-12) return `強い${sign}の相関`;
  if (s >= 0.4 - 1e-12) return `中くらいの${sign}の相関`;
  if (s >= 0.2 - 1e-12) return `弱い${sign}の相関`;
  return '相関はほとんどない';
}

/** 回帰直線の式の文字。 */
export function lineText({ a, b }) {
  const s = show(b);
  return `y ＝ ${show(a)}x ${s.startsWith('−') ? '−' : '＋'} ${s.replace('−', '')}`;
}

const G = '#1f6f5c', f = (v) => Math.round(v * 10) / 10;
/** 散布図と回帰直線。 */
export function scatter({ xs, ys }, { a, b }) {
  const axis = (v) => {
    let lo = Math.min(...v), hi = Math.max(...v);
    if (lo === hi) { lo -= 1; hi += 1; }
    const st = niceStep(hi - lo, 4), from = Math.floor(lo / st + 1e-9) * st, to = Math.ceil(hi / st - 1e-9) * st;
    const ticks = [];
    for (let i = 0; i <= 12 && from + i * st <= to + st / 2; i += 1) ticks.push(from + i * st);
    return { from, to, ticks };
  };
  const ax = axis(xs), ay = axis(ys);
  const label = (v) => show(Number(v.toPrecision(12)));
  const left = Math.min(90, Math.max(...ay.ticks.map((v) => label(v).length)) * 7 + 8), right = 282, top = 10, bottom = 200;
  const x = (v) => f(left + ((v - ax.from) / (ax.to - ax.from)) * (right - left));
  const y = (v) => f(bottom - ((v - ay.from) / (ay.to - ay.from)) * (bottom - top));
  const skip = Math.max(1, Math.ceil((Math.max(...ax.ticks.map((v) => label(v).length)) * 6.5 + 6) / ((right - left) / (ax.ticks.length - 1))));
  const grid = ax.ticks.map((v, i) => `<path d="M${x(v)} ${top}V${bottom}" stroke="#eee"/>${i % skip ? '' : `<text x="${x(v)}" y="${bottom + 14}" text-anchor="middle">${label(v)}</text>`}`).join('')
    + ay.ticks.map((v) => `<path d="M${left} ${y(v)}H${right}" stroke="#eee"/><text x="${left - 4}" y="${y(v) + 4}" text-anchor="end">${label(v)}</text>`).join('');
  const dots = xs.map((v, i) => `<circle cx="${x(v)}" cy="${y(ys[i])}" r="3.5" fill="${G}" fill-opacity="0.8"/>`).join('');
  // 直線は枠の外に出た分を切り取る
  const line = a === null ? '' : `<svg x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" viewBox="${left} ${top} ${right - left} ${bottom - top}" preserveAspectRatio="none"><path d="M${x(ax.from)} ${y(a * ax.from + b)}L${x(ax.to)} ${y(a * ax.to + b)}" stroke="#c0392b" stroke-width="1.5"/></svg>`;
  return `<svg viewBox="0 0 300 ${bottom + 34}" role="img" aria-label="散布図" style="display:block;width:100%;max-width:420px;margin:8px auto;background:#fff" font-size="11" fill="#333">${grid}<path d="M${left} ${top}V${bottom}H${right}" stroke="#666" fill="none"/>${line}${dots}<text x="${right}" y="${bottom + 28}" text-anchor="end">x（横）・y（縦）</text></svg>`;
}
