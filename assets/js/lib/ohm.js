// オームの法則・合成抵抗・電力量の計算。DOM に触らない純粋関数。
const MIN = 1e-9, MAX = 1e12, MAX_R = 20;
const NAMES = { V: '電圧', I: '電流', R: '抵抗', P: '電力', t: '時間', g: '水の量', rise: '上昇温度' };
const UNIT = { V: 'V', I: 'A', R: 'Ω', P: 'W', t: '', g: 'g', rise: '℃' };
const MUL = { '': 1, k: 1e3, K: 1e3, M: 1e6, m: 1e-3 };

/** 有効数字6けたまで。 */
export const fmt = (v) => v.toLocaleString('ja-JP', { maximumSignificantDigits: 6 });

/** 全角を半角にし、空白を取り、「ボルト」などのカタカナの単位を記号にする。 */
const readable = (text) => String(text).normalize('NFKC').replace(/\s/g, '')
  .replace(/ミリ(?=アンペア)/, 'm').replace(/キロ(?=ワット|ボルト|オーム|グラム|Ω)/, 'k')
  .replace(/ボルト/g, 'V').replace(/アンペア/g, 'A').replace(/ワット/g, 'W').replace(/グラム/g, 'g');

/**
 * 「4.7kΩ」「200mA」「1,200」「１２Ｖ」を基本の単位の数にする。空欄は null。
 * 単位が書いてなければ、選んだ単位の倍率 base をかける。m はミリ、M はメガ。
 */
export function parseValue(text, kind, base = 1) {
  let s = readable(text);
  // 水の量は「100cm³」「100mL」とも書く（水は1cm³が1g）
  if (kind === 'g') s = s.replace(/(cm\^?3|mL|ml|cc)$/, 'g');
  if (s === '') return null;
  const unit = UNIT[kind], tail = kind === 'rise' ? '()(℃)?' : unit ? `([kKMm]?)(${unit === 'Ω' ? 'Ω|オーム' : unit})?` : '()()';
  const m = s.match(new RegExp(`^(\\d{1,3}(?:,\\d{3})+|\\d+)?(\\.\\d*)?${tail}$`));
  if (!m || !/\d/.test((m[1] || '') + (m[2] || ''))) throw new Error(`${NAMES[kind]}の「${s.slice(0, 12)}」が読めません。数字で入れてください（例：12、0.5${kind === 't' ? '' : '、4.7k'}）`);
  const v = Number((m[1] || '0').replace(/,/g, '') + (m[2] || '')) * (m[3] || m[4] ? MUL[m[3]] : base);
  if (!(v > 0)) throw new Error(`${NAMES[kind]}は0より大きい数で入れてください`);
  if (v < MIN || v > MAX) throw new Error(`${NAMES[kind]}が大きすぎるか、小さすぎます`);
  return v;
}

/** V・I・R・P のうち2つから、残りの2つを出す。 */
export function solve({ V = null, I = null, R = null, P = null }) {
  const given = Object.entries({ V, I, R, P }).filter(([, v]) => v !== null).map(([k]) => k);
  if (given.length < 2) throw new Error('電圧・電流・抵抗・電力のうち、2つを入れてください');
  if (given.length > 2) throw new Error('入れるのは2つだけです。求めたい欄は空にしてください');
  const key = given.join('');
  if (key === 'VI') return { V, I, R: V / I, P: V * I, used: ['R ＝ V ÷ I', 'P ＝ V × I'] };
  if (key === 'VR') return { V, I: V / R, R, P: (V * V) / R, used: ['I ＝ V ÷ R', 'P ＝ V × V ÷ R'] };
  if (key === 'VP') return { V, I: P / V, R: (V * V) / P, P, used: ['I ＝ P ÷ V', 'R ＝ V × V ÷ P'] };
  if (key === 'IR') return { V: I * R, I, R, P: I * I * R, used: ['V ＝ R × I', 'P ＝ I × I × R'] };
  if (key === 'IP') return { V: P / I, I, R: P / (I * I), P, used: ['V ＝ P ÷ I', 'R ＝ P ÷ (I × I)'] };
  return { V: Math.sqrt(P * R), I: Math.sqrt(P / R), R, P, used: ['V ＝ √(P × R)', 'I ＝ √(P ÷ R)'] };
}

