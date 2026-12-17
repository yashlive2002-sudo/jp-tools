// 面積の単位（㎡・坪・畳・アール・反など）の換算。DOM に触らない純粋関数。
// 尺貫法では 1尺 = 10/33 m、1坪 = 1間（6尺）四方 = 36平方尺 なので、1坪 = 400/121 ㎡（約3.3058㎡）。
// 逆に 1㎡ = 121/400 坪 = 0.3025坪 ちょうど。
import { clean } from './percent.js';

export const SHAKU_M = 10 / 33;
export const TSUBO_M2 = 400 / 121;

/** 単位ごとの 1単位あたりの㎡。畳は種類で変わるので JO_TYPES で別に持つ。 */
export const UNITS = {
  m2: { name: '平方メートル（㎡）', short: '㎡', m2: 1 },
  tsubo: { name: '坪', short: '坪', m2: TSUBO_M2 },
  jo: { name: '畳（帖）', short: '畳', m2: null },
  a: { name: 'アール（a）', short: 'a', m2: 100 },
  ha: { name: 'ヘクタール（ha）', short: 'ha', m2: 10000 },
  se: { name: '畝（せ）', short: '畝', m2: 30 * TSUBO_M2 },
  tan: { name: '反（たん）', short: '反', m2: 300 * TSUBO_M2 },
  cho: { name: '町（ちょう）', short: '町', m2: 3000 * TSUBO_M2 },
};

/**
 * 畳1枚の大きさ。地域や建物で違うため「目安」。
 * koukoku は不動産広告のルール（不動産の表示に関する公正競争規約施行規則）で、
 * 「畳1枚あたり1.62㎡以上」の意味で畳数を表示する決まりの値。
 * ほかは一般にいわれる寸法（cm）。実際の畳はメーカーや部屋に合わせて作るので少しずつ違う。
 */
export const JO_TYPES = {
  koukoku: { name: '不動産広告の基準（1.62㎡）', m2: 1.62 },
  kyoma: { name: '京間（本間）', w: 191, d: 95.5 },
  chukyo: { name: '中京間', w: 182, d: 91 },
  edoma: { name: '江戸間（関東間）', w: 176, d: 88 },
  danchi: { name: '団地間', w: 170, d: 85 },
};

/** 畳1枚の㎡。 */
export function joM2(type = 'koukoku') {
  const t = JO_TYPES[type];
  if (!t) throw new Error('畳の種類を選んでください');
  return t.m2 ?? clean((t.w * t.d) / 10000);
}

function unitM2(unit, joType) {
  if (unit === 'jo') return joM2(joType);
  const u = UNITS[unit];
  if (!u) throw new Error('単位を選んでください');
  return u.m2;
}

function checkArea(x) {
  if (!Number.isFinite(x)) throw new Error('面積を数字で入れてください');
  if (x < 0) throw new Error('面積は0以上で入れてください');
}

// 途中の値は丸めずに持ち、最後に clean する（丸めを重ねると 37.5坪 → 37.5000000001坪 のようにずれる）。
// 坪は 400/121 を掛けてから割る順にして誤差を減らす。
const rawToM2 = (v, unit, joType) => (unit === 'tsubo' ? (v * 400) / 121 : v * unitM2(unit, joType));
const rawFromM2 = (m2, unit, joType) => (unit === 'tsubo' ? (m2 * 121) / 400 : m2 / unitM2(unit, joType));

/** value（unit）を㎡にする。 */
export function toM2(value, unit, joType = 'koukoku') {
  checkArea(value);
  return clean(rawToM2(value, unit, joType));
}

/** ㎡を unit にする。 */
export function fromM2(m2, unit, joType = 'koukoku') {
  checkArea(m2);
  return clean(rawFromM2(m2, unit, joType));
}

/** value（from）を全部の単位に換算する。畳は全種類ぶん出す。 */
export function convertArea(value, from, joType = 'koukoku') {
  checkArea(value);
  const m2 = rawToM2(value, from, joType);
  const all = {};
  for (const k of Object.keys(UNITS)) if (k !== 'jo') all[k] = clean(rawFromM2(m2, k));
  const jo = {};
  for (const k of Object.keys(JO_TYPES)) jo[k] = clean(rawFromM2(m2, 'jo', k));
  return { ...all, m2: clean(m2), jo };
}

/** 縦 × 横（m）の面積（㎡）。 */
export function rectArea(l, w) {
  if (!Number.isFinite(l) || !Number.isFinite(w)) throw new Error('縦と横を数字で入れてください');
  if (l < 0 || w < 0) throw new Error('長さは0以上で入れてください');
  return clean(l * w);
}

/**
 * 不動産広告で表示できる畳数の上限（1畳 ≥ 1.62㎡ になる畳数）。広告でよく使う0.1畳単位で切り捨て。
 */
export function maxAdJo(m2) {
  checkArea(m2);
  return Math.floor(clean((m2 * 100) / 162) * 10 + 1e-9) / 10;
}

/** 坪単価 ⇔ ㎡単価（円）。unit は入力した単価の単位（'tsubo' か 'm2'）。 */
export function unitPrice(price, unit) {
  if (!Number.isFinite(price) || price < 0) throw new Error('単価は0以上の数字で入れてください');
  if (unit === 'tsubo') return { perTsubo: price, perM2: clean((price * 121) / 400) };
  if (unit === 'm2') return { perM2: price, perTsubo: clean((price * 400) / 121) };
  throw new Error('単価の単位を選んでください');
}
