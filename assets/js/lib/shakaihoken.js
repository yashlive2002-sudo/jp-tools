// 社会保険料（本人と会社の負担）と標準報酬月額。DOM に触らない純粋関数。金額は円。令和8年度。
// 出典（2026年12月に原文を確認）：協会けんぽ「令和8年度保険料額表」（47支部の全等級と突き合わせ）、
// 日本年金機構「定時決定（算定基礎届）」「随時改定（月額変更届）」、厚生労働省「令和8年度 雇用保険料率のご案内」。
import { KENPO_RATES_R8, KAIGO_RATE, SHIENKIN_RATE, KOSEI_NENKIN_RATE, STEPS, kenpoGrade, nenkinGrade } from './tedori.js';
import { yenText } from './suji.js';

/** 子ども・子育て拠出金率（会社だけが払う。0.01%単位）。 */
export const KYOSHUTSU_RATE = 36;
/** 雇用保険料率 [本人, 会社]（1万分の1単位）。 */
export const KOYO = { general: [50, 85], agri: [60, 95], construction: [60, 105] };
export const AGES = { under40: '39歳以下', '40to64': '40〜64歳', '65to69': '65〜69歳', '70over': '70〜74歳' };
/** 標準賞与額の上限（健康保険は4月〜翌年3月の合計、厚生年金は1か月ごと）。 */
export const BONUS_CAP = { kenpo: 5730000, nenkin: 1500000 };

/** 50銭以下切り捨て・50銭超切り上げ。n ÷ d。 */
const round50 = (n, d) => { const q = Math.floor(n / d), r = n % d; return r * 2 > d ? q + 1 : q; };
/** base に率（1万分の1単位）を掛けて、合計・本人・会社に分ける。会社は、合計（1円未満切り捨て）から本人の分を引いた残り。 */
function split(key, base, self, company) {
  const all = base * (self + company), mine = round50(base * self, 10000);
  return { key, base, rate: self + company, exact: all / 10000, all: Math.floor(all / 10000), self: mine, company: Math.floor(all / 10000) - mine };
}
const half = (key, base, rate) => split(key, base, rate / 2, rate / 2);
function check(v, name, max = 1e8) { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}は0円〜${yenText(max)}で入れてください`); }
function rows({ kenpo, nenkin, wage, pref, age, koyo }) {
  const rate = KENPO_RATES_R8[pref]; if (!rate) throw new Error('都道府県を選んでください');
  if (!AGES[age]) throw new Error('年齢を選んでください'); if (!KOYO[koyo]) throw new Error('仕事の種類を選んでください');
  // 健康保険と介護は合わせた率で計算する（端数の処理も合わせてから）。内訳の介護分は、健康保険だけの額との差
  const kaigo = age === '40to64' ? KAIGO_RATE : 0, list = [half('kenko', kenpo, rate + kaigo), half('shien', kenpo, SHIENKIN_RATE)];
  if (age !== '70over') list.push(half('nenkin', nenkin, KOSEI_NENKIN_RATE), split('kyoshutsu', nenkin, 0, KYOSHUTSU_RATE));
  list.push(split('koyo', wage, ...KOYO[koyo]));
  const t = (k) => list.reduce((a, x) => a + x[k], 0);
  return { list, self: t('self'), company: t('company'), all: t('all'), kaigo: kaigo > 0 };
}
/** 月給（通勤手当・残業代こみ）の1か月分。standardPay を渡すと、等級はその額（4〜6月の平均など）で決める。 */
export function monthly({ pay, standardPay = pay, pref, age, koyo = 'general' }) {
  check(pay, '月給'); check(standardPay, '月給'); if (!(pay >= 1 && standardPay >= 1)) throw new Error('月給を入れてください');
  pay = Math.floor(pay); const k = kenpoGrade(standardPay), n = nenkinGrade(standardPay);
  const down = STEPS[k.grade - 1][0], up = STEPS[k.grade]?.[0] ?? null;
  return { pay, kenpo: k, nenkin: n, from: down, to: up, ...rows({ kenpo: k.standard, nenkin: n.standard, wage: pay, pref, age, koyo }) };
}
/** 賞与の1回分。prior は今年度（4月〜）にすでに受け取った賞与の合計。 */
export function bonus({ amount, prior = 0, pref, age, koyo = 'general' }) {
  check(amount, '賞与'); check(prior, 'これまでの賞与'); if (!(amount > 0)) throw new Error('賞与を入れてください');
  amount = Math.floor(amount); const std = Math.floor(amount / 1000) * 1000, kenpo = Math.max(0, Math.min(std, BONUS_CAP.kenpo - Math.min(prior, BONUS_CAP.kenpo))), nenkin = Math.min(std, BONUS_CAP.nenkin);
  return { amount, kenpo, nenkin, ...rows({ kenpo, nenkin, wage: amount, pref, age, koyo }) };
}
/** 4〜6月の給料の平均（1円未満切り捨て）。0は「働いた日が足りない月」として除く。 */
export function average(pays) {
  const list = pays.filter((v) => v > 0); for (const v of pays) check(v, '給料');
  if (!list.length) throw new Error('4月・5月・6月の給料を入れてください');
  return Math.floor(list.reduce((a, b) => a + b, 0) / list.length);
}
