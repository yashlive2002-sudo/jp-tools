// 電気代の計算。DOM に触らない純粋関数。
// 電力量（kWh）＝ 消費電力（W）× 使った時間（h）÷ 1000、電気代 ＝ 電力量 × 1kWhあたりの単価（円）。
// 単価は契約や月によって違うので、必ず入力で受け取る（ここに数字を決め打ちしない）。
import { clean } from './percent.js';

function check(v, name, { positive = false } = {}) {
  if (!Number.isFinite(v)) throw new Error(`${name}を数字で入れてください`);
  if (v < 0 || (positive && v === 0)) throw new Error(`${name}は${positive ? '0より大きい数' : '0以上'}で入れてください`);
}

/** 消費電力 watts（W）を hours 時間使ったときの電力量（kWh）。 */
export function kwh(watts, hours) {
  check(watts, '消費電力');
  check(hours, '使用時間');
  return clean((watts * hours) / 1000);
}

/**
 * W数・1日の使用時間・1か月の使用日数・単価から、1時間・1日・1か月・1年の電力量と電気代を出す。
 * 1年は「1か月 × 12」。金額は丸めずに返す（表示側で丸める）。
 */
export function costByWatts({ watts, hoursPerDay, daysPerMonth = 30, price }) {
  check(watts, '消費電力');
  check(hoursPerDay, '1日の使用時間');
  if (hoursPerDay > 24) throw new Error('1日の使用時間は24時間までで入れてください');
  check(daysPerMonth, '1か月の使用日数');
  if (daysPerMonth > 31) throw new Error('1か月の使用日数は31日までで入れてください');
  check(price, '1kWhあたりの単価', { positive: true });
  const perHourKwh = kwh(watts, 1);
  const dayKwh = kwh(watts, hoursPerDay);
  const monthKwh = clean(dayKwh * daysPerMonth);
  const yearKwh = clean(monthKwh * 12);
  return {
    hour: { kwh: perHourKwh, yen: clean(perHourKwh * price) },
    day: { kwh: dayKwh, yen: clean(dayKwh * price) },
    month: { kwh: monthKwh, yen: clean(monthKwh * price) },
    year: { kwh: yearKwh, yen: clean(yearKwh * price) },
  };
}

/** カタログの年間消費電力量（kWh/年）から、1年・1か月・1日の電気代。1日は365日で割る。 */
export function costByAnnualKwh(kwhPerYear, price) {
  check(kwhPerYear, '年間消費電力量');
  check(price, '1kWhあたりの単価', { positive: true });
  const year = clean(kwhPerYear * price);
  return { year, month: clean(year / 12), day: clean(year / 365) };
}

/** 2つの年間消費電力量（買い替え前・後など）の電気代の差。diff が正なら after のほうが安い。 */
export function compareAnnual(beforeKwh, afterKwh, price) {
  const a = costByAnnualKwh(beforeKwh, price), b = costByAnnualKwh(afterKwh, price);
  const diff = clean(a.year - b.year);
  return { before: a.year, after: b.year, diff, tenYears: clean(diff * 10), kwhDiff: clean(beforeKwh - afterKwh) };
}

/** 円の表示に使う小数の桁数。1円未満は第3位、100円未満は第1位まで（待機電力などが「0円」にならないように）。 */
export function yenDigits(x) {
  const a = Math.abs(x);
  return a < 1 ? 3 : a < 100 ? 1 : 0;
}

/** 請求額（円）と使用量（kWh）から、1kWhあたりの実質単価（基本料金なども含めた平均）。 */
export function unitPriceFromBill(yen, usedKwh) {
  check(yen, '請求額');
  check(usedKwh, '使用量', { positive: true });
  return clean(yen / usedKwh);
}
