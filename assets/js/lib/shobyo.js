// 健康保険の傷病手当金の目安（協会けんぽの場合）。DOM に触らない純粋関数。日付は UTC のミリ秒。
//
// 出典（2026年12月に確認）:
// - 協会けんぽ「傷病手当金」（条件、支給額の計算と端数処理、加入12か月未満の場合、資格喪失後の継続給付）
//   https://www.kyoukaikenpo.or.jp/benefit/injury_and_sickness_allowance/
// - 厚労省事務連絡のQ&A（支給期間は支給開始日から暦で1年6か月を数えた日数）
//   https://www.mhlw.go.jp/web/t_doc?dataId=00tc6287&dataType=1&pageNo=1
import { addMonths } from './yukyu.js';
import { kenpoGrade } from './tedori.js';

const DAY = 86400000;

/** 加入12か月未満のときに比べる額（支給開始日が2025年4月1日以降の場合）。 */
export const SHORT_CAP = 320000;

/** 1日あたりの支給額。平均の標準報酬月額÷30（10円未満四捨五入）×2/3（1円未満四捨五入）。 */
export function shobyoDaily(standard) {
  const base = Math.round(standard / 300) * 10;
  return Math.round((base * 2) / 3);
}

/**
 * 休み始めの日から連続して休む場合の目安。
 * @param {object} p
 * @param {number} p.monthly 月給（通勤手当などを含む総支給・賞与を除く）
 * @param {number} p.start 休み始めた日
 * @param {number} p.end 休む最後の日
 * @param {boolean} [p.short] いまの健康保険の加入が12か月未満
 * @param {number} [p.pay] 休んでいる日について支払われる給料の1日あたりの額
 *  健保法108条・協会けんぽ: 給料が傷病手当金より少なければ差額を支給。多ければ支給せず、
 *  その期間は支給期間（通算1年6か月）が減らない（厚労省の通算化のQ&A 問5）。
 */
export function shobyoPlan({ monthly, start, end, short = false, pay = 0 }) {
  if (!Number.isFinite(monthly) || monthly <= 0) throw new Error('月給を入れてください');
  if (!Number.isFinite(start)) throw new Error('休み始めた日を入れてください');
  if (!Number.isFinite(end)) throw new Error('休む最後の日を入れてください');
  if (start < Date.UTC(2025, 3, 1) || start > Date.UTC(2035, 11, 31)) throw new Error('休み始めた日は2025年4月1日から2035年の間で入れてください');
  if (!(Number.isFinite(pay) && pay >= 0 && pay <= 1e7)) throw new Error('休んでいる間の給料は0円以上で入れてください');
  if (end < start) throw new Error('休む最後の日は、休み始めた日以降にしてください');
  const own = kenpoGrade(monthly).standard;
  const standard = short ? Math.min(own, SHORT_CAP) : own;
  const daily = shobyoDaily(standard);
  // 最初の連続3日間は待期。4日目から支給。
  const payStart = start + 3 * DAY;
  const maxDays = Math.round((addMonths(payStart, 18) - payStart) / DAY);
  const wanted = Math.max(0, Math.round((end - payStart) / DAY) + 1);
  // 支給される1日あたりの額（給料があれば差額）
  const perDay = Math.max(0, daily - Math.round(pay));
  const blocked = perDay === 0 && wanted > 0;
  const days = perDay ? Math.min(wanted, maxDays) : 0;
  return {
    standard,
    daily,
    perDay,
    blocked,
    month: perDay * 30,
    payStart,
    payEnd: days ? payStart + (days - 1) * DAY : null,
    days,
    maxDays,
    capped: perDay > 0 && wanted > maxDays,
    total: perDay * days,
  };
}
