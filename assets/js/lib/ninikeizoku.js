// 健康保険の任意継続（協会けんぽ・令和8年度）と、国民健康保険の保険料を比べる。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：協会けんぽ「任意継続」「健康保険任意継続制度（退職後の健康保険）について」、
// 「任意継続被保険者の方の保険料額（令和8年4月分〜）」47支部分・「前納保険料額」東京支部（tests/ninikeizoku.test.mjs で突き合わせ）。
import { KENPO_RATES_R8, KAIGO_RATE, SHIENKIN_RATE, kenpoGrade } from './tedori.js';
import { kokuho, CITIES } from './kokuho.js';

/** 標準報酬月額の上限（令和8年度）。 */
export const CAP = 320000;
/** 任意継続の1か月の保険料。pay は退職したときの給料（月額）。40〜64歳は介護分を足す。1円未満は切り捨て。 */
export function nini({ pay, pref, kaigo }) {
  if (!Number.isFinite(pay) || pay < 0 || pay > 1e8) throw new Error('退職時の月給は0円〜1億円で入れてください');
  if (!pay) throw new Error('退職時の月給を入れてください');
  const rate = KENPO_RATES_R8[pref]; if (!rate) throw new Error('都道府県を選んでください');
  const own = kenpoGrade(pay).standard, standard = Math.min(own, CAP), all = rate + SHIENKIN_RATE + (kaigo ? KAIGO_RATE : 0);
  return { standard, capped: own > CAP, rate: all / 100, raw: (standard * all) / 10000, month: Math.floor((standard * all) / 10000), year: Math.floor((standard * all) / 10000) * 12 };
}
/** n か月分をまとめて前納した額（年4%の複利現価法。1か月前に払うので、1か月目も1か月分割り引く）。raw は1円未満を切り捨てる前の1か月分。 */
export function zenno(raw, n) {
  if (!Number.isInteger(n) || n < 1 || n > 12) throw new Error('前納は1〜12か月です');
  const v = 1.04 ** (-1 / 12); let s = 0; for (let i = 1; i <= n; i++) s += raw * v ** i;
  return Math.round(s);
}
const AGE = { adult: 'adult', mid: 'mid', senior: 'senior' };
/**
 * 任意継続と国保の1年分を比べる。self は 'adult'（39歳以下）/'mid'（40〜64歳）/'senior'（65〜74歳）。
 * income は国保の計算に使う前の年の給与の年収、family は一緒に入る収入のない家族 { pre, child, adult, mid, senior } の人数。
 * city が 'own' のときは ownYear（国保の1年分）をそのまま使う。
 */
export function compare({ pay, pref, self, income, family = {}, lost = false, city, ownYear, next = null }) {
  if (!AGE[self]) throw new Error('年齢を選んでください');
  const n = nini({ pay, pref, kaigo: self === 'mid' });
  let k, second = null;
  if (city === 'own') {
    if (!Number.isFinite(ownYear) || ownYear < 0 || ownYear > 1130000) throw new Error('国保の1年分は、0〜1,130,000円で入れてください');
    k = { year: ownYear, month: Math.round(ownYear / 12), off: 0 };
  } else {
    const fam = Object.entries(family).flatMap(([age, c]) => { if (!Number.isInteger(c) || c < 0 || c > 9) throw new Error('家族の人数は0〜9人で入れてください'); return Array.from({ length: c }, () => ({ age })); });
    if (fam.length > 9) throw new Error('家族は合わせて9人までです');
    const plan = (salary, l) => kokuho({ people: [{ age: self, salary, lost: l }, ...fam], rates: CITIES[city] });
    k = plan(income, lost);
    // 失業した人の軽減は、辞めた日の翌日が入る年度の、次の年度の終わりまで。2年目も続くものとして計算する
    if (next !== null) second = plan(next, lost);
  }
  const diff = n.year - k.year;
  return { nini: n, kokuho: k, diff, cheaper: diff < 0 ? 'nini' : diff > 0 ? 'kokuho' : 'same', second, secondCheaper: second ? (second.year < n.year ? 'kokuho' : second.year > n.year ? 'nini' : 'same') : null };
}
