// 会社員の賞与（ボーナス）の手取り。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に原文を確認）:
// - 国税庁 No.2523「賞与に対する源泉徴収」、「賞与に対する源泉徴収税額の算出率の表」（令和8年分・令和9年分）
// - 日本年金機構「従業員に賞与を支給したときの手続き」（標準賞与額、上限、資格喪失月）
// - 保険料率は tedori.js（令和8年度）
import { calcTedori, gensenTax, KENPO_RATES_R8 } from './tedori.js';
import { bonusPremium, KENPO_BONUS_CAP } from './nenshu.js';
import { yenText } from './suji.js';

/** 算出率（0.001%単位の整数）。先頭の0%と、各列の下限に対応する20段階。 */
export const SHOYO_RATES = [0, 2042, 4084, 6126, 8168, 10210, 12252, 14294, 16336, 18378, 20420, 22462, 24504, 26546, 28588, 30630, 32672, 35735, 38798, 41861, 45945];

/** 甲欄。扶養親族等の数（0〜7人以上）ごとの、前月の社会保険料等控除後の給与の下限（千円）。SHOYO_RATES の2番目以降に対応。 */
export const SHOYO_TABLES = {
  2026: [
    [82, 94, 260, 309, 342, 372, 402, 433, 520, 605, 684, 715, 752, 795, 854, 922, 1318, 1521, 2621, 3495],
    [107, 250, 289, 346, 373, 401, 430, 463, 520, 621, 705, 739, 778, 821, 882, 952, 1342, 1526, 2645, 3527],
    [143, 276, 321, 377, 400, 426, 457, 492, 525, 636, 728, 764, 804, 848, 910, 983, 1367, 1526, 2669, 3559],
    [181, 300, 354, 405, 424, 452, 484, 517, 550, 651, 751, 788, 830, 876, 938, 1013, 1391, 1538, 2693, 3590],
    [218, 300, 387, 431, 452, 477, 509, 540, 577, 666, 774, 813, 856, 903, 966, 1044, 1416, 1555, 2716, 3622],
    [251, 304, 412, 457, 479, 503, 531, 564, 604, 681, 798, 838, 881, 930, 994, 1074, 1440, 1555, 2740, 3654],
    [284, 343, 438, 483, 505, 527, 553, 589, 630, 697, 821, 862, 907, 957, 1022, 1104, 1464, 1555, 2764, 3685],
    [317, 383, 463, 508, 529, 552, 578, 614, 657, 708, 845, 887, 933, 985, 1051, 1135, 1489, 1583, 2788, 3717],
  ],
  2027: [
    [87, 100, 263, 313, 346, 375, 405, 436, 520, 607, 686, 717, 755, 797, 857, 925, 1321, 1521, 2621, 3495],
    [112, 253, 292, 349, 376, 404, 432, 466, 520, 622, 707, 742, 781, 824, 885, 956, 1345, 1526, 2645, 3527],
    [147, 279, 325, 380, 402, 429, 460, 495, 528, 637, 730, 766, 807, 851, 913, 986, 1369, 1526, 2669, 3559],
    [185, 300, 357, 408, 427, 454, 487, 519, 553, 653, 753, 791, 832, 878, 941, 1016, 1394, 1538, 2693, 3590],
    [222, 300, 390, 434, 455, 480, 511, 542, 580, 668, 777, 816, 858, 906, 969, 1047, 1418, 1555, 2716, 3622],
    [255, 308, 415, 460, 482, 505, 533, 567, 607, 683, 800, 840, 884, 933, 997, 1077, 1443, 1555, 2740, 3654],
    [287, 347, 440, 486, 508, 530, 555, 592, 633, 698, 824, 865, 910, 960, 1025, 1108, 1467, 1555, 2764, 3685],
    [320, 387, 466, 510, 532, 555, 580, 617, 660, 710, 847, 889, 936, 988, 1054, 1138, 1491, 1583, 2788, 3717],
  ],
};

