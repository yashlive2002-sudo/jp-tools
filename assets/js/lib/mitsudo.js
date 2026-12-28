// 密度・圧力・仕事と仕事率の計算。DOM に触らない純粋関数。
const MIN = 1e-9, MAX = 1e12;

/** 単位ごとの、基本の単位（g・cm³・g/cm³・N・m²・Pa・m・秒・J・W）への倍率。 */
const UNITS = {
  mass: { mg: 1e-3, g: 1, kg: 1000, t: 1e6 },
  volume: { cm3: 1, cc: 1, ml: 1, l: 1000, m3: 1e6 },
  density: { 'g/cm3': 1, 'g/ml': 1, 'kg/m3': 1e-3 },
  force: { n: 1, kn: 1000 },
  area: { mm2: 1e-6, cm2: 1e-4, m2: 1 },
  pressure: { pa: 1, hpa: 100, kpa: 1000, 'n/m2': 1, 'n/cm2': 1e4 },
  distance: { mm: 1e-3, cm: 0.01, m: 1, km: 1000 },
  time: { s: 1, '秒': 1, '分': 60, '時間': 3600 },
  work: { j: 1, kj: 1000 },
  power: { w: 1, kw: 1000 },
};
const LENGTH = { mm: 0.1, cm: 1, m: 100 }; // cm への倍率（「たて×横」の辺の長さ用）
const NAMES = { mass: '質量', volume: '体積', density: '密度', force: '力の大きさ', area: '面積', pressure: '圧力', distance: '距離', time: '時間', work: '仕事', power: '仕事率' };
const EXAMPLE = { mass: '54、1.5kg', volume: '20、2×3×4', density: '2.7', force: '3、500g', area: '20、4×5', pressure: '1500', distance: '2、50cm', time: '5、1分', work: '6', power: '1.2' };

/** 有効数字6けたまで。 */
export const fmt = (v) => v.toLocaleString('ja-JP', { maximumSignificantDigits: 6 });

const bad = (kind, s) => new Error(`${NAMES[kind]}の「${s.slice(0, 16)}」が読めません。数字で入れてください（例：${EXAMPLE[kind]}）`);
const NUM = '(\\d{1,3}(?:,\\d{3})+(?:\\.\\d*)?|\\d+(?:\\.\\d*)?|\\.\\d+)';
const toNum = (t) => Number(t.replace(/,/g, ''));

function check(v, kind) {
  if (!(v > 0)) throw new Error(`${NAMES[kind]}は0より大きい数で入れてください`);
  if (v < MIN || v > MAX) throw new Error(`${NAMES[kind]}が大きすぎるか、小さすぎます`);
  return v;
}

/**
 * 「1.5kg」「２０cm³」「4cm×5cm」を基本の単位の数にする。空欄は null。
 * 単位が書いてなければ unit（選んだ単位）を使う。書いてあれば、そちらを優先する。
 * 力の欄の g・kg は質量とみなし、gravity（1kg にはたらく重力の N）をかける。
 */
export function parseValue(text, kind, unit, gravity = 10) {
  const s = String(text).normalize('NFKC').replace(/\s/g, '').toLowerCase().replace(/\^/g, '');
  if (s === '') return null;
  if ((kind === 'area' || kind === 'volume') && /[×x*]/.test(s)) return check(product(s, kind, unit), kind);
  const m = s.match(new RegExp(`^${NUM}(.*)$`));
  if (!m) throw bad(kind, s);
  const u = m[2] || unit.toLowerCase(), n = toNum(m[1]);
  if (kind === 'force' && Object.hasOwn(UNITS.mass, u)) return check(n * UNITS.mass[u] / 1000 * gravity, kind);
  if (!Object.hasOwn(UNITS[kind], u)) throw bad(kind, s);
  return check(n * UNITS[kind][u], kind);
}

/** 「たて×横」は面積、「たて×横×高さ」は体積。辺の単位は mm・cm・m。 */
function product(s, kind, unit) {
  const need = kind === 'area' ? 2 : 3;
  const parts = s.split(/[×x*]/).map((p) => p.match(new RegExp(`^${NUM}(mm|cm|m)?$`)));
  if (parts.length !== need || parts.some((p) => !p)) throw new Error(`${NAMES[kind]}は、${kind === 'area' ? '「4×5」のように2つの長さ' : '「2×3×4」のように3つの長さ'}を×でつないでください`);
  const written = [...new Set(parts.map((p) => p[2]).filter(Boolean))];
  // 単位を書いていない辺は、書いてある単位（1種類のとき）か、選んだ単位の長さとして読む
  if (written.length > 1 && parts.some((p) => !p[2])) throw new Error('辺の単位が混ざっています。すべての辺に単位を書いてください');
  const fallback = written[0] ?? (/^(mm|m)[23]$/.test(unit) ? unit.slice(0, -1) : 'cm');
  const cm = parts.reduce((a, p) => a * toNum(p[1]) * LENGTH[p[2] ?? fallback], 1);
  return kind === 'area' ? cm * 1e-4 : cm;
}

/** a ＝ b × c の関係で、2つから残り1つを出す。 */
function solve3(o, [whole, b, c], names) {
  const given = [whole, b, c].filter((k) => o[k] !== null);
  if (given.length < 2) throw new Error(`${names}のうち、2つを入れてください`);
  if (given.length > 2) throw new Error('入れるのは2つだけです。求めたい欄は空にしてください');
  const r = { ...o };
  if (r[whole] === null) r[whole] = r[b] * r[c];
  else if (r[b] === null) r[b] = r[whole] / r[c];
  else r[c] = r[whole] / r[b];
  r.found = [whole, b, c].find((k) => o[k] === null);
  return r;
}

/** 質量 m（g）＝ 密度 d（g/cm³）× 体積 v（cm³） */
export const density = ({ m = null, v = null, d = null }) => solve3({ m, v, d }, ['m', 'd', 'v'], '質量・体積・密度');

/** 力 F（N）＝ 圧力 p（Pa）× 面積 a（m²） */
export const pressure = ({ F = null, a = null, p = null }) => solve3({ F, a, p }, ['F', 'p', 'a'], '力・面積・圧力');

/** 仕事 W（J）＝ 力 F（N）× 距離 s（m）。時間 t（秒）があれば仕事率 P（W）も出す。 */
export function work(F, s, t = null) {
  const J = F * s;
  return { J, W: t === null ? null : J / t };
}
