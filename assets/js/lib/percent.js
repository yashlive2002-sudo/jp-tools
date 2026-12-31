// パーセント（割合・割引・増減率）の計算。DOM に触らない純粋関数。
// 小数の誤差（0.1 + 0.2 = 0.30000000000000004 など）を表示に出さないため、
// 割合は有効数字12桁に整え、円の計算は「0.01%単位の整数」に直して整数のまま行う。
import { divRound, ROUNDING, fromExcluded, fromIncluded } from './shohizei.js';

export { ROUNDING };

/** 浮動小数点の誤差を取り除く（有効数字12桁）。 */
export const clean = (x) => (x === 0 ? 0 : Number(x.toPrecision(12)));

/** 小数点以下 digits 桁で四捨五入（マイナスは絶対値で四捨五入）。 */
export function roundTo(x, digits = 2) {
  const s = Math.sign(x), a = Math.abs(clean(x));
  if (a >= 1e15) return s * a; // 小数部分がない大きさ。指数表記になると下の式が 0 になる
  return s * Number(`${Math.round(Number(`${a}e${digits}`))}e-${digits}`) || 0;
}

function checkNum(x, name) {
  if (!Number.isFinite(x)) throw new Error(`${name}を数字で入れてください`);
}

/** part は whole の何%か。 */
export function ratio(part, whole) {
  checkNum(part, '比べる数'); checkNum(whole, 'もとにする数');
  if (whole === 0) throw new Error('もとにする数が0だと割合は計算できません');
  return clean((part / whole) * 100);
}

/** base の pct% はいくつか。 */
export function percentOf(base, pct) {
  checkNum(base, 'もとにする数'); checkNum(pct, 'パーセント');
  return clean((base * pct) / 100);
}

/** パーセントを0.01%単位の整数にする（例: 12.5 → 1250）。0〜100%、小数点以下2桁まで。 */
export function toBasisPoints(pct) {
  checkNum(pct, '割引率');
  const bp = Math.round(pct * 100);
  if (Math.abs(pct * 100 - bp) > 1e-6) throw new Error('割引率は小数点以下2桁までで入れてください');
  if (bp < 0 || bp > 10000) throw new Error('割引率は0〜100%で入れてください');
  return bp;
}

function checkPrice(n) {
  if (!Number.isInteger(n) || n < 0 || n > 1e10) throw new Error('金額は0以上の整数（100億円まで）で入れてください');
}

/** price 円を pct% 引きにした価格。1円未満は mode（floor / round / ceil）で処理。 */
export function discount(price, pct, mode = 'floor') {
  checkPrice(price);
  const bp = toBasisPoints(pct);
  const after = divRound(price * (10000 - bp), 10000, mode);
  return { price, pct, after, off: price - after };
}

/**
 * 割引を順にかける（「2割引のさらに1割引」など）。1段ごとに1円未満を処理する。
 * combined は、まとめて何%引きになったか（端数処理前の割合）。
 */
export function chainDiscount(price, pcts, mode = 'floor') {
  checkPrice(price);
  if (!Array.isArray(pcts) || pcts.length === 0) throw new Error('割引率を入れてください');
  const steps = [];
  let cur = price, remain = 1;
  for (const p of pcts) {
    const d = discount(cur, p, mode);
    steps.push(d);
    cur = d.after;
    remain *= (10000 - toBasisPoints(p)) / 10000;
  }
  return { price, after: cur, off: price - cur, steps, combined: clean((1 - remain) * 100) };
}

/**
 * 消費税がある値段の割引を、2つの順番で計算する。basis は price が税抜（excl）か税込（incl）か。
 * beforeTax は「税抜の値段を割引してから消費税」、afterTax は「税込の値段を割引」。どちらも税込の支払額。
 * 端数はその都度 mode で処理する。price が税込のときの税抜は、消費税額を同じ mode で丸めて求める。
 */
export function discountWithTax(price, pct, rate, basis = 'excl', mode = 'floor') {
  if (basis !== 'excl' && basis !== 'incl') throw new Error('税抜・税込の指定が正しくありません');
  checkPrice(price);
  const base = basis === 'excl' ? fromExcluded(price, rate, mode) : fromIncluded(price, rate, mode);
  const cut = discount(base.excl, pct, mode);
  // 値引きがないときは値札のまま（税込→税抜→税込の端数の往復で1円ずれないようにする）
  const beforeTax = cut.after === base.excl ? base.incl : fromExcluded(cut.after, rate, mode).incl;
  const afterTax = discount(base.incl, pct, mode).after;
  return { excl: base.excl, incl: base.incl, cutExcl: cut.after, beforeTax, afterTax, gap: beforeTax - afterTax };
}

/**
 * pct% 引きにした結果が after 円のとき、もとの価格。
 * exact は割り算そのままの値、candidates は mode の端数処理で after 円ちょうどになる整数の価格。
 */
export function originalPrice(after, pct, mode = 'floor') {
  checkPrice(after);
  const bp = toBasisPoints(pct);
  if (bp === 10000) throw new Error('100%引きからはもとの価格を出せません');
  const exact = clean((after * 10000) / (10000 - bp));
  const candidates = [];
  for (let p = Math.max(0, Math.floor(exact) - 2); p <= Math.ceil(exact) + 2; p++) {
    if (divRound(p * (10000 - bp), 10000, mode) === after) candidates.push(p);
  }
  return { exact, candidates };
}

/** from から to への増減率（%）と倍率。from がマイナスのときは絶対値を基準にする。 */
export function changeRate(from, to) {
  checkNum(from, '前の数'); checkNum(to, '後の数');
  if (from === 0) throw new Error('前の数が0だと増減率は計算できません');
  return { rate: clean(((to - from) / Math.abs(from)) * 100), times: clean(to / from), diff: clean(to - from) };
}

/** base を pct% 増やした（マイナスなら減らした）数。 */
export function applyChange(base, pct) {
  checkNum(base, 'もとの数'); checkNum(pct, '増減率');
  return clean(base * (1 + pct / 100));
}

/**
 * パーセントを歩合（割・分・厘）で表す。32.5 → { text: '3割2分5厘', exact: true }。
 * 厘（0.1%）より細かい端数があるときは厘で四捨五入し、exact を false にする。
 */
export function toBuai(pct) {
  checkNum(pct, 'パーセント');
  if (pct < 0) throw new Error('歩合はマイナスにできません');
  const rin = Math.round(clean(pct * 10)); // 1厘 = 0.1%
  const exact = Math.abs(clean(pct * 10) - rin) < 1e-9;
  const wari = Math.floor(rin / 100), bu = Math.floor((rin % 100) / 10), r = rin % 10;
  let text = (wari ? `${wari}割` : '') + (bu ? `${bu}分` : '') + (r ? `${r}厘` : '');
  if (!text) text = '0割';
  return { text, exact };
}
