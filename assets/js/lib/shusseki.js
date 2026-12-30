// インフルエンザ・新型コロナの出席停止の日数。DOM に触らない純粋関数。日付は UTC の0時のミリ秒。
//
// 出典（2026年12月に確認）:
// - 学校保健安全法施行規則 第19条の期間（厚生労働省「令和8年度 急性呼吸器感染症総合対策に関するQ&A」Q18、中野区「学校感染症と出席停止の期間の基準」）
// - 数え方：発症した日・解熱した日は数えず、翌日を1日目とする（保育所における感染症対策ガイドライン 2018年改訂版、中野区）
import { addDays, daysBetween } from './dates.js';

/** after：発症した後に休む日数。well：解熱（軽快）した後に休む日数。[小学生以上, 幼児] */
export const RULES = {
  flu: { name: 'インフルエンザ', after: 5, well: [2, 3], word: '解熱' },
  covid: { name: '新型コロナ', after: 5, well: [1, 1], word: '症状軽快' },
};

/** 発症した日を0日目として、何日目から登校できるか。wellDay は解熱（軽快）した日が何日目か。 */
export function returnDay(kind, infant, wellDay) {
  const r = RULES[kind];
  return Math.max(r.after, wellDay + r.well[infant ? 1 : 0]) + 1;
}

/**
 * onset：発症した日。well：解熱（軽快）した日（まだなら null）。
 * from：登校できる最初の日（well が null なら、いちばん早い場合）。limit：その日に間に合う、いちばん遅い解熱（軽快）の日。
 * rows：発症した日から登校できる日までの [日付, 発症後の日数, 解熱後の日数か null, 休むか]。
 */
export function suspension({ kind, infant = false, onset, well = null }) {
  const r = RULES[kind];
  if (!r) throw new Error('病気を選んでください');
  if (onset === null) throw new Error('発症した日を入れてください');
  const w = well === null ? null : daysBetween(onset, well);
  if (w !== null && w < 0) throw new Error(`${r.word}した日は、発症した日より後にしてください`);
  if (w !== null && w > 60) throw new Error(`発症した日から${r.word}した日までが長すぎます。日付を確かめてください`);
  const n = returnDay(kind, infant, w ?? 0), last = r.after - r.well[infant ? 1 : 0];
  return {
    from: addDays(onset, n), days: n, limit: addDays(onset, last), estimate: w === null, byOnset: w === null || w <= last,
    rows: Array.from({ length: n + 1 }, (_, i) => ({ t: addDays(onset, i), n: i, well: w === null || i < w ? null : i - w, off: i < n })),
  };
}