/** 算出率の表から率（0.001%単位）を引く。 */
export function shoyoRate(prevAfter, dependents, year) {
  const t = SHOYO_TABLES[year];
  if (!t) throw new Error(`${year}年分の算出率の表はありません`);
  const col = t[Math.min(dependents, 7)];
  let i = 0;
  while (i < col.length && prevAfter >= col[i] * 1000) i++;
  return SHOYO_RATES[i];
}

/**
 * 賞与の源泉所得税。after は社会保険料を引いた賞与、prevAfter は社会保険料を引いた前月の給与。
 * 前月の給与がない・10倍を超える賞与は月額表を使う決まりで、ここでは電算機計算の特例で代用する（目安）。
 */
export function shoyoTax({ after, prevAfter, dependents = 0, year, over6 = false }) {
  const n = over6 ? 12 : 6;
  if (prevAfter <= 0) return { method: 'noprev', rate: null, months: n, tax: gensenTax(Math.floor(after / n), dependents, year) * n };
  if (after > prevAfter * 10) {
    const diff = gensenTax(Math.floor(after / n) + prevAfter, dependents, year) - gensenTax(prevAfter, dependents, year);
    return { method: 'over10', rate: null, months: n, tax: diff * n };
  }
  const rate = shoyoRate(prevAfter, dependents, year);
  return { method: 'table', rate, months: n, tax: Math.floor((after * rate) / 100000) };
}

const money = (v, name, max) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}は0円〜${yenText(max)}で入れてください`); };

/**
 * @param {number} p.bonus 賞与の額面
 * @param {number} p.pay 前月の給与の額面（通勤手当を含む）。前月の給与がなければ0
 * @param {number} [p.commute] 前月の給与のうち非課税の通勤手当
 * @param {number} [p.prevShakai] 前月の給与から引かれた社会保険料の合計（省略すると前月の給与から計算）
 * @param {{basis:'self'|'total', kenko:number, kaigo?:number}} [p.kumiai] 健康保険組合の料率（%）。指定すると pref は使わない
 * @param {number} [p.priorBonus] 今年度（4月〜）にこれまで受け取った賞与（健康保険の上限573万円の判定）
 */
export function calcShoyo({ bonus, pay, commute = 0, prevShakai, pref, kumiai, age, koyo = 'general', dependents = 0, year, priorBonus = 0, over6 = false }) {
  money(bonus, '賞与', 1e8); money(pay, '前月の給与', 1e7); money(commute, '通勤手当', 1e7); money(priorBonus, 'これまでの賞与', 1e8);
  if (commute > pay) throw new Error('通勤手当は前月の給与以下で入れてください');
  if (prevShakai !== undefined) money(prevShakai, '前月の社会保険料', 1e7);
  if (!Number.isInteger(dependents) || dependents < 0 || dependents > 20) throw new Error('扶養している家族の数は0〜20の整数で入れてください');
  if (!kumiai && !KENPO_RATES_R8[pref]) throw new Error('都道府県を選んでください');
  bonus = Math.floor(bonus);
  const prior = Math.min(Math.floor(priorBonus / 1000) * 1000, KENPO_BONUS_CAP);
  const s = bonusPremium({ bonus, times: 1, pref, kumiai, age, koyo, prior });
  const shakai = s.kenko + s.shienkin + s.nenkin + s.koyo;
  const after = Math.max(0, bonus - shakai);
  const prevSi = pay > 0 ? (prevShakai ?? calcTedori({ pay, pref, kumiai, age, koyo, year }).shakai) : 0;
  const prevAfter = Math.max(0, Math.floor(pay - commute - prevSi));
  const t = shoyoTax({ after, prevAfter, dependents, year, over6 });
  return { ...s, shakai, after, prevShakai: prevSi, prevAfter, method: t.method, rate: t.rate, months: t.months, tax: t.tax, tedori: bonus - shakai - t.tax };
}
