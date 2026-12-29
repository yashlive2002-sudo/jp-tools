// 力学的エネルギー（中3理科）。DOM に触らない純粋関数。摩擦や空気の抵抗は考えない。
const EPS = 1e-9;
const UNIT = { m: 1, cm: 0.01 };
export const fmt = (v) => v.toLocaleString('ja-JP', { maximumSignificantDigits: 4 });

/**
 * 「20、15、C=5cm、0」を、点の一覧にする。高さは m。単位がない数は unit とみなす。
 * 名前がない点には、書いた順に「点1」「点2」…を付ける。
 */
export function parsePoints(text, unit = 'cm') {
  const s = String(text).normalize('NFKC').replace(/\s*([=:])\s*/g, '$1').replace(/\s+(cm|m)(?![a-z])/gi, '$1');
  const items = s.split(/[\s,、;]+/).filter(Boolean);
  if (items.length > 12) throw new Error('調べる点は12個までにしてください');
  return items.map((item, i) => {
    const m = item.match(/^(?:([^\d=:.<>&"'+-]{1,6})[=:]?)?(\d+(?:\.\d*)?|\.\d+)(cm|m)?$/i);
    if (!m) throw new Error(`調べる点の「${item.slice(0, 12)}」が読めません。高さを数字で区切って入れてください（例：15、10、0 や B=15、C=0）`);
    return { name: m[1] ?? `点${i + 1}`, h: Number(m[2]) * UNIT[(m[3] ?? unit).toLowerCase()] };
  });
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** 2つの量（0以上）の比を「3：1」の形にする。簡単な整数の比にならないときは null。 */
export function ratio(a, b) {
  if (!(a >= 0 && b >= 0 && a + b > 0)) return null;
  const t = a + b;
  // a / (a+b) を、分母が1000までの分数にする
  for (let d = 1; d <= 1000; d++) {
    const n = Math.round(a / t * d);
    if (Math.abs(a / t - n / d) < EPS) {
      const g = gcd(n, d - n);
      return [n / g, (d - n) / g];
    }
  }
  return null;
}

/**
 * 高さ start で静かに手を離した物体が、高さ h の点を通るときの、位置エネルギーと運動エネルギー。
 * 高さは基準面から m。share は、はじめの位置エネルギーを1としたときの位置エネルギーの割合。
 */
export function atHeight(start, h) {
  if (!(start > 0)) throw new Error('手を離す高さは、0より大きい数で入れてください');
  if (h > start * (1 + EPS)) throw new Error('手を離した高さより高い点には、とどきません（力学的エネルギーが足りません）');
  const share = Math.min(1, h / start);
  return { share, drop: Math.max(0, start - h) };
}

/** 重さ weight（N）の物体の位置エネルギー（J）。 */
export const potential = (weight, h) => weight * h;

/** 高さが drop（m）下がったときの速さ（m/s）。はじめの速さは0。 */
export const speed = (drop, g = 9.8) => Math.sqrt(2 * g * drop);

/**
 * 小球を転がして木片に当てる実験。木片の移動距離は、小球の質量と高さの両方に比例する。
 * base は { m, h, d }（1回目の結果）、next は m・h・d のうち2つ（残りの1つは null）。
 */
export function block(base, { m = null, h = null, d = null }) {
  const r = { m, h, d };
  const blank = Object.keys(r).filter((k) => r[k] === null);
  if (blank.length !== 1) throw new Error('2回目は、3つのうち2つを入れて、求めたい1つを空欄にしてください');
  const k = base.d / (base.m * base.h);
  const found = blank[0];
  if (found === 'd') r.d = k * r.m * r.h;
  else if (found === 'h') r.h = r.d / (k * r.m);
  else r.m = r.d / (k * r.h);
  return { ...r, found };
}
