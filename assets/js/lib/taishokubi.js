// 退職日を「月末」にするか「月末の前日」にするかで、辞める月の社会保険料がどう変わるか。DOM に触らない純粋関数。金額は円。令和8年度。
// 出典（2026年12月に原文を確認）：日本年金機構「退職した従業員の保険料の徴収」（喪失日は退職日の翌日。保険料は喪失した月の前の月まで。
// 退職月の賞与は、月末に退職する場合を除き対象外）、「会社を退職したときの国民年金の手続き」。料率は tedori.js・ninikeizoku.js・kokuho.js・kokunen.js。
import { calcTedori, nenkinGrade } from './tedori.js';
import { bonus as bonusShaho } from './shakaihoken.js';
import { nini } from './ninikeizoku.js';
import { kokuho, CITIES } from './kokuho.js';
import { PREMIUM_R8 } from './kokunen.js';

export const AGES = { a20: '20〜39歳', a40: '40〜59歳', a60: '60〜64歳', a65: '65〜69歳', a70: '70〜74歳' };
export const AFTER = { kokuho: '国民健康保険に入る', nini: '会社の健康保険を続ける（任意継続）', spouse: '配偶者の扶養に入る', family: '親や子の扶養に入る', next: '同じ月のうちに次の会社へ入る' };
const BAND = { a20: 'under40', a40: '40to64', a60: '40to64', a65: '65to69', a70: '70over' };
const DAY = 864e5;
/** 'YYYY-MM' の月末と、その前の日（UTC の0時のミリ秒）。 */
export function ends(month) {
  const m = /^(\d{4})-(\d{2})$/.exec(month || ''); if (!m || +m[2] < 1 || +m[2] > 12) throw new Error('辞める月を入れてください');
  const end = Date.UTC(+m[1], +m[2], 0); return { end, before: end - DAY };
}
/** 会社の保険料がかかる最後の月（喪失日＝退職日の翌日が入る月の、前の月）を、1日の日付で返す。 */
export function lastMonth(day) { const d = new Date(day + DAY); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1); }
/** 国保の1か月分の目安（中野区・前の年の年収が月給の12か月分・扶養の配偶者がいれば2人）。 */
export function kokuhoGuess({ pay, age, spouse = false }) {
  const g = age === 'a20' ? 'adult' : age === 'a40' || age === 'a60' ? 'mid' : 'senior', people = [{ age: g, salary: pay * 12 }]; if (spouse) people.push({ age: g });
  return kokuho({ people, rates: CITIES.nakano }).month;
}
/**
 * 辞める月の1か月分を比べる。spouse は扶養している20〜59歳の配偶者がいるか。kokuhoMonth は国保の1か月分（null なら目安）。
 */
export function leave({ month, pay, bonus = 0, pref, age, after, kokuhoMonth = null, spouse = false }) {
  const { end, before } = ends(month);
  if (!Number.isFinite(pay) || pay <= 0 || pay > 1e8) throw new Error('月給を入れてください（1億円まで）');
  if (!Number.isFinite(bonus) || bonus < 0 || bonus > 1e8) throw new Error('賞与は0円〜1億円で入れてください');
  if (!AGES[age]) throw new Error('年齢を選んでください'); if (!AFTER[after]) throw new Error('辞めたあとの予定を選んでください');
  if (after === 'kokuho' && kokuhoMonth !== null && !(kokuhoMonth >= 0 && kokuhoMonth <= 200000)) throw new Error('国保の1か月分は、0円〜20万円で入れてください');
  const t = calcTedori({ pay, pref, age: BAND[age], year: 2026 }), kenpo = t.kenko + t.shienkin, nenkin = t.nenkinPremium;
  const bl = bonus > 0 ? bonusShaho({ amount: bonus, pref, age: BAND[age] }).list : [], b = (k) => bl.find((x) => x.key === k)?.self ?? 0;
  const bonusHo = b('kenko') + b('shien') + b('nenkin');
  const a = { kenpo, nenkin, bonus: bonusHo, total: kenpo + nenkin + bonusHo };
  const young = age === 'a20' || age === 'a40', wife = spouse && age !== 'a65' && age !== 'a70' && after !== 'spouse' && after !== 'next';
  const z = { kenpo: 0, nenkin: 0, spouse: wife ? PREMIUM_R8 : 0 };
  if (after === 'next') { z.kenpo = kenpo; z.nenkin = nenkin; } else {
    if (after === 'nini') z.kenpo = nini({ pay, pref, kaigo: BAND[age] === '40to64' }).month;
    if (after === 'kokuho') z.kenpo = kokuhoMonth ?? kokuhoGuess({ pay, age, spouse });
    if (young && after !== 'spouse') z.nenkin = PREMIUM_R8;
  }
  z.total = z.kenpo + z.nenkin + z.spouse;
  // 厚生年金を1か月多く払うと増える年金（年額）。5.481/1000
  const base = nenkin ? nenkinGrade(pay).standard + Math.min(Math.floor(bonus / 1000) * 1000, 1500000) : 0;
  const gain = after === 'next' ? Math.floor(((base - (nenkin ? nenkinGrade(pay).standard : 0)) * 5.481) / 1000) : Math.floor((base * 5.481) / 1000);
  return { end, before, a, b: z, diff: a.total - z.total, gain, guess: after === 'kokuho' && kokuhoMonth === null };
}
