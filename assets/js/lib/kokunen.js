// 国民年金保険料（第1号被保険者）の免除の目安・追納・付加保険料。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認。令和8年度の額）: 日本年金機構「国民年金保険料」「免除制度・納付猶予制度」「追納制度」「付加保険料の納付」「前納」
import { KISO_FULL_R8 } from './nenkin.js';

export const PREMIUM_R8 = 17920;
export const PREMIUM_R9 = 18290;
/** 令和8年度中に追納するときの1か月の額（全額免除・納付猶予・学生納付特例）。[年度（西暦）, 額] */
export const TSUINO_R8 = [[2016, 16850], [2017, 17070], [2018, 16900], [2019, 16950], [2020, 17070], [2021, 17110], [2022, 16990], [2023, 16770], [2024, 16980], [2025, 17510]];

const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(`${name}は0円以上で入れてください`); };
const int = (v, lo, hi, name) => { if (!Number.isInteger(v) || v < lo || v > hi) throw new Error(`${name}は${lo}〜${hi}の整数で入れてください`); };

/** 1人分の前年所得で、どの区分の基準に入るか。扶養親族等控除額は1人38万円（一般）として計算。 */
export function menjo({ income, dependents = 0, shakai = 0 }) {
  yen(income, '前年の所得'); yen(shakai, '社会保険料控除'); int(dependents, 0, 20, '扶養している人の数');
  const add = dependents * 380000 + shakai;
  const lines = [
    { key: 'full', name: '全額免除', limit: (dependents + 1) * 350000 + 320000, pay: 0, rate: 4 / 8 },
    { key: 'q3', name: '4分の3免除', limit: 880000 + add, pay: 4480, rate: 5 / 8 },
    { key: 'half', name: '半額免除', limit: 1280000 + add, pay: 8960, rate: 6 / 8 },
    { key: 'q1', name: '4分の1免除', limit: 1680000 + add, pay: 13440, rate: 7 / 8 },
  ];
  // 学生納付特例は本人の所得だけで見る。128万円＋扶養親族等の数×38万円＋社会保険料控除等
  return { lines, gakusei: 1280000 + add, hit: lines.find((l) => income <= l.limit) ?? null };
}

/** months か月分を納めたときに増える年金（年額）。from は納める前の状態。none＝未納・猶予・学生特例（0）、full＝全額免除（2分の1はすでに反映）。 */
export function tsuino({ months, monthly, from }) {
  int(months, 1, 480, '月数'); yen(monthly, '1か月の保険料');
  const share = from === 'full' ? 0.5 : 1;
  const cost = months * monthly, gain = (KISO_FULL_R8 * share * months) / 480;
  return { cost, gain: Math.round(gain), years: cost / gain };
}
/** 付加保険料：月400円、年金は 200円×月数（年額）。 */
export function fuka(months) {
  int(months, 1, 480, '月数');
  return { cost: 400 * months, gain: 200 * months, years: 2 };
}
