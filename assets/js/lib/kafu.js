// 国民年金の寡婦年金と死亡一時金（第1号被保険者の独自給付）。DOM に触らない純粋関数。金額は円、期間は月数。
// 出典（2026年12月に原文を確認）: 日本年金機構「寡婦年金」「死亡一時金」「遺族年金ガイド 令和8年度版」（額の表）「老齢基礎年金の年金額」（免除期間の反映。2009年4月以後の割合）
import { KISO_FULL_R8 } from './nenkin.js';

/** [納めた月数の下限, 死亡一時金の額] */
export const ICHIJI = [[420, 320000], [360, 270000], [300, 220000], [240, 170000], [180, 145000], [36, 120000]];
export const FUKA_ADD = 8500;
/** 納めた月数から死亡一時金の額。36月未満は0。 */
export const ichijikin = (months, fuka = false) => { const v = ICHIJI.find(([m]) => months >= m)?.[1] ?? 0; return v && fuka ? v + FUKA_ADD : v; };

const int = (v, lo, hi, name) => { if (!Number.isInteger(v) || v < lo || v > hi) throw new Error(`${name}は${lo}〜${hi}の整数で入れてください`); };

/**
 * 期間はすべて、自営業など（第1号）の月数。paid=全額納めた、full=全額免除、q3=4分の3免除、half=半額免除、q1=4分の1免除（減額後の保険料を納めた月）、yuyo=学生納付特例・納付猶予。
 * wife: 亡くなったのが夫で、受け取るのが妻か。married10: 結婚（事実婚を含む）が10年以上続いているか。wifeMonths: 夫が亡くなったときの妻の年齢（月数）。kiso: 遺族基礎年金を受け取れる人がいるか。
 */
export function kafu({ paid, full = 0, q3 = 0, half = 0, q1 = 0, yuyo = 0, fuka = false, wife = true, married10 = true, wifeMonths = 0, kiso = false }) {
  for (const [v, name] of [[paid, '納めた月数'], [full, '全額免除の月数'], [q3, '4分の3免除の月数'], [half, '半額免除の月数'], [q1, '4分の1免除の月数'], [yuyo, '猶予の月数']]) int(v, 0, 480, name);
  const period = paid + full + q3 + half + q1 + yuyo;
  if (period > 480) throw new Error('期間の合計は40年（480か月）までで入れてください');
  const counted = paid + (q1 * 3 + half * 2 + q3) / 4;
  const lump = kiso ? 0 : ichijikin(counted, fuka);
  let year = 0, months = 0, why = '';
  if (wife) {
    int(wifeMonths, 15 * 12, 120 * 12, '妻の年齢（月数）');
    if (period < 120) why = 'period'; else if (!married10) why = 'married'; else if (wifeMonths >= 780) why = 'age';
    else {
      const reflected = paid + (q1 * 7 + half * 6 + q3 * 5 + full * 4) / 8;
      year = Math.round((KISO_FULL_R8 * reflected / 480) * 3 / 4);
      months = 780 - Math.max(720, wifeMonths); // 60歳になった月（60歳以後なら亡くなった月）の翌月から、65歳になる月まで
      if (!year) { why = 'zero'; months = 0; }
    }
  } else why = 'other';
  const total = Math.round((year * months) / 12);
  return { period, counted, lump, year, monthly: Math.round(year / 12), months, total, why, wait: year ? Math.max(0, 720 - wifeMonths) : 0, better: !total && !lump ? 'none' : total > lump ? 'nenkin' : 'ichiji', even: year ? Math.ceil((lump * 12) / year) : 0 };
}