/** 抵抗の並び。空白・改行・読点・＋、または3けた区切りと紛れないカンマで区切る。 */
export function parseList(text, base = 1) {
  // 「4.7 kΩ」のように単位の前を空けて書いても1つの抵抗として読む
  const tokens = String(text).normalize('NFKC').replace(/(\d)\s+(?=[kKMm]?(?:Ω|オーム))/g, '$1').split(/[\s、;+]+/).map((s) => s.replace(/^,+|,+$/g, '')).filter(Boolean);
  const out = [];
  for (const t of tokens) {
    if (/^\d{1,3}(,\d{3})+(?!\d)/.test(t)) throw new Error(`「${t.slice(0, 16)}」は、1つの数とも2つの数とも読めます。抵抗は空白か改行で区切り、1000以上はカンマなしで入れてください`);
    for (const p of t.split(',')) if (p) out.push(parseValue(p, 'R', base));
    if (out.length > MAX_R) throw new Error(`一度に計算できる抵抗は${MAX_R}個までです`);
  }
  if (out.length < 2) throw new Error('抵抗を2つ以上入れてください（空白で区切ります）');
  return out;
}

/** 合成抵抗。kind は 'series'（直列）か 'parallel'（並列）。V があれば、各抵抗の電圧・電流も出す。 */
export function combine(list, kind, V = null) {
  const R = kind === 'series' ? list.reduce((a, r) => a + r, 0) : 1 / list.reduce((a, r) => a + 1 / r, 0);
  if (V === null) return { R, I: null, P: null, parts: null };
  const I = V / R;
  const parts = list.map((r) => {
    const v = kind === 'series' ? I * r : V, i = kind === 'series' ? I : V / r;
    return { R: r, V: v, I: i, P: v * i };
  });
  return { R, I, P: V * I, parts };
}

/** 電力 P（W）を秒数 sec だけ使ったときの電力量。g（水のグラム数）があれば、上がる温度も出す（4.2J で1gが1℃）。 */
export function energy(P, sec, g = null) {
  const J = P * sec;
  return { J, Wh: J / 3600, rise: g === null ? null : J / (4.2 * g) };
}

/** 電力の欄。「6」「6W」のほか、「6V 1.5A」「100V×200mA」（電圧×電流）、「6V9W」（電熱線の表示）も W にする。 */
export function parsePower(text) {
  const s = readable(text).replace(/(電圧|電流)(が|は|:)?/g, '');
  const vi = s.match(/^(\d+(?:\.\d+)?)V[×*xX・,、]?(\d+(?:\.\d+)?)(m?)A$/);
  if (vi) return parseValue(String(Number(vi[1]) * Number(vi[2]) * (vi[3] ? 0.001 : 1)), 'P');
  const rated = s.match(/^\d+(?:\.\d+)?V[-‐−ー]?(\d+(?:\.\d+)?)W$/);
  return parseValue(rated ? rated[1] : s, 'P');
}

/** 時間の欄を分にする。「5」「5分」「300秒」。空欄は null。 */
export function parseMinutes(text) {
  const s = String(text).normalize('NFKC').replace(/\s/g, '');
  const both = s.match(/^(\d+)分(間)?(\d+)秒(間)?$/);
  if (both) return parseValue(String(Number(both[1]) + Number(both[3]) / 60), 't');
  const sec = /秒(間)?$/.test(s);
  const v = parseValue(s.replace(/(分|秒)間?$/, ''), 't');
  return v === null ? null : sec ? v / 60 : v;
}

/** 上昇温度の欄。「4」「4.2℃」。 */
export const parseRise = (text) => parseValue(String(text).replace(/[º˚゜]/g, '°').normalize('NFKC').replace(/\s/g, '').replace(/(°C|゚C|度)$/, ''), 'rise');

/**
 * 電熱線で水を温める実験。水の上昇温度は、電力と時間に比例し、水の量に反比例する（熱のにげ方は同じとする）。
 * base は実験の結果 { P, t, g, rise }、next は調べる条件で、4つのうち1つだけを null にすると、その値を出す。
 */
export function scale(base, next) {
  const keys = ['P', 't', 'g', 'rise'];
  if (keys.some((k) => base[k] === null)) throw new Error('実験の結果は、4つとも入れてください');
  const blank = keys.filter((k) => next[k] === null);
  if (blank.length !== 1) throw new Error('調べる条件は、求めたい欄を1つだけ空にしてください');
  const c = base.rise * base.g / (base.P * base.t); // 上昇温度 × 水の量 ÷（電力 × 時間）はいつも同じ
  const { P, t, g, rise } = next, key = blank[0];
  const value = key === 'rise' ? c * P * t / g : key === 'g' ? c * P * t / rise : key === 'P' ? rise * g / (c * t) : rise * g / (c * P);
  return { key, value };
}
