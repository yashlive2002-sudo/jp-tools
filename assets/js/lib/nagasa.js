// 長さの単位（尺・寸・間 ⇔ m・cm）の換算。DOM に触らない純粋関数。
// 明治の度量衡法で 1尺（曲尺＝かねじゃく）= 10/33 m と決められた。面積の menseki.js と同じ定義。
// 鯨尺（くじらじゃく、着物の寸法に使う）は曲尺の1尺2寸5分 = 1.25倍 なので 1尺 = 25/66 m。
// 誤差を減らすため、各単位を「分子/分母 m」の分数で持ち、掛けてから割る。
import { clean } from './percent.js';

/** 単位ごとの長さ（m）を num/den で持つ。 */
export const LEN_UNITS = {
  mm: { name: 'ミリメートル（mm）', short: 'mm', num: 1, den: 1000 },
  cm: { name: 'センチメートル（cm）', short: 'cm', num: 1, den: 100 },
  m: { name: 'メートル（m）', short: 'm', num: 1, den: 1 },
  km: { name: 'キロメートル（km）', short: 'km', num: 1000, den: 1 },
  rin: { name: '厘（りん）', short: '厘', num: 1, den: 3300 },
  bu: { name: '分（ぶ）', short: '分', num: 1, den: 330 },
  sun: { name: '寸（すん）', short: '寸', num: 1, den: 33 },
  shaku: { name: '尺（しゃく）', short: '尺', num: 10, den: 33 },
  ken: { name: '間（けん）＝6尺', short: '間', num: 60, den: 33 },
  jo: { name: '丈（じょう）＝10尺', short: '丈', num: 100, den: 33 },
  cho: { name: '町（ちょう）＝60間', short: '町', num: 3600, den: 33 },
  ri: { name: '里（り）＝36町', short: '里', num: 129600, den: 33 },
  kshaku: { name: '鯨尺の尺（着物）', short: '尺（鯨尺）', num: 25, den: 66 },
  ksun: { name: '鯨尺の寸（着物）', short: '寸（鯨尺）', num: 25, den: 660 },
};

function unit(u) {
  const x = LEN_UNITS[u];
  if (!x) throw new Error('単位を選んでください');
  return x;
}

function checkLen(v) {
  if (!Number.isFinite(v)) throw new Error('長さを数字で入れてください');
  if (v < 0) throw new Error('長さは0以上で入れてください');
}

/** value（from）を to に換算する。 */
export function convertLength(value, from, to) {
  checkLen(value);
  const a = unit(from), b = unit(to);
  return clean((value * a.num * b.den) / (a.den * b.num));
}

/** value（from）を全部の単位に換算する。 */
export function convertAll(value, from) {
  checkLen(value);
  const all = {};
  for (const k of Object.keys(LEN_UNITS)) all[k] = convertLength(value, from, k);
  return all;
}

/**
 * 尺・寸・分を組み合わせた長さ（例: 5尺3寸）を m にする。kujira が true なら鯨尺。
 * ken は間（曲尺のみ。6尺）。
 */
export function fromShakkan({ ken = 0, shaku = 0, sun = 0, bu = 0 } = {}, kujira = false) {
  for (const v of [ken, shaku, sun, bu]) checkLen(v);
  if (kujira && ken) throw new Error('鯨尺には間を使いません');
  const totalBu = ken * 600 + shaku * 100 + sun * 10 + bu;
  // 曲尺1分 = 1/330 m、鯨尺1分 = 1/264 m
  return clean(totalBu / (kujira ? 264 : 330));
}

/**
 * m を「○尺○寸○分」に分ける。分は小数第1位まで（四捨五入）。
 * withKen が true なら先に間（6尺）でまとめる（曲尺のみ）。
 * 戻り値の exact は、四捨五入せずにちょうど割り切れたかどうか。
 */
export function toShakkan(m, { kujira = false, withKen = false } = {}) {
  checkLen(m);
  if (kujira && withKen) throw new Error('鯨尺には間を使いません');
  const rawBu = m * (kujira ? 264 : 330);
  const tenthBu = Math.round(clean(rawBu * 10)); // 0.1分単位の整数
  const exact = clean(rawBu * 10) === tenthBu;
  let rest = tenthBu;
  const ken = withKen ? Math.floor(rest / 6000) : 0;
  rest -= ken * 6000;
  const shaku = Math.floor(rest / 1000);
  rest -= shaku * 1000;
  const sun = Math.floor(rest / 100);
  rest -= sun * 100;
  const bu = rest / 10;
  return { ken, shaku, sun, bu, exact, text: shakkanText({ ken, shaku, sun, bu }, kujira) };
}

/** {ken, shaku, sun, bu} を「1間2尺3寸4分」のような文字にする（0の位は省く）。 */
export function shakkanText({ ken = 0, shaku = 0, sun = 0, bu = 0 }, kujira = false) {
  const parts = [];
  if (ken) parts.push(`${ken}間`);
  if (shaku) parts.push(`${shaku}尺`);
  if (sun) parts.push(`${sun}寸`);
  if (bu) parts.push(`${bu}分`);
  const s = parts.join('') || '0尺';
  return kujira ? `${s}（鯨尺）` : s;
}
