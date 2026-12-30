// 大学入学共通テストの得点率と、傾斜配点・二次試験で必要な点。DOM に触らない純粋関数。
// 満点（令和9年度）：国語200、外国語リーディング100・リスニング100、情報100、ほかは1科目100（大学入試センターの説明資料・文部科学省の実施要項）。

export const SUBJECTS = [
  ['kokugo', '国語', 200], ['reading', '英語（読む）', 100], ['listening', '英語（聞く）', 100],
  ['math1', '数学①', 100], ['math2', '数学②', 100], ['shakai1', '地歴・公民①', 100], ['shakai2', '地歴・公民②', 100],
  ['rika1', '理科①', 100], ['rika2', '理科②', 100], ['joho', '情報', 100],
];

/** 四捨五入して小数第2位まで。 */
export const fmt = (v) => (Math.round((v + Number.EPSILON) * 100) / 100 + 0).toLocaleString('ja-JP', { maximumFractionDigits: 2 });

/** 「150」「１５０点」を数にする。空欄は null。 */
export function parsePoint(text, name, max) {
  const s = String(text).normalize('NFKC').replace(/[\s,]/g, '').replace(/点$/, '');
  if (s === '') return null;
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) throw new Error(`${name}の「${s.slice(0, 12)}」が読めません。0以上の数字で入れてください`);
  if (Number(s) > max) throw new Error(`${name}は${max.toLocaleString('ja-JP')}点までです`);
  return Number(s);
}

/**
 * scores・weights は { 科目: 点 }（空欄は null）。得点が空欄の科目は使わない。
 * weights は大学の配点（空欄なら満点のまま。0なら、その科目は合計に入れない）。
 */
export function total(scores, weights = {}) {
  const rows = SUBJECTS.filter(([k]) => (scores[k] ?? null) !== null).map(([key, name, full]) => {
    const score = scores[key], weight = weights[key] ?? full;
    if (score > full) throw new Error(`${name}は${full}点満点です`);
    return { key, name, full, score, weight, point: score * weight / full };
  });
  if (!rows.length) throw new Error('受けた科目の得点を入れてください');
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  const r = { rows, score: sum('score'), full: sum('full'), point: sum('point'), max: sum('weight') };
  if (!(r.max > 0)) throw new Error('大学の配点が全部0です');
  return { ...r, rate: r.score / r.full * 100, weightedRate: r.point / r.max * 100 };
}

/**
 * 共通テストの点 point（満点 max）を compress 点満点に直し（空欄なら max のまま）、
 * 二次の満点 second と目標の総合点 goal から、二次で必要な点を出す。
 */
export function needed({ point, max, compress = null, second, goal }) {
  const base = compress ?? max;
  if (!(base > 0)) throw new Error('共通テストの満点は、0より大きい数で入れてください');
  if (!(second > 0)) throw new Error('二次試験の満点を入れてください');
  if (goal > base + second) throw new Error(`目標の総合点が、満点（${fmt(base + second)}点）より大きくなっています`);
  const kyotsu = point * base / max, need = Math.max(0, goal - kyotsu);
  return { kyotsu, base, all: base + second, need, rate: need / second * 100, possible: need <= second + 1e-9 };
}
