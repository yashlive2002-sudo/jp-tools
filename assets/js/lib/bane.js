// ばね（フックの法則）と浮力の計算（中学理科）。DOM に触らない純粋関数。
const MAX = 1e6;

/** 「２．５N」「300g」「12㎝」を数にする。単位は欄の横の表示に合わせて外すだけ。空欄は null。 */
export function parseNum(text, name) {
  const s = String(text).normalize('NFKC').replace(/[\s,]/g, '').toLowerCase().replace(/(g\/cm\^?3|cm\^?3|ml|cm|n|g)$/, '');
  if (s === '') return null;
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) throw new Error(`${name}の「${String(text).slice(0, 16)}」が読めません。0以上の数字で入れてください`);
  const v = Number(s);
  if (v > MAX) throw new Error(`${name}が大きすぎます`);
  return v;
}

const clean = (v) => Number(v.toPrecision(12));
const oneOf = (f, x, a, b) => {
  if ((f === null) === (x === null)) throw new Error(`「${a}」と「${b}」は、どちらか片方だけ入れてください`);
};

/** 伸びは力に比例する。力 f0 のとき伸び x0（cm）のばねで、力 f のときの伸び、または伸び x のときの力を出す。力の単位は N でも g でも、そろっていればよい。 */
export function spring({ f0 = null, x0 = null, f = null, x = null }) {
  if (f0 === null || x0 === null) throw new Error('基準になる「力」と「伸び」を入れてください');
  if (!(f0 > 0) || !(x0 > 0)) throw new Error('基準の力と伸びは0より大きい数にしてください');
  oneOf(f, x, '力', '伸び');
  return f !== null ? { found: 'x', f, x: clean((x0 * f) / f0), f0, x0 } : { found: 'f', f: clean((f0 * x) / x0), x, f0, x0 };
}

/** 2回の測定（力と、ばね全体の長さ cm）から自然の長さと、力1あたりの伸びを出す。f か length を入れると、その残りも出す。 */
export function naturalLength({ f1 = null, l1 = null, f2 = null, l2 = null, f = null, length = null }) {
  if ([f1, l1, f2, l2].includes(null)) throw new Error('2回分の「力」と「ばね全体の長さ」を入れてください');
  if (f1 === f2) throw new Error('2回の力は、ちがう値にしてください');
  const per = clean((l2 - l1) / (f2 - f1));
  if (!(per > 0)) throw new Error('力が大きいほうの長さが、長くなるように入れてください');
  const natural = clean(l1 - per * f1);
  if (natural < 0) throw new Error('自然の長さがマイナスになります。2回の数字を確かめてください');
  if (f !== null && length !== null) throw new Error('求める側の「力」と「長さ」は、どちらか片方だけ入れてください');
  if (length !== null && length < natural) throw new Error(`長さは、自然の長さ（${natural}cm）以上にしてください`);
  const r = { per, natural };
  if (f !== null) return { ...r, f, length: clean(natural + per * f), found: 'length' };
  if (length !== null) return { ...r, length, f: clean((length - natural) / per), found: 'f' };
  return r;
}

/** ばねばかりの値（N）の差が浮力。 */
export function buoyancyByScale({ air = null, water = null }) {
  if (air === null || water === null) throw new Error('空気中と水中の、ばねばかりの値を入れてください');
  if (water > air) throw new Error('水中の値は、空気中の値以下になります');
  return { force: clean(air - water) };
}

/**
 * 液体の中に沈んでいる部分の体積 v（cm³）から浮力（N）を出す。100g の重さ＝1N。
 * air（空気中のばねばかりの値 N）を入れると、液体中の値も出す。重さより浮力が大きいと floats。
 */
export function buoyancyByVolume({ v = null, density = 1, air = null }) {
  if (v === null) throw new Error('液体の中にある部分の体積を入れてください');
  if (density === null || !(density > 0)) throw new Error('液体の密度は0より大きい数で入れてください');
  const force = clean((density * v) / 100);
  if (air === null) return { force };
  const floats = force > air;
  return { force, floats, water: floats ? 0 : clean(air - force) };
}
