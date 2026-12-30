// 在職老齢年金・遺族年金・障害年金の目安。DOM に触らない純粋関数。金額は円（遺族・障害は年額）。
//
// 出典（2026年12月に確認。令和8年4月分からの額、1956年4月2日以後生まれ）: 日本年金機構「在職老齢年金の計算方法」
// 「遺族基礎年金」「遺族厚生年金」「障害基礎年金」「障害厚生年金」。報酬比例部分は nenkingaku.js と同じ式（再評価率は入れない）。
import { KISO_FULL_R8 } from './nenkin.js';
import { pension, PAY_CAP } from './nenkingaku.js';

export const ZAISHOKU_LIMIT_R8 = 650000;
export const CHILD_ADD = 243800;
export const CHILD_ADD_3 = 81300;
export const KAKYU_SPOUSE = 243800;
/** 中高齢寡婦加算、障害厚生年金3級の最低保障額（どちらも同じ額）。 */
export const KAFU_ADD = 635500;
export const SHOGAI_1 = 1059125;

const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e8) throw new Error(`${name}は0円以上で入れてください`); };
const kids = (n) => { if (!Number.isInteger(n) || n < 0 || n > 20) throw new Error('子の人数は0〜20の整数で入れてください'); return Math.min(n, 2) * CHILD_ADD + Math.max(0, n - 2) * CHILD_ADD_3; };

/** kosei は老齢厚生年金の月額（基礎年金・加給年金を除く）、pay は月給、bonus は直近1年のボーナス。 */
export function zaishoku({ kosei, pay, bonus = 0 }) {
  yen(kosei, '厚生年金の月額'); yen(pay, '月給'); yen(bonus, 'ボーナス');
  const total = Math.min(pay, PAY_CAP) + bonus / 12, sum = kosei + total;
  const stop = Math.min(kosei, Math.max(0, (sum - ZAISHOKU_LIMIT_R8) / 2));
  return { total: Math.round(total), sum: Math.round(sum), stop: Math.round(stop), pay: Math.round(kosei - stop), free: Math.max(0, Math.round(ZAISHOKU_LIMIT_R8 - kosei - bonus / 12)) };
}

/** 報酬比例部分の年額。300月（25年）未満は300月とみなす。 */
export function hirei({ years, pay, bonus = 0 }) {
  if (!Number.isFinite(years) || years < 0 || years > 54) throw new Error('会社員の年数は0〜54年で入れてください');
  if (!(pay > 0)) throw new Error('平均の月給を入れてください');
  return pension({ paidYears: 40, koseiYears: Math.max(25, years), pay, bonus }).kosei;
}

/**
 * 夫か妻が、65歳になる前に受け取る遺族年金。現役のうちに亡くなった場合。
 * @param {'kosei'|'kokunen'} p.type 亡くなった人が、厚生年金に入っていたか、国民年金だけか
 * @param {'wife'|'husband'} p.who 受け取る人
 */
export function izoku({ type, who, age, children = 0, years = 0, pay = 0, bonus = 0 }) {
  if (!Number.isInteger(age) || age < 18 || age > 64) throw new Error('残された人の年齢は18〜64歳で入れてください');
  const add = kids(children), kiso = children > 0 ? KISO_FULL_R8 + add : 0;
  let kosei = 0, kafu = 0, note = '';
  if (type === 'kosei') {
    kosei = Math.round((hirei({ years, pay, bonus }) * 3) / 4);
    if (children === 0) {
      if (who === 'wife') {
        if (age < 30) note = 'five';
        if (age >= 40) kafu = KAFU_ADD;
      } else if (age < 55) { kosei = 0; note = 'husband'; } else if (age < 60) note = 'from60';
    } else if (who === 'husband' && age < 55) note = 'child';
  } else if (children === 0) note = 'none';
  const total = kiso + kosei + kafu;
  return { kiso, kosei, kafu, total, monthly: Math.round(total / 12), note };
}

/** 障害年金。grade は1〜3級、spouse は生計を維持する65歳未満の配偶者がいるか。 */
export function shogai({ type, grade, children = 0, spouse = false, years = 0, pay = 0, bonus = 0 }) {
  if (![1, 2, 3].includes(grade)) throw new Error('等級を選んでください');
  const add = kids(children);
  const kiso = grade === 3 ? 0 : (grade === 1 ? SHOGAI_1 : KISO_FULL_R8) + add;
  let kosei = 0, kakyu = 0, floor = false;
  if (type === 'kosei') {
    const h = hirei({ years, pay, bonus });
    kosei = grade === 1 ? Math.round(h * 1.25) : h;
    if (grade === 3 && kosei < KAFU_ADD) { kosei = KAFU_ADD; floor = true; }
    if (grade < 3 && spouse) kakyu = KAKYU_SPOUSE;
  }
  const total = kiso + kosei + kakyu;
  return { kiso, kosei, kakyu, total, monthly: Math.round(total / 12), floor };
}
