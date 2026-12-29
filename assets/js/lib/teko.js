// てこ・滑車・斜面（仕事の原理）の計算。DOM に触らない純粋関数。
// 力は N、距離と高さは m。道具の摩擦は考えない。
const EPS = 1e-9;

/**
 * てこのつり合い：力点の力 f1 × 支点からの距離 a1 ＝ 作用点の重さ f2 × 距離 a2。
 * 4つのうち3つを入れる（残りは null）。棒の重さは考えない。
 */
export function lever({ f1 = null, a1 = null, f2 = null, a2 = null }) {
  const r = { f1, a1, f2, a2 };
  const blank = Object.keys(r).filter((k) => r[k] === null);
  if (blank.length !== 1) throw new Error('4つのうち3つを入れて、求めたい1つを空欄にしてください');
  const found = blank[0];
  if (found === 'f1') r.f1 = f2 * a2 / a1;
  else if (found === 'a1') r.a1 = f2 * a2 / f1;
  else if (found === 'f2') r.f2 = f1 * a1 / a2;
  else r.a2 = f1 * a1 / f2;
  return { ...r, found, moment: r.f1 * r.a1 };
}

/** てこで作用点を h だけ持ち上げるとき、力点が下がる高さと仕事。 */
export const leverWork = ({ f1, a1, a2 }, h) => ({ d: h * a1 / a2, J: f1 * h * a1 / a2 });

/**
 * 滑車。ropes は、荷物と動滑車を支えているひもの本数（定滑車だけなら1、動滑車1個なら2）。
 * weight は荷物の重さ、pulley は動滑車の重さの合計、h は持ち上げる高さ。
 */
export function pulley({ weight, ropes, pulley: own = 0, h }) {
  if (!Number.isInteger(ropes) || ropes < 1 || ropes > 12) throw new Error('ひもの本数は1〜12本で選んでください');
  if (ropes === 1 && own > 0) throw new Error('定滑車だけのときは、動滑車の重さは空欄にしてください');
  const force = (weight + own) / ropes, pull = h * ropes;
  return { force, pull, J: force * pull, load: weight * h };
}

/** なめらかな斜面。length（斜面にそって引く距離）は、高さ h 以上。 */
export function slope({ weight, h, length }) {
  if (length < h * (1 - EPS)) throw new Error('斜面の長さは、高さより長くしてください');
  return { force: weight * Math.min(1, h / length), pull: length, J: weight * h };
}
