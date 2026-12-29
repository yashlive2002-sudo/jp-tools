// 化学変化と質量（金属の酸化）の計算。中学2年の理科。DOM に触らない純粋関数。質量は g。
// ratio は [金属, 酸素] の質量の比。酸化物は、その和（質量保存の法則）。

/** 中学の問題でよく使う比。実際の値は、問題の表やグラフを優先する。 */
export const PRESETS = {
  cu: { metal: '銅', oxide: '酸化銅', ratio: [4, 1] },
  mg: { metal: 'マグネシウム', oxide: '酸化マグネシウム', ratio: [3, 2] },
};
const MAX = 1e6, EPS = 1e-9;
const normalize = (s) => String(s).normalize('NFKC').replace(/グラム/g, 'g').trim();

/** 四捨五入して有効数字4けたまで。 */
export const fmt = (v) => v.toLocaleString('ja-JP', { maximumSignificantDigits: 4 });

/** 「1.2」「１．２ｇ」を数にする。空欄は null。 */
export function parseNumber(text, label) {
  const s = normalize(text).replace(/\s/g, '').replace(/g$/i, '');
  if (s === '') return null;
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) throw new Error(`${label}の「${s.slice(0, 16)}」が読めません。数字で入れてください（例：1.2）`);
  const v = Number(s);
  if (!(v > 0) || v > MAX) throw new Error(`${label}は、0より大きく100万までの数で入れてください`);
  return v;
}

function checkRatio([a, b]) {
  if (!(a > 0 && b > 0 && a <= MAX && b <= MAX)) throw new Error('金属と酸素の比は、0より大きい数で入れてください');
}

/** 金属・酸素・酸化物のどれか1つの質量から、残りを出す。 */
export function byRatio([a, b], known, x) {
  checkRatio([a, b]);
  if (x === null) throw new Error('質量を入れてください');
  const part = { metal: a, oxygen: b, oxide: a + b }[known];
  const u = x / part;
  return { metal: u * a, oxygen: u * b, oxide: u * (a + b) };
}

/** 金属を加熱して、一部だけが反応した場合。before は金属、after は加熱後の全体の質量。 */
export function partial([a, b], before, after) {
  checkRatio([a, b]);
  if (before === null || after === null) throw new Error('加熱前と加熱後の質量を入れてください');
  const full = before * (a + b) / a;
  if (after < before - EPS) throw new Error('加熱後の質量は、加熱前より小さくなりません（酸素が結びつくと増えます）');
  if (after > full * (1 + EPS)) throw new Error(`増えすぎです。金属がすべて反応しても ${fmt(full)} g までです。比か質量を確かめてください`);
  const oxygen = Math.max(0, after - before);
  const reacted = Math.min(before, oxygen * a / b);
  const rest = before - reacted < before * EPS ? 0 : before - reacted;
  return { oxygen, reacted, rest, oxide: reacted + oxygen, rate: reacted / before, full };
}

/** k に近い、かんたんな整数の比（差が3%以内で、分母がいちばん小さいもの）。なければ null。 */
export function simpleRatio(k) {
  for (let q = 1; q <= 10; q++) {
    const p = Math.round(k * q);
    if (p >= 1 && p <= 100 && Math.abs(p / q - k) / k <= 0.03) return [p, q];
  }
  return null;
}

/**
 * 「金属の質量 加熱後の質量」の表から、金属：酸素の比を出す。
 * 1行に1組（縦の表）か、2行に3つ以上ずつ（横の表）。数字のない行と、行の頭の見出しは読み飛ばす。
 */
export function fromTable(text) {
  const rows = normalize(text).split('\n')
    .map((line) => (line.replace(/[（(][^）)]*[）)]/g, ' ').match(/\d*\.?\d+/g) || []).map(Number))
    .filter((r) => r.length);
  let pairs;
  if (rows.length === 2 && rows[0].length >= 3 && rows[0].length === rows[1].length) pairs = rows[0].map((v, i) => [v, rows[1][i]]);
  else {
    if (rows.some((r) => r.length !== 2)) throw new Error('1行に「金属の質量　加熱後の質量」の2つを入れてください');
    pairs = rows;
  }
  if (!pairs.length) throw new Error('表の数字を入れてください');
  if (pairs.length > 100) throw new Error('100組までにしてください');
  const list = pairs.map(([before, after]) => {
    if (!(before > 0 && after <= MAX)) throw new Error('質量は、0より大きく100万までの数で入れてください');
    if (!(after > before)) throw new Error(`「${before} と ${after}」は、加熱後が増えていません。左に金属、右に加熱後の質量を入れてください`);
    return { before, after, oxygen: after - before, k: before / (after - before) };
  });
  const k = list.reduce((s, r) => s + r.before, 0) / list.reduce((s, r) => s + r.oxygen, 0);
  // ほかと1割以上ちがう組は、十分に加熱できていないなどの可能性がある
  const sorted = list.map((r) => r.k).sort((x, y) => x - y), mid = sorted[Math.floor((sorted.length - 1) / 2)];
  const odd = list.filter((r) => Math.abs(r.k - mid) / mid > 0.1);
  return { list, k, simple: simpleRatio(k), odd };
}
