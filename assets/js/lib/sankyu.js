// 出産予定日と産休期間、出産手当金の目安。DOM に触らない純粋関数。日付は UTC のミリ秒。
//
// 出典（2026年12月に確認）:
// - 労働基準法第65条（産前6週間・多胎14週間、産後8週間、産後6週間経過後の就業）
//   https://www.mhlw.go.jp/web/t_doc?dataId=73022000&dataType=0&pageNo=1
// - 厚労省「働く女性の母性健康管理のために」（妊娠週数は最終月経の第1日目を0日とする。出産日当日は産前休業）
//   https://www.mhlw.go.jp/content/11900000/000563050.pdf
// - 協会けんぽ「出産手当金」「出産育児一時金」
//   https://www.kyoukaikenpo.or.jp/benefit/childbirth/001/
//   https://www.kyoukaikenpo.or.jp/benefit/childbirth/002/
// - 日本年金機構「産前産後休業期間中の保険料免除」（免除される月の数え方）
//   https://www.nenkin.go.jp/service/kounen/hokenryo/menjo/sankyu-menjo/20140509-02.html
import { kenpoGrade } from './tedori.js';
import { shobyoDaily, SHORT_CAP } from './shobyo.js';

const DAY = 86400000;

/** 出産育児一時金（子1人あたり。産科医療補償制度の加入機関で22週以降の出産）。 */
export const LUMP_SUM = 500000;

/** 最終月経の初日（0週0日）から、40週0日の出産予定日を出す。 */
export const dueFromLmp = (lmp) => lmp + 280 * DAY;

/** その日の妊娠週数。出産予定日が40週0日。 */
export function gestation(due, on) {
  const days = 280 - Math.round((due - on) / DAY);
  return { total: days, weeks: Math.floor(days / 7), days: ((days % 7) + 7) % 7 };
}

const month = (t) => { const d = new Date(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const monthParts = (n) => ({ year: Math.floor(n / 12), month: (n % 12) + 1 });

/**
 * @param {object} p
 * @param {number} p.due 出産予定日
 * @param {number} [p.birth] 実際の出産日。まだなら省略（予定日に出産したとして計算）
 * @param {boolean} [p.multiple] 多胎（双子以上）
 */
export function sankyuPlan({ due, birth, multiple = false }) {
  if (!Number.isFinite(due)) throw new Error('出産予定日を入れてください');
  if (due < Date.UTC(2025, 3, 1) || due > Date.UTC(2035, 11, 31)) throw new Error('出産予定日は2025年4月1日から2035年の間になるように入れてください');
  const born = Number.isFinite(birth) ? birth : due;
  if (born > due + 28 * DAY || born < due - 140 * DAY) throw new Error('実際の出産日が出産予定日から離れすぎています。日付を確認してください');
  const before = multiple ? 98 : 42;
  const preStart = due - (before - 1) * DAY;
  // 予定より早く産前休業の前に生まれた場合は、出産日から（出産日当日は産前休業に含む）。
  const start = Math.min(preStart, born);
  const postEnd = born + 56 * DAY;
  const days = Math.round((postEnd - start) / DAY) + 1;
  // 保険料の免除：開始日の属する月から、終了日の翌日の属する月の前月まで。
  const exemptFirst = month(start), exemptLast = month(postEnd + DAY) - 1;
  return {
    due,
    born,
    preStart,
    start,
    postStart: born + DAY,
    earliestReturn: born + 43 * DAY, // 産後6週間の翌日
    postEnd,
    ikujiStart: born + 57 * DAY,
    days,
    preDays: days - 56,
    exempt: { first: monthParts(exemptFirst), last: monthParts(exemptLast), count: exemptLast - exemptFirst + 1 },
  };
}

/** 出産手当金の目安。産休の全期間、給料が出ない場合。 */
export function teate({ monthly, days, short = false }) {
  if (!Number.isFinite(monthly) || monthly <= 0) throw new Error('月給を入れてください');
  const own = kenpoGrade(monthly).standard;
  const standard = short ? Math.min(own, SHORT_CAP) : own;
  const daily = shobyoDaily(standard);
  return { standard, daily, total: daily * days };
}
