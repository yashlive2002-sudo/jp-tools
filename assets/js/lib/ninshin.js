// 出産予定日と妊娠週数。DOM に触らない純粋関数。日付は UTC のミリ秒。
// 最終月経の初日を0週0日とし、280日後（40週0日）を予定日とする。周期が28日でない人は、その差だけずらす。
// 胚移植：移植日＋266日−培養日数（受精を2週0日とみなす）。
import { addDays } from './dates.js';

export const METHODS = ['lmp', 'due', 'transfer'];
export function dueDate({ method, date, cycle = 28, culture = 5 }) {
  if (!Number.isFinite(date)) throw new Error('日付を入れてください');
  if (method === 'due') return date;
  if (method === 'transfer') {
    if (![2, 3, 5, 6].includes(culture)) throw new Error('培養の日数を選んでください');
    return addDays(date, 266 - culture);
  }
  if (!Number.isInteger(cycle) || cycle < 20 || cycle > 45) throw new Error('月経の周期は20〜45日で入れてください');
  return addDays(date, 280 + cycle - 28);
}
/** 予定日が due の人の、その日の週数。 */
export function weekOf(due, on) {
  const total = 280 - Math.round((due - on) / 86400000);
  return { total, weeks: Math.floor(total / 7), days: ((total % 7) + 7) % 7, month: Math.floor(total / 28) + 1 };
}
export const dayAt = (due, weeks, days = 0) => addDays(due, weeks * 7 + days - 280);

/** 日の十二支（0=子 … 10=戌）。2000年1月1日は戊午（6）。 */
export const branchOfDay = (t) => (((Math.round((t - Date.UTC(2000, 0, 1)) / 86400000) + 6) % 12) + 12) % 12;
/** 妊娠5か月（16週0日〜19週6日）の戌の日。 */
export function inuDays(due) {
  const from = dayAt(due, 16), out = [];
  for (let i = 0; i < 28; i++) { const t = addDays(from, i); if (branchOfDay(t) === 10) out.push(t); }
  return out;
}
/** 節目の一覧。[週, 日, 名前, 説明]。 */
export const EVENTS = [
  [8, 0, '妊娠3か月に入る', 'このころから母子健康手帳を受け取る人が多い'],
  [16, 0, '妊娠5か月に入る', '安産祈願（戌の日）をする人が多い'],
  [20, 0, '妊娠6か月に入る', '予定日までのちょうど半分'],
  [24, 0, '妊婦健診が2週に1回になる', '23週までは4週に1回'],
  [28, 0, '妊娠8か月に入る', '妊娠後期の始まり'],
  [36, 0, '妊婦健診が1週に1回になる', '出産まで続く'],
  [37, 0, '正期産に入る', '41週6日までの出産を正期産という'],
  [40, 0, '出産予定日', '前後2〜3週間の幅がある'],
  [42, 0, '過期産になる', '41週に入ったら、病院の指示を確かめる'],
];
