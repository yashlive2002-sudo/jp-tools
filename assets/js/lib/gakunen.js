// 学年（4月1日始まりの学校年度）の計算。日付は dates.js と同じくUTCのミリ秒で扱う。
// 根拠：学校教育法第17条（満6歳に達した日の翌日以後の最初の学年の初めから就学）、
// 学校教育法施行規則第59条（学年は4月1日に始まり翌年3月31日に終わる）、
// 年齢計算ニ関スル法律・民法第143条（誕生日の前日が終わるときに年をとる）。
// このため、4月2日生まれから翌年4月1日生まれまでが同じ学年になる。
import { elementaryEntryYear } from './dates.js';

/** その日が属する年度（4月1日〜翌年3月31日）。1〜3月は前の年の年度。 */
export function fiscalYear(t) {
  const d = new Date(t);
  const y = d.getUTCFullYear();
  return d.getUTCMonth() + 1 >= 4 ? y : y - 1;
}

// offset は小学1年を0とした学年の差。幼稚園の年少〜年長は一般的な呼び方（3年保育の場合）。
// 大学は浪人・留年・飛び入学がない場合の目安。
export const GRADES = [
  { offset: -3, label: '年少（幼稚園）', school: '幼稚園・保育所' },
  { offset: -2, label: '年中（幼稚園）', school: '幼稚園・保育所' },
  { offset: -1, label: '年長（幼稚園）', school: '幼稚園・保育所' },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ offset: n - 1, label: `小学${n}年`, school: '小学校' })),
  ...[1, 2, 3].map((n) => ({ offset: n + 5, label: `中学${n}年`, school: '中学校' })),
  ...[1, 2, 3].map((n) => ({ offset: n + 8, label: `高校${n}年`, school: '高校' })),
  ...[1, 2, 3, 4].map((n) => ({ offset: n + 11, label: `大学${n}年`, school: '大学（目安）' })),
];

/** 年度 fy に、offset の学年になる人の生年月日の範囲（両端を含む）。 */
export function birthRange(fy, offset) {
  const fromY = fy - 7 - offset;
  return { from: { y: fromY, m: 4, d: 2 }, to: { y: fromY + 1, m: 4, d: 1 } };
}

/** 年度 fy の学年早見表。 */
export function gradeTable(fy) {
  return GRADES.map((g) => ({ ...g, ...birthRange(fy, g.offset) }));
}

/**
 * year 年の4月に入学する人と、同じ年の3月に卒業する人の生年月日の範囲。
 * 大学の卒業は4年制で、浪人・留年などがない場合の目安。
 */
export function entryGraduation(year) {
  const entry = [['幼稚園の年少（3年保育）', -3], ['小学校', 0], ['中学校', 6], ['高校', 9], ['大学（目安）', 12]];
  const graduation = [['幼稚園・保育所', -1], ['小学校', 5], ['中学校', 8], ['高校', 11], ['大学（4年制・目安）', 15]];
  return {
    entry: entry.map(([label, offset]) => ({ label, ...birthRange(year, offset) })),
    graduation: graduation.map(([label, offset]) => ({ label, ...birthRange(year - 1, offset) })),
  };
}

/**
 * 生年月日 birth の人が、年度 fy に何年生か。
 * 表の範囲外なら { label: '…前' / '…後' } を返す（offset は数値のまま）。
 */
export function gradeOf(birth, fy) {
  const offset = fy - elementaryEntryYear(birth);
  const g = GRADES.find((x) => x.offset === offset);
  if (g) return { ...g };
  if (offset < GRADES[0].offset) return { offset, label: '幼稚園の年少より前', school: null };
  return { offset, label: '大学4年より後（社会人など）', school: null };
}

/**
 * 生まれた年だけわかるとき、その年の生まれが年度 fy に何年生か。
 * 1月1日〜4月1日生まれ（早生まれ）と4月2日〜12月31日生まれで1学年ずれる。
 */
export function gradesOfBirthYear(y, fy) {
  return {
    early: gradeOf(Date.UTC(y, 0, 1), fy), // 1/1〜4/1生まれ
    late: gradeOf(Date.UTC(y, 3, 2), fy), // 4/2〜12/31生まれ
  };
}

/** 生まれた年 y の人の、年 year の誕生日前・誕生日後の満年齢と数え年。 */
export function agesInYear(y, year) {
  const after = year - y;
  return { before: after - 1, after, kazoe: after + 1 };
}
