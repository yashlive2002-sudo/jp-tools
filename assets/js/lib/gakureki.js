// 生年月日から、入学・卒業の年月を出す（履歴書用）。DOM に触らない純粋関数。
// 学年は4月2日〜翌年4月1日生まれで区切る（学校教育法施行の考え方。4月1日生まれは前の学年）。
import { isValidDate, toWareki, formatEraYear } from './wareki.js';

export const COURSES = { none: ['', 0], univ: ['大学', 4], univ6: ['大学（6年制）', 6], junior: ['短期大学', 2], senmon: ['専門学校', 2], kosen: ['高等専門学校', 5] };

/** 小学校に入る年。 */
export function entryYear(y, m, d) {
  if (!isValidDate(y, m, d)) throw new Error('生年月日を正しく入れてください');
  return y + (m < 4 || (m === 4 && d === 1) ? 6 : 7);
}
const pt = (year, month) => { const w = toWareki(year, month, 1); return { year, month, wareki: `${w.era}${formatEraYear(w.year)}年` }; };

/** wait は入学までに空いた年数（浪人など）、repeat は長くかかった年数（留年・休学）、grad は大学院の年数（4年制の後は0・2・5。6年制の後は0以外なら博士の4年）。 */
export function gakureki({ y, m, d, course = 'univ', wait = 0, repeat = 0, grad = 0 }) {
  if (!(course in COURSES)) throw new Error('進学先を選んでください');
  for (const [v, name] of [[wait, '入学までの年数'], [repeat, '長くかかった年数']]) if (!Number.isInteger(v) || v < 0 || v > 10) throw new Error(`${name}は0〜10の整数で入れてください`);
  const e = entryYear(y, m, d), rows = [];
  const add = (name, from, years, end = '卒業') => { rows.push({ name, what: '入学', ...pt(from, 4) }, { name, what: end, ...pt(from + years, 3) }); return from + years; };
  add('小学校', e, 6);
  let next = add('中学校', e + 6, 3);
  if (course === 'kosen') next = add('高等専門学校', next + wait, 5 + repeat);
  else {
    next = add('高等学校', next, 3);
    if (course !== 'none') next = add(COURSES[course][0], next + wait, COURSES[course][1] + repeat);
  }
  // 6年制（医・歯・薬・獣医）の卒業後は、修士課程を通らず4年の博士課程に進む。
  if (grad && course === 'univ6') next = add('大学院（博士）', next, 4, '修了');
  else if (grad && course === 'univ') next = add(grad === 5 ? '大学院（修士・博士）' : '大学院（修士）', next, grad, '修了');
  return { entry: e, rows, last: next };
}

/**
 * 今日（year 年 month 月）の時点に合わせる。rows は入学・卒業が交互に並んでいること。
 * 通っている学校の卒業は「卒業見込み」（大学院は「修了見込み」）。まだ入っていない学校の2行は yotei: true。
 * 卒業の月（3月）の間は、まだ卒業見込みとして扱う。
 */
export function genzai(rows, { year, month }) {
  const now = year * 12 + month, at = (r) => r.year * 12 + r.month;
  return rows.map((r, i) => {
    const entry = rows[i - (i % 2)];
    if (at(entry) > now) return { ...r, yotei: true };
    return { ...r, what: i % 2 && at(r) >= now ? `${r.what}見込み` : r.what, yotei: false };
  });
}

/**
 * year 年4月に入学するために受験する人（浪人・留年なし）の、生まれた日の範囲と、願書に書く学歴の年月。
 * 今の学校の卒業は、まだ卒業していないので「卒業見込み」。
 */
export function shutsugan(year) {
  return [['中学受験', 6], ['高校受験', 9], ['大学受験（現役）', 12]].map(([exam, years]) => {
    // 小学校に入ってから years 年後の4月に入学する学年は、4月2日生まれから翌年4月1日生まれまで。
    const born = year - years - 7;
    const rows = gakureki({ y: born, m: 4, d: 2, course: 'none' }).rows
      .filter((r) => r.year < year || (r.year === year && r.month === 3));
    rows[rows.length - 1].what = '卒業見込み';
    return { exam, from: { y: born, m: 4, d: 2 }, to: { y: born + 1, m: 4, d: 1 }, rows };
  });
}
