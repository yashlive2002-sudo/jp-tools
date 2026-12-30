import { readGensenhyo } from '../assets/js/lib/gensenhyo.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toWareki, toSeireki, erasOfYear } from '../assets/js/lib/wareki.js';
import { parseISODate, daysBetween, addDays, formatISO, weekday, age, kazoeAge, eto, elementaryEntryYear } from '../assets/js/lib/dates.js';
import { countText, genkoPages } from '../assets/js/lib/mojisu.js';
import { HOLIDAYS, HOLIDAY_YEARS, holidaysByRule, holidayName, countBusinessDays, addBusinessDays, isBusinessDay, closedReason } from '../assets/js/lib/holidays.js';
import { divRound, fromExcluded, fromIncluded, excludedPricesFor, invoiceTotals, splitNationalLocal, foodRateOn, compareFood } from '../assets/js/lib/shohizei.js';
import { splitRoundUp, splitOrganizerPaysRest, splitWeighted } from '../assets/js/lib/warikan.js';
import { KISO_FULL_R8, offsetMonths, adjustPermille, nenkinPlan, breakevenAge, totalUntil, ageText, rateText } from '../assets/js/lib/nenkin.js';

import { monthlyHours, hourlyFromMonthly, exceedsLegalHours, zangyoPay } from '../assets/js/lib/zangyo.js';
import { serviceYears, taishokuKojo, shotokuzeiTaishoku, taishokuPlan } from '../assets/js/lib/taishoku.js';
import { AGE_BANDS, BENEFIT_MIN, ageBand, wageDaily, benefitDaily, benefitDays, shitsugyoPlan } from '../assets/js/lib/shitsugyo.js';

import { TYPES as Y_TYPES, addMonths, grant, yukyuPlan } from '../assets/js/lib/yukyu.js';
import { shobyoDaily, shobyoPlan } from '../assets/js/lib/shobyo.js';
import { passportRomaji, toRomaji } from '../assets/js/lib/romaji.js';
import { CLASSES, CLASSES70, limit, copay, kogaku, kogaku70, kogakuGassan, kogakuKonzai, PAIRS } from '../assets/js/lib/kogaku.js';
import { iryohiKojo, selfMedKojo, genzei } from '../assets/js/lib/iryohi.js';
import { sankyuPlan, teate, dueFromLmp, gestation } from '../assets/js/lib/sankyu.js';
import { DAILY_MAX, DAILY_MIN, wageDaily as ikujiDaily, amount, ikujiPlan } from '../assets/js/lib/ikuji.js';

test('和暦: 改元日の前後', () => {
  assert.equal(toWareki(2019, 4, 30).label, '平成31年4月30日');
  assert.equal(toWareki(2019, 5, 1).label, '令和元年5月1日');
  assert.equal(toWareki(1989, 1, 7).label, '昭和64年1月7日');
  assert.equal(toWareki(1989, 1, 8).label, '平成元年1月8日');
  assert.equal(toWareki(1926, 12, 25).label, '昭和元年12月25日');
  assert.equal(toWareki(1912, 7, 30).label, '大正元年7月30日');
  assert.equal(toWareki(2026, 12, 11).label, '令和8年12月11日');
  assert.equal(toWareki(1867, 12, 31), null);
  assert.equal(toWareki(2023, 2, 29), null);
});

test('和暦: 年だけの変換', () => {
  assert.deepEqual(erasOfYear(1989).map((e) => e.label), ['昭和64年', '平成元年']);
  assert.deepEqual(erasOfYear(2000).map((e) => e.label), ['平成12年']);
  assert.deepEqual(toSeireki('令和', 8), { year: 2026 });
  assert.deepEqual(toSeireki('昭和', 64, 1, 7), { year: 1989, month: 1, day: 7 });
  assert.equal(toSeireki('昭和', 64, 1, 8), null);
  assert.equal(toSeireki('平成', 32), null);
});

test('日付計算', () => {
  const a = parseISODate('2026-01-01'), b = parseISODate('2026-12-31');
  assert.equal(daysBetween(a, b), 364);
  assert.equal(daysBetween(a, b, true), 365);
  assert.equal(formatISO(addDays(a, 100)), '2026-04-11');
  assert.equal(weekday(parseISODate('2026-12-11')), '金');
  assert.equal(parseISODate('2026-02-30'), null);
});

test('年齢・干支・学年', () => {
  const b = parseISODate('2000-04-02');
  assert.equal(age(b, parseISODate('2026-04-01')), 25);
  assert.equal(age(b, parseISODate('2026-04-02')), 26);
  assert.equal(kazoeAge(b, parseISODate('2026-01-01')), 27);
  assert.equal(eto(2026).kanshi, '丙午');
  assert.equal(eto(1984).kanshi, '甲子');
  assert.equal(elementaryEntryYear(parseISODate('2019-04-01')), 2025);
  assert.equal(elementaryEntryYear(parseISODate('2019-04-02')), 2026);
});

test('文字数', () => {
  const r = countText('あいう えお\n👨‍👩‍👧');
  assert.equal(r.total, 8);
  assert.equal(r.withoutNewlines, 7);
  assert.equal(r.withoutSpaces, 6);
  assert.equal(r.lines, 2);
  assert.equal(genkoPages('あ'.repeat(400)), 1);
  assert.equal(genkoPages('あ'.repeat(401)), 2);
  assert.equal(genkoPages(''), 0);
});

test('割り勘', () => {
  assert.deepEqual(splitRoundUp(10000, 3, 100), { each: 3400, collected: 10200, surplus: 200 });
  assert.deepEqual(splitOrganizerPaysRest(10000, 3, 100), { each: 3300, organizer: 3400 });
  const w = splitWeighted(20000, [{ count: 2, weight: 2 }, { count: 4, weight: 1 }], 100);
  assert.equal(w.rows[0].each, 5000);
  assert.equal(w.rows[1].each, 2500);
  assert.equal(w.surplus, 0);
  assert.throws(() => splitRoundUp(1000, 0));
});

test('祝日: データが祝日法のルール（振替休日・国民の休日）と一致する', () => {
  for (let y = HOLIDAY_YEARS.from; y <= HOLIDAY_YEARS.to; y++) {
    const fromData = Object.fromEntries(Object.entries(HOLIDAYS).filter(([k]) => k.startsWith(`${y}-`)));
    assert.deepEqual(holidaysByRule(y), fromData, `${y}年`);
  }
  assert.equal(Object.keys(HOLIDAYS).filter((k) => k.startsWith('2026')).length, 18);
  assert.equal(Object.keys(HOLIDAYS).filter((k) => k.startsWith('2027')).length, 17);
  // 2026年: 憲法記念日が日曜 → 5/4・5/5 が祝日なので振替は 5/6（水）
  assert.equal(holidayName(parseISODate('2026-05-06')), '休日（振替休日）');
  // 2026年: 敬老の日(9/21)と秋分の日(9/23)に挟まれた 9/22 は国民の休日
  assert.equal(holidayName(parseISODate('2026-09-22')), '休日（国民の休日）');
  // 2027年: 春分の日(3/21)が日曜 → 3/22 が振替休日
  assert.equal(holidayName(parseISODate('2027-03-22')), '休日（振替休日）');
  assert.equal(holidayName(parseISODate('2026-12-14')), null);
  assert.equal(holidaysByRule(2028), null);
});

test('営業日の数え方', () => {
  const p = parseISODate;
  // 2026年5月: 31日のうち土日10日・祝日平日4日（4/29は4月。5/4,5/5,5/6 と 5/3は日曜）
  const may = countBusinessDays(p('2026-05-01'), p('2026-05-31'));
  assert.equal(may.calendar, 31);
  assert.equal(may.business, 18);
  assert.equal(may.outOfRange, false);
  // 土曜を営業日にする
  assert.equal(countBusinessDays(p('2026-05-01'), p('2026-05-31'), { saturday: false }).business, 23);
  // 祝日を数えない（土日だけ休み）
  assert.equal(countBusinessDays(p('2026-05-01'), p('2026-05-31'), { holidays: false }).business, 21);
  // 開始日を含めない
  assert.equal(countBusinessDays(p('2026-12-14'), p('2026-12-18'), { includeStart: false }).business, 4);
  // 逆順でも同じ
  assert.equal(countBusinessDays(p('2026-12-18'), p('2026-12-14')).business, 5);
  // 年末年始（12/29〜1/3）を休みにする
  const ny = countBusinessDays(p('2026-12-28'), p('2027-01-05'), { nenmatsu: true });
  assert.equal(ny.business, 3); // 12/28(月), 1/4(月), 1/5(火)
  assert.equal(countBusinessDays(p('2026-12-28'), p('2027-01-05')).business, 6);
  // データのない年
  assert.equal(countBusinessDays(p('2027-12-30'), p('2028-01-05')).outOfRange, true);
  assert.equal(countBusinessDays(p('2027-12-30'), p('2028-01-05'), { holidays: false }).outOfRange, false);
});

test('○営業日後・前', () => {
  const p = parseISODate, f = (r) => formatISO(r.date);
  // 2026/5/1(金) の1営業日後は、土日・5/4〜5/6を飛ばして 5/7(木)
  assert.equal(f(addBusinessDays(p('2026-05-01'), 1)), '2026-05-07');
  assert.equal(f(addBusinessDays(p('2026-05-07'), -1)), '2026-05-01');
  // 2026/9/18(金) の1営業日後は、シルバーウィーク(9/19〜9/23)明けの 9/24(木)
  assert.equal(f(addBusinessDays(p('2026-09-18'), 1)), '2026-09-24');
  assert.equal(f(addBusinessDays(p('2026-12-14'), 10)), '2026-12-28');
  assert.equal(f(addBusinessDays(p('2026-12-25'), 3, { nenmatsu: true })), '2027-01-05'); // 12/28, 1/4, 1/5
  // 0営業日: 休みなら次の営業日
  assert.equal(f(addBusinessDays(p('2026-05-03'), 0)), '2026-05-07');
  assert.equal(f(addBusinessDays(p('2026-12-14'), 0)), '2026-12-14');
  assert.equal(isBusinessDay(p('2026-12-12')), false);
  assert.equal(isBusinessDay(p('2026-12-12'), { saturday: false }), true);
  assert.equal(closedReason(p('2026-05-03')), '憲法記念日');
  assert.equal(addBusinessDays(p('2027-12-20'), 20).outOfRange, true);
  assert.throws(() => addBusinessDays(p('2026-12-14'), 1.5));
});

import { KENPO_RATES_R8, kenpoGrade, nenkinGrade, halfPremium, koyoPremium, gensenTax, calcTedori } from '../assets/js/lib/tedori.js';

test('手取り: 標準報酬月額と保険料（協会けんぽ 令和8年度保険料額表と一致）', () => {
  assert.equal(Object.keys(KENPO_RATES_R8).length, 47);
  assert.deepEqual(kenpoGrade(62999), { grade: 1, standard: 58000 });
  assert.deepEqual(kenpoGrade(63000), { grade: 2, standard: 68000 });
  assert.deepEqual(kenpoGrade(2000000), { grade: 50, standard: 1390000 });
  assert.deepEqual(nenkinGrade(50000), { grade: 1, standard: 88000 });
  assert.deepEqual(nenkinGrade(635000), { grade: 32, standard: 650000 });
  assert.deepEqual(nenkinGrade(1000000), { grade: 32, standard: 650000 });
  // 東京支部: 1等級 2,856.5円 → 50銭以下は切り捨て、50等級(介護あり) 79,716.5円 → 79,716円
  assert.equal(halfPremium(58000, 985), 2856);
  assert.equal(halfPremium(1390000, 985 + 162), 79716);
  assert.equal(halfPremium(300000, 985), 14775);
  assert.equal(halfPremium(300000, 23), 345); // 子ども・子育て支援金
  assert.equal(halfPremium(410000, 1830), 37515); // 厚生年金 24等級
  assert.equal(halfPremium(98000, 1013), 4964); // 大阪 5等級 4,963.7円 → 切り上げ
});

test('手取り: 雇用保険（令和8年度 一般 5/1000）', () => {
  assert.equal(koyoPremium(300000, 5), 1500);
  assert.equal(koyoPremium(250100, 5), 1250); // 1,250.5円 → 切り捨て
  assert.equal(koyoPremium(250101, 5), 1251); // 1,250.505円 → 切り上げ
});

test('手取り: 源泉所得税（国税庁 電算機計算の特例の計算例）', () => {
  assert.equal(gensenTax(175000, 2, 2026), 210);
  assert.equal(gensenTax(446000, 8, 2026), 940);
  assert.equal(gensenTax(775200, 3, 2026), 59470);
  assert.equal(gensenTax(177000, 2, 2027), 110);
  assert.equal(gensenTax(446000, 8, 2027), 770);
  assert.equal(gensenTax(775200, 3, 2027), 58790);
  assert.equal(gensenTax(100000, 0, 2026), 0);
});

test('手取り: 月給30万円・東京・40歳未満・扶養なし', () => {
  const r = calcTedori({ pay: 300000, pref: '東京都', age: 'under40', year: 2026 });
  assert.equal(r.kenko, 14775);
  assert.equal(r.shienkin, 345);
  assert.equal(r.nenkinPremium, 27450);
  assert.equal(r.koyo, 1500);
  assert.equal(r.shotoku, 6340);
  assert.equal(r.tedori, 249590);
  const r40 = calcTedori({ pay: 300000, pref: '東京都', age: '40to64', year: 2026 });
  assert.equal(r40.kenko, 17205);
  const r70 = calcTedori({ pay: 300000, pref: '東京都', age: '70over', year: 2026 });
  assert.equal(r70.nenkinPremium, 0);
  const c = calcTedori({ pay: 300000, commute: 10000, pref: '東京都', age: 'under40', year: 2026, juminzei: 12000 });
  assert.equal(c.taxable, 245930);
  assert.equal(c.jumin, 12000);
});

test('消費税: 税抜→税込と端数処理', () => {
  assert.deepEqual(fromExcluded(1000, 10), { excl: 1000, tax: 100, incl: 1100 });
  assert.deepEqual(fromExcluded(98, 8, 'floor'), { excl: 98, tax: 7, incl: 105 }); // 7.84円
  assert.equal(fromExcluded(98, 8, 'round').tax, 8);
  assert.equal(fromExcluded(98, 8, 'ceil').tax, 8);
  assert.equal(fromExcluded(105, 10, 'round').tax, 11); // 10.5円は四捨五入で11円
  assert.equal(fromExcluded(104, 10, 'round').tax, 10);
  assert.equal(fromExcluded(1000, 1).incl, 1010);
  assert.equal(divRound(0, 7, 'ceil'), 0);
  // 大きな金額でも小数の誤差が出ない（0.1 × 3 のような誤差）
  assert.equal(fromExcluded(999999999999, 10, 'floor').tax, 99999999999);
  assert.throws(() => fromExcluded(1.5, 10));
  assert.throws(() => fromExcluded(-1, 10));
  assert.throws(() => fromExcluded(100, 10, 'bad'));
});

test('消費税: 税込→税抜（消費税額を先に端数処理）', () => {
  assert.deepEqual(fromIncluded(1100, 10), { excl: 1000, tax: 100, incl: 1100 });
  assert.deepEqual(fromIncluded(1080, 8), { excl: 1000, tax: 80, incl: 1080 });
  // 1,000円 × 10/110 = 90.90…円
  assert.deepEqual(fromIncluded(1000, 10, 'floor'), { excl: 910, tax: 90, incl: 1000 });
  assert.deepEqual(fromIncluded(1000, 10, 'round'), { excl: 909, tax: 91, incl: 1000 });
  assert.equal(fromIncluded(1000, 10, 'ceil').tax, 91);
  assert.deepEqual(fromIncluded(1010, 1), { excl: 1000, tax: 10, incl: 1010 });
});

test('消費税: 税込ちょうどになる税抜価格', () => {
  // 切り捨てだと税込1,000円ちょうどになる税抜価格はない（909円→999円、910円→1,001円）
  const r = excludedPricesFor(1000, 10, 'floor');
  assert.deepEqual(r.exact, []);
  assert.equal(r.below.excl, 909); assert.equal(r.below.incl, 999);
  assert.equal(r.above.excl, 910); assert.equal(r.above.incl, 1001);
  assert.deepEqual(excludedPricesFor(1100, 10, 'floor').exact, [1000]);
  assert.deepEqual(excludedPricesFor(108, 8, 'floor').exact, [100]);
  // 四捨五入なら 909円 + 90.9円 → 1,000円
  assert.deepEqual(excludedPricesFor(1000, 10, 'round').exact, [909]);
  // すべての税込額で、見つけた税抜価格は本当にその税込額になる
  for (const mode of ['floor', 'round', 'ceil']) for (const rate of [10, 8, 1]) for (let incl = 0; incl <= 3000; incl++) {
    const x = excludedPricesFor(incl, rate, mode);
    for (const p of x.exact) assert.equal(fromExcluded(p, rate, mode).incl, incl);
    if (!x.exact.length) { assert.ok(x.below === null || x.below.incl < incl); assert.ok(x.above.incl > incl); }
  }
});

test('消費税: 税率ごとに1回だけ端数処理（インボイス）', () => {
  // 国税庁のチェックシートの例：5,106円と8,359円（10%）→ 消費税額は合計で1回の端数処理で1,346円
  const a = invoiceTotals([{ amount: 5106, rate: 10 }, { amount: 8359, rate: 10 }], 'excl', 'floor');
  assert.equal(a.tax, 1346);
  assert.equal(a.incl, 14811);
  const b = invoiceTotals([{ amount: 1000, rate: 10 }, { amount: 500, rate: 8 }, { amount: 298, rate: 8 }], 'excl', 'floor');
  assert.deepEqual(b.groups.map((g) => [g.rate, g.excl, g.tax]), [[10, 1000, 100], [8, 798, 63]]);
  assert.deepEqual([b.excl, b.tax, b.incl], [1798, 163, 1961]);
  const c = invoiceTotals([{ amount: 1100, rate: 10 }, { amount: 1080, rate: 8 }], 'incl', 'floor');
  assert.deepEqual([c.excl, c.tax, c.incl], [2000, 180, 2180]);
  assert.deepEqual(splitNationalLocal(10), { national: 7.8, local: 2.2 });
  assert.deepEqual(splitNationalLocal(8), { national: 6.24, local: 1.76 });
});

test('消費税: 飲食料品1%の期間と、8%→1%の差（令和8年法律第102号）', () => {
  assert.equal(foodRateOn('2026-12-22'), 8);
  assert.equal(foodRateOn('2027-03-31'), 8);
  assert.equal(foodRateOn('2027-04-01'), 1);
  assert.equal(foodRateOn('2029-03-31'), 1);
  assert.equal(foodRateOn('2029-04-01'), 8);
  assert.throws(() => foodRateOn('2019-09-30'));
  assert.throws(() => foodRateOn(''));
  // 国税庁Q&A 問1-6の例: 10,800円（8%税込）→ 10,100円（1%税込）
  const a = compareFood(10800, 'incl');
  assert.deepEqual([a.excl, a.at8.incl, a.at1.incl, a.diff], [10000, 10800, 10100, 700]);
  assert.equal(compareFood(50000, 'excl').diff, 3500);
  // 国税庁Q&A 問2-4の例: 88円×1%＝0.88円 → 切り捨てで0円
  assert.equal(fromExcluded(88, 1).tax, 0);
  assert.equal(compareFood(0).diff, 0);
  // どの端数処理でも、1%のほうが高くなることはない
  for (const mode of ['floor', 'round', 'ceil']) for (const b of ['incl', 'excl']) for (let n = 0; n <= 3000; n++) assert.ok(compareFood(n, b, mode).diff >= 0);
  // 国税庁Q&A 問2-1のインボイス例: 1%対象40,000円→400円、10%対象10,000円→1,000円
  assert.equal(invoiceTotals([{ amount: 40000, rate: 1 }, { amount: 10000, rate: 10 }]).tax, 1400);
  assert.deepEqual(splitNationalLocal(1), { national: 0.78, local: 0.22 });
});

import { workHours, convertPay, floor1, minimumWage, checkMinimumWage, MIN_WAGE_R8 } from '../assets/js/lib/jikyu.js';

test('時給・月給・年収: 厚労省の計算例（年250日・1日8時間）', () => {
  const h = workHours(8, 250, 'year');
  assert.equal(h.yearHours, 2000);
  assert.ok(Math.abs(h.monthHours - 166.6667) < 1e-3);
  // (180,000円×12)÷(250日×8時間)＝1,080円
  const r = convertPay('monthly', 180000, h);
  assert.ok(Math.abs(r.hourly - 1080) < 1e-9);
  assert.equal(r.annual, 2160000);
  // (25,000円×12)÷2000時間＝150円
  assert.ok(Math.abs(convertPay('monthly', 25000, h).hourly - 150) < 1e-9);
});

test('時給・月給・年収: 単位と賞与', () => {
  assert.equal(workHours(8, 20, 'month').monthHours, 160);
  assert.equal(workHours(8, 5, 'week').daysPerYear, 260);
  assert.equal(workHours(8, 120, 'holidays').daysPerYear, 245);
  const h = workHours(8, 20, 'month');
  const a = convertPay('hourly', 1200, h);
  assert.equal(a.monthly, 192000);
  assert.equal(a.daily, 9600);
  assert.equal(a.annual, 2304000);
  const b = convertPay('annual', 4000000, h, 400000);
  assert.equal(b.monthly, 300000);
  assert.equal(b.hourly, 1875);
  assert.equal(b.annual, 4000000);
  assert.equal(convertPay('monthly', 300000, h, 600000).annual, 4200000);
  assert.throws(() => convertPay('annual', 100, h, 200));
  assert.throws(() => workHours(8, 400, 'year'));
  assert.throws(() => workHours(0, 20, 'month'));
  assert.equal(floor1(1279.99), 1279.9);
  assert.equal(floor1(1080), 1080);
});

test('最低賃金: 令和8年度・発効日で切り替え', () => {
  assert.equal(Object.keys(MIN_WAGE_R8).length, 47);
  assert.deepEqual(minimumWage('東京都', '2026-10-01'), { amount: 1280, from: '2026-10-01', revised: true });
  assert.equal(minimumWage('東京都', '2026-09-30').amount, 1226);
  assert.equal(minimumWage('沖縄県', '2026-12-01').amount, 1023);
  assert.equal(minimumWage('沖縄県', '2026-12-02').amount, 1086);
  assert.equal(checkMinimumWage(1279.9, '東京都', '2026-12-16').ok, false);
  assert.equal(checkMinimumWage(1280, '東京都', '2026-12-16').ok, true);
  assert.throws(() => minimumWage('東京', '2026-12-16'));
});

import { clean, roundTo, ratio, percentOf, toBasisPoints, discount, chainDiscount, originalPrice, changeRate, applyChange, toBuai } from '../assets/js/lib/percent.js';

test('パーセント: 割合と○%の値（小数の誤差を出さない）', () => {
  assert.equal(ratio(30, 120), 25);
  assert.equal(ratio(1, 3), 33.3333333333);
  assert.equal(roundTo(ratio(1, 3), 2), 33.33);
  assert.equal(ratio(150, 100), 150);
  assert.equal(percentOf(3, 10), 0.3); // 3 * 10 / 100 は 0.30000000000000004 になりうる
  assert.equal(percentOf(0.7, 10), 0.07);
  assert.equal(percentOf(2500, 8), 200);
  assert.equal(clean(0.1 + 0.2), 0.3);
  assert.equal(roundTo(1.005, 2), 1.01);
  assert.equal(roundTo(-2.5, 0), -3);
  assert.throws(() => ratio(1, 0));
});

test('パーセント: 割引と端数処理', () => {
  assert.deepEqual(discount(1000, 20), { price: 1000, pct: 20, after: 800, off: 200 });
  assert.equal(discount(1980, 15).after, 1683); // 1683.0
  assert.equal(discount(1999, 15, 'floor').after, 1699); // 1699.15
  assert.equal(discount(1999, 15, 'ceil').after, 1700);
  assert.equal(discount(1990, 25, 'round').after, 1493); // 1492.5 → 1493
  assert.equal(discount(1990, 25, 'floor').after, 1492);
  assert.equal(discount(1000, 12.5).after, 875);
  assert.equal(discount(1000, 100).after, 0);
  assert.throws(() => toBasisPoints(12.345));
  assert.throws(() => toBasisPoints(101));
  assert.throws(() => discount(1000.5, 10));
});

test('パーセント: 2段階の割引は足し算にならない', () => {
  const c = chainDiscount(10000, [20, 10]);
  assert.equal(c.after, 7200);
  assert.equal(c.combined, 28);
  assert.deepEqual(c.steps.map((s) => s.after), [8000, 7200]);
  const d = chainDiscount(999, [30, 30]); // 699.3 → 699 → 489.3 → 489
  assert.equal(d.after, 489);
  assert.equal(d.combined, 51);
});

test('パーセント: 割引後の価格から元の価格', () => {
  assert.deepEqual(originalPrice(800, 20), { exact: 1000, candidates: [1000, 1001] }); // 1001円の2割引 = 800.8 → 切り捨て800円
  assert.deepEqual(originalPrice(800, 20, 'round').candidates, [1000]);
  assert.deepEqual(originalPrice(700, 30, 'ceil').candidates, [999, 1000]); // 999 × 0.7 = 699.3 → 切り上げ700
  const p = originalPrice(1699, 15, 'floor'); // 1998.82… → 1999 * 0.85 = 1699.15 → 1699
  assert.equal(roundTo(p.exact, 2), 1998.82);
  assert.deepEqual(p.candidates, [1999]);
  for (const x of p.candidates) assert.equal(discount(x, 15, 'floor').after, 1699);
  assert.throws(() => originalPrice(0, 100));
});

test('パーセント: 増減率・倍率と歩合', () => {
  assert.deepEqual(changeRate(80, 100), { rate: 25, times: 1.25, diff: 20 });
  assert.deepEqual(changeRate(100, 80), { rate: -20, times: 0.8, diff: -20 });
  assert.equal(changeRate(-100, -50).rate, 50);
  assert.throws(() => changeRate(0, 10));
  assert.equal(applyChange(100, 20), 120);
  assert.equal(applyChange(120, -20), 96); // 2割増しの後に2割引でも元に戻らない
  assert.deepEqual(toBuai(32.5), { text: '3割2分5厘', exact: true });
  assert.deepEqual(toBuai(30), { text: '3割', exact: true });
  assert.deepEqual(toBuai(5), { text: '5分', exact: true });
  assert.deepEqual(toBuai(33.3333), { text: '3割3分3厘', exact: false });
  assert.deepEqual(toBuai(0), { text: '0割', exact: true });
});

import { TSUBO_M2, JO_TYPES, joM2, toM2, fromM2, convertArea, rectArea, maxAdJo, unitPrice } from '../assets/js/lib/menseki.js';

test('面積: 坪と㎡（1坪 = 400/121㎡、1㎡ = 0.3025坪）', () => {
  assert.equal(Number(TSUBO_M2.toFixed(6)), 3.305785);
  assert.equal(fromM2(1, 'tsubo'), 0.3025);
  assert.equal(fromM2(100, 'tsubo'), 30.25);
  assert.equal(toM2(121, 'tsubo'), 400);
  assert.equal(toM2(30.25, 'tsubo'), 100);
  assert.equal(convertArea(37.5, 'tsubo').tsubo, 37.5); // 往復で元に戻る
  assert.equal(convertArea(6, 'jo', 'edoma').jo.edoma, 6);
  assert.equal(toM2(1, 'tan'), toM2(300, 'tsubo'));
  assert.equal(toM2(1, 'cho'), toM2(10, 'tan'));
  assert.equal(toM2(1, 'se'), toM2(30, 'tsubo'));
  assert.equal(fromM2(10000, 'ha'), 1);
  assert.equal(fromM2(10000, 'a'), 100);
  assert.throws(() => toM2(-1, 'm2'));
  assert.throws(() => toM2(1, 'shaku'));
});

test('面積: 畳の種類と換算', () => {
  assert.equal(joM2('koukoku'), 1.62);
  assert.equal(joM2('kyoma'), 1.82405);
  assert.equal(joM2('chukyo'), 1.6562);
  assert.equal(joM2('edoma'), 1.5488);
  assert.equal(joM2('danchi'), 1.445);
  assert.deepEqual(Object.keys(JO_TYPES), ['koukoku', 'kyoma', 'chukyo', 'edoma', 'danchi']);
  assert.equal(toM2(6, 'jo'), 9.72);
  assert.equal(toM2(6, 'jo', 'edoma'), 9.2928);
  assert.equal(fromM2(9.72, 'jo'), 6);
  const c = convertArea(2, 'jo', 'koukoku');
  assert.equal(c.m2, 3.24);
  assert.equal(c.jo.koukoku, 2);
  assert.equal(Number(c.tsubo.toFixed(3)), 0.98);
  assert.throws(() => joM2('ryukyu'));
});

test('面積: 縦×横・広告の畳数・坪単価', () => {
  assert.equal(rectArea(3.6, 2.7), 9.72);
  assert.equal(rectArea(0.1, 0.2), 0.02);
  assert.equal(maxAdJo(9.72), 6);
  assert.equal(maxAdJo(10), 6.1); // 10 ÷ 1.62 = 6.17…
  assert.equal(maxAdJo(9.71), 5.9);
  assert.equal(maxAdJo(0), 0);
  assert.deepEqual(unitPrice(1000000, 'tsubo'), { perTsubo: 1000000, perM2: 302500 });
  assert.deepEqual(unitPrice(302500, 'm2'), { perM2: 302500, perTsubo: 1000000 });
  assert.throws(() => unitPrice(-1, 'm2'));
  assert.throws(() => rectArea(-1, 2));
});

import { fiscalYear, gradeTable, gradeOf, gradesOfBirthYear, agesInYear, birthRange } from '../assets/js/lib/gakunen.js';

test('学年: 年度と生年月日の範囲', () => {
  assert.equal(fiscalYear(parseISODate('2027-03-31')), 2026);
  assert.equal(fiscalYear(parseISODate('2027-04-01')), 2027);
  // 2026年度の小学1年は 2019/4/2〜2020/4/1 生まれ
  assert.deepEqual(birthRange(2026, 0), { from: { y: 2019, m: 4, d: 2 }, to: { y: 2020, m: 4, d: 1 } });
  const t = gradeTable(2026);
  assert.equal(t.length, 3 + 6 + 3 + 3 + 4);
  assert.equal(t[0].label, '年少（幼稚園）');
  assert.deepEqual([t[0].from, t[0].to], [{ y: 2022, m: 4, d: 2 }, { y: 2023, m: 4, d: 1 }]);
  const kou3 = t.find((g) => g.label === '高校3年');
  assert.deepEqual([kou3.from.y, kou3.to.y], [2008, 2009]);
  const dai4 = t.find((g) => g.label === '大学4年');
  assert.deepEqual([dai4.from.y, dai4.to.y], [2004, 2005]);
  // 表の範囲が切れ目なく続いている
  for (let i = 1; i < t.length; i++) assert.equal(t[i].to.y, t[i - 1].from.y);
});

test('学年: 4月1日生まれと4月2日生まれ', () => {
  assert.equal(gradeOf(parseISODate('2019-04-01'), 2026).label, '小学2年');
  assert.equal(gradeOf(parseISODate('2019-04-02'), 2026).label, '小学1年');
  assert.equal(gradeOf(parseISODate('2020-04-01'), 2026).label, '小学1年');
  assert.equal(gradeOf(parseISODate('2013-04-02'), 2026).label, '中学1年');
  assert.equal(gradeOf(parseISODate('2014-04-01'), 2026).label, '中学1年');
  assert.equal(gradeOf(parseISODate('2010-04-02'), 2026).label, '高校1年');
  assert.equal(gradeOf(parseISODate('2024-01-01'), 2026).label, '幼稚園の年少より前');
  assert.equal(gradeOf(parseISODate('2000-01-01'), 2026).label, '大学4年より後（社会人など）');
  const g = gradesOfBirthYear(2012, 2026);
  assert.equal(g.early.label, '中学3年'); // 2012/1/1〜4/1生まれ
  assert.equal(g.late.label, '中学2年'); // 2012/4/2〜12/31生まれ
  assert.deepEqual(agesInYear(1990, 2026), { before: 35, after: 36, kazoe: 37 });
});

import { LEN_UNITS, convertLength, convertAll, fromShakkan, toShakkan, shakkanText } from '../assets/js/lib/nagasa.js';
import { SHAKU_M } from '../assets/js/lib/menseki.js';

test('長さ: 尺・寸・間とm（1尺 = 10/33 m、鯨尺1尺 = 25/66 m）', () => {
  assert.equal(convertLength(1, 'shaku', 'm'), clean(SHAKU_M)); // 面積の定義と同じ
  assert.equal(convertLength(33, 'shaku', 'm'), 10);
  assert.equal(convertLength(10, 'm', 'shaku'), 33);
  assert.equal(convertLength(1, 'm', 'sun'), 33);
  assert.equal(convertLength(1, 'ken', 'shaku'), 6);
  assert.equal(convertLength(1, 'jo', 'shaku'), 10);
  assert.equal(convertLength(1, 'cho', 'ken'), 60);
  assert.equal(convertLength(1, 'ri', 'cho'), 36);
  assert.equal(Number(convertLength(1, 'ri', 'km').toFixed(4)), 3.9273);
  assert.equal(Number(convertLength(1, 'ken', 'cm').toFixed(2)), 181.82);
  assert.equal(Number(convertLength(1, 'shaku', 'cm').toFixed(2)), 30.3);
  assert.equal(Number(convertLength(1, 'sun', 'mm').toFixed(2)), 30.3);
  assert.equal(convertLength(4, 'kshaku', 'shaku'), 5); // 鯨尺は曲尺の1.25倍
  assert.equal(convertLength(1, 'kshaku', 'ksun'), 10);
  assert.equal(Number(convertLength(1, 'kshaku', 'cm').toFixed(2)), 37.88);
  assert.equal(convertLength(1.5, 'km', 'm'), 1500);
  assert.equal(convertLength(0, 'ri', 'mm'), 0);
  assert.throws(() => convertLength(-1, 'm', 'cm'));
  assert.throws(() => convertLength(1, 'feet', 'cm'));
  const all = convertAll(1, 'ken');
  assert.deepEqual(Object.keys(all), Object.keys(LEN_UNITS));
  assert.equal(all.shaku, 6);
  assert.equal(all.sun, 60);
  assert.equal(all.bu, 600);
});

test('長さ: 尺・寸・分の組み合わせと分解', () => {
  assert.equal(fromShakkan({ shaku: 5, sun: 3 }), clean(530 / 330));
  assert.equal(fromShakkan({ ken: 1 }), fromShakkan({ shaku: 6 }));
  assert.equal(fromShakkan({ shaku: 4 }, true), fromShakkan({ shaku: 5 }));
  assert.equal(fromShakkan({ shaku: 3, sun: 3 }), 1); // 3尺3寸 = 1m
  assert.throws(() => fromShakkan({ ken: 1 }, true));
  assert.throws(() => fromShakkan({ sun: -1 }));
  assert.deepEqual(toShakkan(1.6), { ken: 0, shaku: 5, sun: 2, bu: 8, exact: true, text: '5尺2寸8分' });
  assert.equal(toShakkan(1).text, '3尺3寸');
  assert.equal(toShakkan(0.106).text, '3寸5分'); // 柱の3寸5分角 ≒ 10.6cm（0.106m = 34.98分 → 35.0分）
  assert.equal(toShakkan(0.106).exact, false);
  assert.equal(toShakkan(3.64, { withKen: true }).text, '2間1.2分');
  assert.equal(toShakkan(fromShakkan({ ken: 2, shaku: 3 }), { withKen: true }).text, '2間3尺');
  assert.equal(toShakkan(1.515, { kujira: true }).text, '4尺（鯨尺）'); // 399.96分 → 0.1分単位で四捨五入
  assert.equal(toShakkan(fromShakkan({ shaku: 4 }, true), { kujira: true }).text, '4尺（鯨尺）');
  assert.equal(toShakkan(0).text, '0尺');
  assert.equal(shakkanText({ shaku: 1, bu: 2.5 }), '1尺2.5分');
  assert.throws(() => toShakkan(1, { kujira: true, withKen: true }));
});

import { kwh, costByWatts, costByAnnualKwh, compareAnnual, unitPriceFromBill, yenDigits } from '../assets/js/lib/denki.js';

test('電気代: W×時間÷1000 = kWh、kWh×単価 = 円', () => {
  assert.equal(kwh(1000, 1), 1);
  assert.equal(kwh(1200, 10 / 60), 0.2); // ドライヤー1200Wを10分
  assert.equal(kwh(0.5, 24), 0.012);
  assert.throws(() => kwh(-1, 1));
  const c = costByWatts({ watts: 1200, hoursPerDay: 10 / 60, daysPerMonth: 30, price: 31 });
  assert.equal(c.hour.kwh, 1.2);
  assert.equal(c.hour.yen, 37.2);
  assert.equal(c.day.yen, 6.2);
  assert.equal(c.month.kwh, 6);
  assert.equal(c.month.yen, 186);
  assert.equal(c.year.kwh, 72);
  assert.equal(c.year.yen, 2232);
  const led = costByWatts({ watts: 8, hoursPerDay: 5, daysPerMonth: 30, price: 30 });
  assert.equal(led.month.kwh, 1.2);
  assert.equal(led.month.yen, 36);
  assert.throws(() => costByWatts({ watts: 100, hoursPerDay: 25, price: 31 }));
  assert.throws(() => costByWatts({ watts: 100, hoursPerDay: 1, daysPerMonth: 32, price: 31 }));
  assert.throws(() => costByWatts({ watts: 100, hoursPerDay: 1, price: 0 }));
  assert.throws(() => costByWatts({ watts: 100, hoursPerDay: 1, price: NaN }));
});

test('電気代: 1円未満でも0円と表示しない桁数', () => {
  assert.equal(yenDigits(0.031), 3);
  assert.equal(yenDigits(1), 1);
  assert.equal(yenDigits(99.9), 1);
  assert.equal(yenDigits(100), 0);
});

test('電気代: 年間消費電力量・買い替え・請求書からの単価', () => {
  assert.deepEqual(costByAnnualKwh(365, 30), { year: 10950, month: 912.5, day: 30 });
  const cmp = compareAnnual(500, 300, 31);
  assert.equal(cmp.before, 15500);
  assert.equal(cmp.after, 9300);
  assert.equal(cmp.diff, 6200);
  assert.equal(cmp.tenYears, 62000);
  assert.equal(cmp.kwhDiff, 200);
  assert.equal(compareAnnual(300, 500, 31).diff, -6200);
  assert.equal(unitPriceFromBill(9300, 300), 31);
  assert.equal(unitPriceFromBill(10000, 300), clean(10000 / 300));
  assert.throws(() => unitPriceFromBill(1000, 0));
});

import { annuity, schedule, loan, borrowable, burdenRatio } from '../assets/js/lib/loan.js';

test('住宅ローン: 元利均等の返済額と総返済額', () => {
  assert.equal(annuity(1e7, 1.5, 420), 30618);
  assert.equal(annuity(1200000, 0, 12), 100000);
  // 手計算: 120万円・年12%（月1%）・2回 → 1,200,000×0.01×1.0201÷0.0201 = 609,014.9…
  const s = schedule(1200000, 12, 2);
  assert.equal(s.first, 609014);
  assert.equal(s.last, 609015); // 残高 602,986 ＋ 利息 6,029
  assert.equal(s.interest, 18029);
  const r = loan({ principal: 3e7, rate: 1.5, months: 420 });
  assert.equal(r.monthly.first, 91855);
  assert.equal(r.total, 38579007);
  assert.equal(r.interest, 8579007);
  assert.equal(r.years.length, 35);
  assert.equal(r.years.at(-1).balance, 0);
  // ページの説明に書いた数字
  const up = loan({ principal: 3e7, rate: 2.5, months: 420 }), short = loan({ principal: 3e7, rate: 1.5, months: 300 });
  assert.equal(up.monthly.first - r.monthly.first, 15393);
  assert.equal(Math.round((up.total - r.total) / 10000), 647);
  assert.equal(short.monthly.first, 119980);
  assert.equal(Math.round(short.interest / 10000), 599);
});

test('住宅ローン: 元金均等・ボーナス払い・端数の月', () => {
  // 手計算: 120万円・年12%・3回 → 元金40万円ずつ、利息 12,000・8,000・4,000
  assert.deepEqual((({ first, last, total }) => ({ first, last, total }))(schedule(1200000, 12, 3, 'gankin')), { first: 412000, last: 404000, total: 1224000 });
  assert.equal(loan({ principal: 3e7, rate: 1.5, months: 420, method: 'gankin' }).monthly.first, 71428 + 37500);
  const b = loan({ principal: 3e7, rate: 1.5, months: 420, bonus: 6e6 });
  assert.equal(b.monthly.first, 73484);
  assert.equal(b.bonus.first, 110487);
  // 半年単位の期間でも、最後の年の残高が0になり、各年の合計が総返済額と一致する
  for (const o of [{ months: 366, bonus: 6e6 }, { months: 425, bonus: 0 }, { months: 6, bonus: 1e6 }, { months: 1, bonus: 0 }]) {
    for (const method of ['ganri', 'gankin']) {
      const r = loan({ principal: 3e7, rate: 1.234, method, ...o });
      assert.equal(r.years.at(-1).balance, 0);
      assert.equal(r.years.reduce((a, y) => a + y.paid, 0), r.total);
      assert.equal(r.years.reduce((a, y) => a + y.interest, 0), r.interest);
      assert.equal(r.total - r.interest, 3e7);
    }
  }
  assert.throws(() => loan({ principal: 3e7, rate: 1.5, months: 425, bonus: 6e6 }));
  assert.throws(() => loan({ principal: 3e7, rate: 1.5, months: 420, bonus: 3e7 }));
  assert.throws(() => loan({ principal: 3e7, rate: 10.1, months: 420 }));
  assert.throws(() => loan({ principal: 3e7, rate: NaN, months: 420 }));
  assert.throws(() => loan({ principal: 3e7, rate: 1, months: 0 }));
  assert.throws(() => loan({ principal: 3e7, rate: 1, months: 601 }));
  assert.throws(() => loan({ principal: NaN, rate: 1, months: 12 }));
});

test('住宅ローン: 借入額の逆算は返済額の計算と合う', () => {
  assert.equal(borrowable(100000, 1.5, 420), 32660000);
  assert.equal(borrowable(100000, 0, 420), 42000000);
  for (let rate = 0; rate <= 10; rate += 0.25) for (const n of [12, 120, 420, 600]) {
    const p = borrowable(100000, rate, n);
    assert.ok(annuity(p, rate, n) <= 100000, `${rate}% ${n}`);
    assert.ok(annuity(p + 10000, rate, n) >= 100000, `${rate}% ${n}`);
  }
  assert.equal(burdenRatio(1100000, 5000000), 22);
  assert.throws(() => burdenRatio(1, 0));
});

import { kyuyoShotoku, kisoKojo, haigushaKojo, shotokuzei, juminzei, bonusPremium, calcNenshu, incomeForTedori } from '../assets/js/lib/nenshu.js';

test('年収の手取り: 給与所得は国税庁の表（令和8年分）と一致', () => {
  // 「令和8年分 年末調整のしかた」の給与所得控除後の金額の表から
  for (const [a, b] of [[740999, 0], [741000, 1000], [2190999, 1450999], [2191000, 1451000], [2193000, 1453000], [2196000, 1456000], [2199999, 1456000], [2200000, 1460000],
    [2203999, 1460000], [2204000, 1462800], [3200000, 2160000], [3599999, 2437200], [3600000, 2440000], [3604000, 2443200], [4999999, 3556800], [5000000, 3560000],
    [5460000, 3928000], [6599999, 4836800], [6600000, 4840000], [8499999, 6549999], [8500000, 6550000], [20000000, 18050000]]) assert.equal(kyuyoShotoku(a), b, String(a));
  assert.deepEqual([4890000, 4890001, 6550000, 6550001].map(kisoKojo), [1040000, 670000, 670000, 620000]);
  assert.deepEqual([9000000, 9000001, 9500001, 10000001].map((n) => haigushaKojo(n)[0]), [380000, 260000, 130000, 0]);
});

test('年収の手取り: 所得税の速算表', () => {
  // 国税庁 No.2260 の具体例: 700万円 → 974,000円、付加税 20,454円
  assert.equal(shotokuzei(7000000), 994400);
  assert.equal(shotokuzei(0), 0);
  assert.equal(shotokuzei(1949000), 99400); // 97,450 × 1.021 = 99,496.45
  // 税率の境目で税額が飛ばない
  for (const k of [1950000, 3300000, 6950000, 9000000, 18000000]) assert.ok(shotokuzei(k) - shotokuzei(k - 1000) <= 500, String(k));
});

test('年収の手取り: 住民税の非課税の境目と調整控除', () => {
  const j = (shotoku, people, kojo = 430000, diff = 50000) => juminzei({ shotoku, people, kojo, diff }).total;
  assert.equal(j(450000, 0), 0);
  assert.equal(j(450001, 0), 5000 + 1000); // 課税2万円、調整控除のもとは min(5万円, 2万円)。(1,200−600)＋(800−400)
  assert.equal(j(1010000, 1), 0);
  assert.equal(j(1010001, 1), 5000);
  assert.equal(j(1120000, 1), 5000);
  // 課税200万円ちょうど: 20万 − 2,500。課税203万円で差10万円: (10万−3万)×5% = 3,500
  assert.equal(j(2430000, 0), 5000 + 197500);
  assert.equal(j(2460000, 0, 430000, 100000), 5000 + 119700 + 79800);
});

test('年収の手取り: 賞与の保険料と上限', () => {
  const o = { pref: '東京都', age: 'under40' };
  // 1回50万円×2: 健康保険 24,625、支援金 575、厚生年金 45,750、雇用保険 2,500
  assert.deepEqual(bonusPremium({ ...o, bonus: 1000000, times: 2 }), { kenko: 49250, shienkin: 1150, nenkin: 91500, koyo: 5000 });
  // 1,000円未満は切り捨て（雇用保険は切り捨てない）
  assert.deepEqual(bonusPremium({ ...o, bonus: 500999, times: 1 }), { kenko: 24625, shienkin: 575, nenkin: 45750, koyo: 2505 });
  const big = bonusPremium({ ...o, bonus: 8000000, times: 2 });
  assert.equal(big.nenkin, 137250 * 2); // 1回150万円まで
  assert.equal(big.kenko, 197000 + 85202); // 年度の累計573万円まで: 400万円＋173万円（85,202.5 は50銭以下切り捨て）
  assert.equal(bonusPremium({ ...o, age: '70over', bonus: 1e6, times: 2 }).nenkin, 0);
});

test('年収の手取り: ページの例・早見の数字と逆算', () => {
  const o = { pref: '東京都', age: 'under40' };
  const r = calcNenshu({ ...o, income: 5000000 });
  assert.deepEqual([r.kenko, r.shienkin, r.nenkin, r.koyo, r.shakai], [242304, 5652, 450180, 24996, 723132]);
  assert.deepEqual([r.kazei, r.tax, r.jumin.kazei, r.jumin.total, r.tedori], [1796000, 91600, 2406000, 243000, 3942268]);
  assert.equal(r.firstYear, r.tedori + 243000);
  assert.equal(calcNenshu({ ...o, income: 5000000, spouse: true }).tedori - r.tedori, 52400);
  assert.deepEqual([300, 500, 700, 1000].map((m) => Math.round(calcNenshu({ ...o, income: m * 10000 }).tedori / m / 100)), [80, 79, 76, 73]);
  for (const target of [2e6, 3e6, 5e6, 9e6]) {
    const need = incomeForTedori(target, o);
    assert.ok(calcNenshu({ ...o, income: need }).tedori >= target);
    assert.ok(calcNenshu({ ...o, income: need - 10000 }).tedori < target);
  }
  assert.equal(incomeForTedori(2e7, o), null);
  // 内訳の合計が年収に一致し、扶養が増えて手取りが減ることはない
  for (let m = 100; m <= 2000; m += 7) for (const age of ['under40', '40to64', '65to69', '70over']) {
    const p = { pref: '大阪府', age, income: m * 10000, bonus: m * 2000 };
    const a = calcNenshu(p), b = calcNenshu({ ...p, spouse: true, student: 1 });
    assert.equal(a.tedori + a.shakai + a.tax + a.jumin.total, m * 10000);
    assert.ok(b.tedori >= a.tedori, `${m} ${age}`);
  }
  for (const bad of [{ income: 999999 }, { income: 20000001 }, { income: NaN }, { income: 3e6, bonus: 3e6 }, { income: 3e6, bonus: -1 }, { income: 3e6, child: 1.5 }, { income: 3e6, general: NaN }]) assert.throws(() => calcNenshu({ ...o, ...bad }));
  assert.throws(() => incomeForTedori(NaN, o));
});

import { kazoeIn, yakuOf, yakuSchedule, yakuTable, chojuSchedule, chojuTable, CHOJU } from '../assets/js/lib/yakudoshi.js';

test('厄年: 2027年の本厄と前厄・後厄の生まれ年', () => {
  assert.deepEqual(yakuTable(2027, 'male').map((r) => [r.mae, r.hon, r.ato]), [[2004, 2003, 2002], [1987, 1986, 1985], [1968, 1967, 1966]]);
  assert.deepEqual(yakuTable(2027, 'female').map((r) => r.hon), [2009, 1995, 1991, 1967]);
  assert.deepEqual(yakuSchedule(1986, 'male')[1], { kazoe: 42, big: true, optional: false, mae: 2026, hon: 2027, ato: 2028 });
});

test('厄年: 判定と、早見表・生まれ年からの一覧が一致する', () => {
  assert.deepEqual([31, 32, 33, 34, 35, 36, 37, 38, 39].map((k) => yakuOf(k, 'female')?.kind ?? null), [null, '前厄', '本厄', '後厄', null, '前厄', '本厄', '後厄', null]);
  assert.equal(yakuOf(61, 'female').optional, true);
  assert.equal(yakuOf(61, 'male').optional, false);
  for (const sex of ['male', 'female']) for (let y = 1920; y <= 2026; y++) {
    assert.equal(kazoeIn(y, 2027), kazoeAge(Date.UTC(y, 11, 31), Date.UTC(2027, 0, 1)));
    const s = yakuOf(kazoeIn(y, 2027), sex);
    const inSchedule = yakuSchedule(y, sex).find((r) => [r.mae, r.hon, r.ato].includes(2027));
    const inTable = yakuTable(2027, sex).find((r) => [r.mae, r.hon, r.ato].includes(y));
    assert.equal(s?.honyaku, inSchedule?.kazoe);
    assert.equal(s?.honyaku, inTable?.kazoe);
  }
});

test('長寿祝い: 還暦は数えでも満でも同じ年、ほかは1年違う', () => {
  const s = chojuSchedule(1967);
  assert.deepEqual([s[0].byKazoe, s[0].byMan], [2027, 2027]);
  assert.equal(eto(1967).kanshi, eto(2027).kanshi);
  for (const c of s.slice(1)) assert.equal(c.byMan - c.byKazoe, 1);
  const kiju = chojuSchedule(1950).find((c) => c.name === '喜寿');
  assert.deepEqual([kiju.byKazoe, kiju.byMan], [2026, 2027]);
  assert.deepEqual(chojuTable(2027).map((c) => c.byMan), CHOJU.map((c) => 2027 - c.man));
});

import { calcBmi, weightRange, weightForBmi, BMI_CLASSES, BMI_TARGETS } from '../assets/js/lib/bmi.js';

test('BMI: 計算例と判定の境目', () => {
  const r = calcBmi(170, 65);
  assert.deepEqual([r.text, r.cls.name, r.standard, r.diff], ['22.5', '普通体重', 63.6, 1.4]);
  assert.deepEqual(r.normal, { min: 53.5, max: 72.2 });
  // 160cm では 1kg/2.56㎡。ちょうど25・30・35・40は上の区分に入る
  for (const [kg, name] of [[47.35, '低体重（やせ）'], [47.36, '普通体重'], [63.99, '普通体重'], [64, '肥満（1度）'], [76.79, '肥満（1度）'], [76.8, '肥満（2度）'], [89.6, '肥満（3度）'], [102.39, '肥満（3度）'], [102.4, '肥満（4度）']]) {
    assert.equal(calcBmi(160, kg).cls.name, name, String(kg));
  }
  assert.equal(calcBmi(160, 64).text, '25.0');
  assert.equal(calcBmi(160, 63.9).text, '24.96'); // 25.0 と表示して「普通体重」と矛盾しないように
  assert.equal(calcBmi(160, 63.99).text, '24.99');
});

test('BMI: 年齢別の目標（食事摂取基準2025年版 表1）', () => {
  assert.deepEqual(Object.values(BMI_TARGETS).map((t) => t.text), ['18.5〜24.9', '20.0〜24.9', '21.5〜24.9']);
  assert.deepEqual([18, 50, 65].map((a) => calcBmi(160, 51.2, a).target.state), ['in', 'in', 'below']); // BMI 20.0
  assert.deepEqual([18, 50, 65].map((a) => calcBmi(160, 51.1, a).target.state), ['in', 'below', 'below']);
  for (const a of [18, 50, 65]) assert.equal(calcBmi(160, 64, a).target.state, 'above');
});

test('BMI: 体重の範囲・表示・判定が食い違わない', () => {
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  for (let c = 1000; c <= 2500; c += 7) {
    const cm = c / 10;
    for (const a of [18, 50, 65]) {
      const { min, max } = weightRange(cm, BMI_TARGETS[a].from10);
      const st = (kg) => (kg >= 20 ? calcBmi(cm, kg, a).target.state : null);
      if (min < 20.1) continue;
      assert.deepEqual([st(min - 0.1), st(min), st(max), st(max + 0.1)], ['below', 'in', 'in', 'above'], `${cm} ${a}`);
    }
    for (let kg = 20; kg <= 300; kg += 3.37) {
      const r = calcBmi(cm, kg);
      const next = BMI_CLASSES[BMI_CLASSES.indexOf(r.cls) + 1];
      assert.ok(Number(r.text) * 10 >= r.cls.from10 && (!next || Number(r.text) * 10 < next.from10), `${cm} ${kg} ${r.text}`);
      assert.ok(Math.abs(Number(r.text) - r.bmi) <= 0.0500001);
    }
  }
  assert.ok(near(weightForBmi(160, 22), 56.3));
  for (const bad of [[99, 50], [251, 50], [160, 19], [160, 301], [NaN, 50], [160, NaN]]) assert.throws(() => calcBmi(...bad));
  assert.throws(() => weightForBmi(160, 51));
});

import { furusatoLimit, furusatoCost, taxRate, tokureiRate } from '../assets/js/lib/furusato.js';

test('ふるさと納税：ページの「控除されたか」の例（年収500万円・独身で5万円）', () => {
  const c = furusatoCost(50000, furusatoLimit({ pref: '東京都', age: 'under40', income: 5000000 }));
  assert.equal(c.back, 48000); // ワンストップ特例なら全額が住民税から
  assert.equal(c.shotokuzei, 2450);
  assert.equal(c.kihon + c.tokurei, 45550);
});

test('ふるさと納税: 計算例と特例分の割合', () => {
  const o = { pref: '東京都', age: 'under40' };
  const f = furusatoLimit({ ...o, income: 5000000 });
  // 238,000 × 20% ÷ 84.895% + 2,000 = 58,069
  assert.deepEqual([f.shotokuwari, f.cap, f.rate, f.limit], [238000, 47600, 5, 58000]);
  // 国税庁 No.1155 の式。自治体の表の 84.895%・79.79%・69.58% などと一致
  assert.deepEqual([0, 5, 10, 20, 23, 33, 40, 45].map(tokureiRate), [90000, 84895, 79790, 69580, 66517, 56307, 49160, 44055]);
  assert.deepEqual([0, 1000, 1950000, 1951000, 3300000, 3301000, 6950000, 6951000, 9000000, 9001000, 18000000, 18001000, 40001000].map(taxRate), [0, 5, 5, 10, 10, 20, 20, 23, 23, 33, 33, 40, 45]);
  assert.equal(furusatoLimit({ ...o, income: 1000000 }).limit, 0);
  assert.ok(furusatoLimit({ ...o, income: 5000000, other: 276000 }).limit < f.limit);
  assert.throws(() => furusatoLimit({ ...o, income: 5000000, other: -1 }));
});

test('ふるさと納税: 上限までなら自己負担は2,000円、超えると増える', () => {
  for (const age of ['under40', '40to64']) for (const fam of [{}, { spouse: true }, { spouse: true, student: 1 }, { general: 2 }]) {
    for (let m = 200; m <= 2000; m += 3) {
      const f = furusatoLimit({ pref: '大阪府', age, income: m * 10000, ...fam });
      if (!f.limit) continue;
      // 特例分の区分は、所得税の実際の課税所得の区分と同じになる（人的控除の差を戻しているため）
      if (f.nenshu.kazei > 0) assert.ok(Math.abs(f.base - f.nenshu.kazei) <= 1000, `${m}`);
      const c = furusatoCost(f.limit, f);
      const after = f.nenshu.kazei - (f.limit - 2000);
      if (f.nenshu.kazei > 0 && after > 0 && taxRate(after) === taxRate(f.base) && taxRate(f.nenshu.kazei) === f.rate) assert.ok(c.cost <= 2003, `${m} ${c.cost}`);
      assert.ok(furusatoCost(f.limit + 20000, f).cost > c.cost + 5000, `${m}`);
    }
  }
  const f = furusatoLimit({ pref: '東京都', age: 'under40', income: 6770000 });
  assert.ok(furusatoCost(f.limit, f).cost > 5000); // 330万円の境目を少し超えた人
  assert.equal(furusatoCost(0, f).cost, 0);
  assert.equal(furusatoCost(1500, f).cost, 1500);
  assert.throws(() => furusatoCost(NaN, f));
});

import { prepay } from '../assets/js/lib/loan.js';

test('繰上返済: 手計算とページの例', () => {
  // 手計算: 120万円・年10%・3回・元金均等から40万円 → 残り80万円を40万円ずつ2回、利息 6,666＋3,333
  const h = prepay({ principal: 1200000, rate: 10, months: 3, amount: 400000, method: 'gankin' });
  assert.deepEqual(h.kikan, { months: 2, shorter: 1, last: 403333, interest: 9999, saved: 10000 });
  const r = prepay({ principal: 2.5e7, rate: 1.5, months: 300, amount: 1e6 });
  assert.deepEqual([r.base.first, r.base.interest], [99984, 4995049]);
  assert.deepEqual([r.kikan.months, r.kikan.shorter, r.kikan.interest, r.kikan.saved], [286, 14, 4552597, 442452]);
  assert.deepEqual(r.gaku, { first: 95984, less: 4000, interest: 4795281, saved: 199768 });
  // 公式 n = −ln(1 − P r / A) ÷ ln(1 + r) で求めた回数と一致
  assert.equal(Math.ceil(-Math.log(1 - (2.4e7 * 0.00125) / 99984) / Math.log(1.00125)), r.kikan.months);
  // 切り捨ての端数だけの月を作らない（元金均等で12か月分ちょうど）
  assert.equal(prepay({ principal: 2.5e7, rate: 1.5, months: 300, amount: 1e6, method: 'gankin' }).kikan.shorter, 12);
});

test('繰上返済: 期間短縮型のほうが利息が減り、金利0%では減らない', () => {
  for (const method of ['ganri', 'gankin']) for (const rate of [0, 0.3, 1.234, 5, 10]) for (const months of [2, 13, 120, 419, 600]) for (const principal of [100000, 2345678, 3e7]) for (const k of [0.1, 0.5, 0.99]) {
    const r = prepay({ principal, rate, months, amount: Math.floor(principal * k), method });
    const at = `${method} ${rate}% ${months} ${principal} ${k}`;
    assert.ok(r.kikan.months >= 1 && r.kikan.months <= months, at);
    assert.ok(r.gaku.less >= 0 && r.gaku.saved >= 0, at);
    assert.ok(r.kikan.saved >= r.gaku.saved - months, at);
    if (rate === 0) assert.deepEqual([r.kikan.saved, r.gaku.saved], [0, 0], at);
  }
  const o = { principal: 2.5e7, rate: 1.5, months: 300, amount: 1e6 };
  for (const bad of [{ amount: 2.5e7 }, { amount: 9999 }, { amount: NaN }, { months: 0 }, { rate: 11 }, { principal: NaN }]) assert.throws(() => prepay({ ...o, ...bad }));
});

import { calcEnergy, formulaBmr, ageGroup, AGE_GROUPS } from '../assets/js/lib/taisha.js';

test('基礎代謝：国立健康・栄養研究所の式（手計算と一致）', () => {
  // (0.0481×65 + 0.0234×170 − 0.0138×30 − 0.4235) × 1000 ÷ 4.186
  assert.equal(Math.round(formulaBmr('male', 30, 170, 65)), 1497);
  assert.equal(Math.round(formulaBmr('female', 30, 158, 50)), 1127);
  const r = calcEnergy({ sex: 'male', age: 30, cm: 170, kg: 65 });
  assert.equal(r.pal, 1.75);
  assert.equal(Math.round(r.energy), 2620);
});

test('基礎代謝：年齢区分と身体活動レベルの境目、80歳以上は基準値×体重', () => {
  assert.equal(ageGroup(29).label, '18〜29歳');
  assert.equal(ageGroup(30).label, '30〜49歳');
  assert.equal(ageGroup(64).pal[1], 1.75);
  assert.equal(ageGroup(65).pal[1], 1.70);
  const base = { sex: 'female', cm: 150, kg: 50 };
  assert.equal(calcEnergy({ ...base, age: 79 }).useFormula, true);
  const old = calcEnergy({ ...base, age: 80, level: 'low' });
  assert.equal(old.useFormula, false);
  assert.equal(Math.round(old.bmr), 1035); // 20.7 × 50
  assert.equal(Math.round(old.energy), 1449);
  assert.throws(() => calcEnergy({ ...base, age: 75, level: 'high' }), /75歳以上/);
  assert.equal(calcEnergy({ ...base, age: 74, level: 'high' }).pal, 1.90);
  assert.throws(() => calcEnergy({ ...base, age: 17 }), /18歳未満/);
  assert.throws(() => calcEnergy({ ...base, age: 30.5 }));
  assert.throws(() => calcEnergy({ ...base, age: 120, cm: 100, kg: 20, sex: 'x' }));
});

test('基礎代謝：表の転記が互いに合う（参考表2の成人 ≒ 基準値×参照体重×身体活動レベル）', () => {
  for (const g of AGE_GROUPS.filter((x) => x.min >= 18)) {
    for (const sex of ['male', 'female']) {
      const bmr = Math.round((g[sex].ref[0] * g[sex].ref[1]) / 10) * 10;
      g.pal.forEach((p, i) => {
        if (p === null) return assert.equal(g[sex].eer[i], null);
        assert.ok(Math.abs(bmr * p - g[sex].eer[i]) <= 30, `${g.label} ${sex} ${i}: ${bmr * p} と ${g[sex].eer[i]}`);
      });
    }
  }
});

import { choseiKojo, haigushaTokubetsu, seimeiKojo } from '../assets/js/lib/kojo.js';

test('所得金額調整控除：850万円超、1,000万円で頭打ち、端数は切り上げ', () => {
  assert.equal(choseiKojo(8500000, true), 0);
  assert.equal(choseiKojo(8500001, true), 1);
  assert.equal(choseiKojo(9000000, true), 50000);
  assert.equal(choseiKojo(20000000, true), 150000);
  assert.equal(choseiKojo(20000000, false), 0);
});

test('配偶者特別控除：配偶者と本人の所得の境目', () => {
  assert.deepEqual(haigushaTokubetsu(3560000, 620000), [0, 0]);
  assert.deepEqual(haigushaTokubetsu(3560000, 620001), [380000, 330000]);
  assert.deepEqual(haigushaTokubetsu(3560000, 960000), [360000, 330000]);
  assert.deepEqual(haigushaTokubetsu(9000001, 1100000), [180000, 180000]);
  assert.deepEqual(haigushaTokubetsu(10000000, 1330000), [10000, 10000]);
  assert.deepEqual(haigushaTokubetsu(10000000, 1330001), [0, 0]);
  assert.deepEqual(haigushaTokubetsu(10000001, 700000), [0, 0]);
});

test('生命保険料控除：新旧・23歳未満の扶養・合計の限度', () => {
  assert.deepEqual(seimeiKojo(), [0, 0]);
  assert.deepEqual(seimeiKojo({ general: 30000 }), [25000, 21000]);
  assert.deepEqual(seimeiKojo({ general: 200000 }), [40000, 28000]);
  assert.deepEqual(seimeiKojo({ general: 200000 }, true), [60000, 28000]);
  assert.deepEqual(seimeiKojo({ oldGeneral: 200000 }), [50000, 35000]);
  assert.deepEqual(seimeiKojo({ general: 200000, oldGeneral: 30000 }), [40000, 28000]);
  assert.deepEqual(seimeiKojo({ general: 200000, care: 200000, pension: 200000 }, true), [120000, 70000]);
  assert.deepEqual(seimeiKojo({ care: 20001 }), [20001, 16001]);
  assert.throws(() => seimeiKojo({ care: -1 }));
});

test('年収の手取り：追加の控除が所得税と住民税に反映される', () => {
  const o = { pref: '東京都', age: 'under40', income: 5000000 };
  const base = calcNenshu(o);
  // 配偶者の給与136万円は配偶者控除と同じ、137万円は配偶者特別控除で所得税の控除は同じ38万円
  assert.equal(calcNenshu({ ...o, spousePay: 1360000 }).tedori, calcNenshu({ ...o, spouse: true }).tedori);
  assert.deepEqual(calcNenshu({ ...o, spouse: true, spousePay: 1370000 }).haigusha, [380000, 330000]);
  assert.equal(calcNenshu({ ...o, spouse: true, spousePay: 3000000 }).tedori, base.tedori);
  // 生命保険料控除は、課税される所得をその分だけ減らす
  const l = calcNenshu({ ...o, life: { general: 80000 } });
  assert.equal(base.kazei - l.kazei, 40000);
  assert.equal(base.jumin.kazei - l.jumin.kazei, 28000);
  // 16〜18歳は23〜69歳と控除額が同じで、所得金額調整控除の対象にもなる
  const h = { ...o, income: 9000000 };
  assert.equal(calcNenshu({ ...h, teen: 1 }).chosei, 50000);
  assert.equal(calcNenshu({ ...h, general: 1 }).chosei, 0);
  assert.equal(calcNenshu({ ...h, general: 1 }).kazei - calcNenshu({ ...h, teen: 1 }).kazei, 50000);
  const k = calcNenshu({ ...h, kidsElsewhere: true });
  assert.equal(k.chosei, 50000);
  assert.equal(calcNenshu(h).kazei - k.kazei, 50000);
});

test('年金の繰上げ・繰下げ: 増減率と年額', () => {
  assert.equal(adjustPermille(offsetMonths(60)), -240);
  assert.equal(adjustPermille(offsetMonths(60), true), -300);
  assert.equal(adjustPermille(offsetMonths(64, 11)), -4);
  assert.equal(adjustPermille(offsetMonths(66)), 84);
  assert.equal(adjustPermille(offsetMonths(70)), 420);
  assert.equal(adjustPermille(offsetMonths(75)), 840);
  assert.equal(nenkinPlan({ kiso: KISO_FULL_R8, years: 70 }).annual, 1203166);
  assert.equal(nenkinPlan({ kiso: KISO_FULL_R8, kosei: 1000000, years: 60 }).annual, 643948 + 760000);
  assert.equal(rateText(-48), '4.8%減');
});

test('年金の繰上げ・繰下げ: 受け取り始める年齢の範囲', () => {
  for (const [y, m] of [[59, 11], [75, 1], [65, 1], [65, 11], [70, 12]]) assert.throws(() => offsetMonths(y, m));
  assert.equal(offsetMonths(65), 0);
  assert.equal(offsetMonths(66), 12);
  assert.throws(() => nenkinPlan({ kiso: 0, years: 65 }));
  assert.throws(() => nenkinPlan({ kiso: -1, kosei: 100, years: 65 }));
});

test('年金の繰上げ・繰下げ: 総額が並ぶ年齢', () => {
  assert.equal(ageText(breakevenAge(offsetMonths(60))), '80歳10か月');
  assert.equal(ageText(breakevenAge(offsetMonths(60), true)), '76歳8か月');
  assert.equal(ageText(breakevenAge(offsetMonths(70))), '81歳11か月');
  assert.equal(ageText(breakevenAge(offsetMonths(75))), '86歳11か月');
  assert.equal(breakevenAge(0), null);
  // 繰上げはちょうど同額になる月、繰下げは初めて上回る月
  for (const m of [-60, -13, 12, 60, 120]) {
    const a = 1000 + adjustPermille(m), t = breakevenAge(m) - 780;
    assert.ok(m < 0 ? a * (t - m) === 1000 * t : a * (t - m) >= 1000 * t && a * (t - 1 - m) < 1000 * (t - 1));
  }
  assert.equal(totalUntil(1200000, 60, 75), 6000000);
  assert.equal(totalUntil(1200000, 60, 70), 0);
});

test('残業代：1か月平均所定労働時間と1時間あたりの賃金', () => {
  assert.equal(monthlyHours(120, 8), 245 * 8 / 12);
  // 30万円 ÷ 163.33…時間 = 1836.73… → 1837円
  assert.equal(hourlyFromMonthly(300000, 120, 8), 1837);
  // ちょうど50銭は切り上げ（月160時間、240,080円 → 1500.5円）
  assert.equal(monthlyHours(125, 8), 160);
  assert.equal(hourlyFromMonthly(240080, 125, 8), 1501);
  assert.equal(exceedsLegalHours(105, 8), false); // 260日×8時間＝2080時間 ≦ 2085.7時間
  assert.equal(exceedsLegalHours(104, 8), true);
  assert.equal(exceedsLegalHours(200, 9), true);
  assert.throws(() => hourlyFromMonthly(0, 120, 8));
  assert.throws(() => monthlyHours(365, 8));
});

test('残業代：割増率と月60時間の境目', () => {
  const at60 = zangyoPay({ wage: 2000, over: 60 });
  assert.equal(at60.total, 150000);
  assert.equal(at60.rows.length, 1);
  const at61 = zangyoPay({ wage: 2000, over: 61 });
  assert.deepEqual(at61.rows.map((r) => r.amount), [150000, 3000]);
  // 深夜は上乗せ25%だけを足す。法定休日35%。法定内残業は割増なし
  const r = zangyoPay({ wage: 2000, over: 10, holiday: 8, night: 3, inLaw: 5 });
  assert.deepEqual(r.rows.map((x) => x.amount), [25000, 21600, 1500, 10000]);
  assert.equal(r.total, 58100);
  // 1円未満は区分ごとに四捨五入（1001円×1.25×0.5時間＝625.625円）
  assert.equal(zangyoPay({ wage: 1001, over: 0.5 }).total, 626);
  assert.equal(zangyoPay({ wage: 1500 }).total, 0);
});

test('残業代：上限の注意と入力エラー', () => {
  assert.equal(zangyoPay({ wage: 1500, over: 45 }).warnings.length, 0);
  assert.match(zangyoPay({ wage: 1500, over: 45.5 }).warnings[0], /45時間/);
  assert.match(zangyoPay({ wage: 1500, over: 92, holiday: 8 }).warnings[0], /100時間以上/);
  assert.throws(() => zangyoPay({ wage: 1500, over: -1 }));
  assert.throws(() => zangyoPay({ wage: 1500, night: NaN }));
  assert.throws(() => zangyoPay({ wage: 0 }));
});

test('退職金：勤続年数の切り上げと退職所得控除額', () => {
  assert.equal(serviceYears(10, 2), 11);
  assert.equal(serviceYears(10, 0), 10);
  assert.equal(serviceYears(0, 1), 1);
  assert.throws(() => serviceYears(0, 0));
  assert.throws(() => serviceYears(10, 12));
  assert.equal(taishokuKojo(1), 800000);
  assert.equal(taishokuKojo(2), 800000);
  assert.equal(taishokuKojo(3), 1200000);
  assert.equal(taishokuKojo(20), 8000000);
  assert.equal(taishokuKojo(21), 8700000);
  assert.equal(taishokuKojo(30), 15000000);
  assert.equal(taishokuKojo(1, true), 1800000);
});

test('退職金：国税庁の具体例と一致する', () => {
  // No.2732 例1・例2
  const a = taishokuPlan({ amount: 8000000, years: 10, months: 2 });
  assert.deepEqual([a.n, a.kojo, a.kazei, a.shotokuzei], [11, 4400000, 1800000, 91890]);
  assert.deepEqual(a.jumin, { shi: 108000, ken: 72000, total: 180000 });
  assert.equal(a.tedori, 8000000 - 91890 - 180000);
  assert.equal(a.noForm, 1633600);
  const b = taishokuPlan({ amount: 23000000, years: 29, months: 2 });
  assert.deepEqual([b.kojo, b.kazei, b.shotokuzei], [15000000, 4000000, 380322]);
  // No.2740 短期退職手当等の例（退職所得450万円）
  assert.equal(taishokuPlan({ amount: 8000000, years: 4, months: 2 }).kazei, 4500000);
  // No.2737 特定役員の例1（退職所得300万円）
  assert.equal(taishokuPlan({ amount: 5000000, years: 4, months: 9, officer: true }).kazei, 3000000);
});

test('退職金：2分の1の境目・非課税・高額', () => {
  // 短期：控除後がちょうど300万円なら2分の1
  assert.equal(taishokuPlan({ amount: 5000000, years: 5 }).kazei, 1500000);
  assert.equal(taishokuPlan({ amount: 5001000, years: 5 }).kazei, 1501000);
  // 6年目からは短期・役員の扱いにならない
  const g = taishokuPlan({ amount: 10000000, years: 5, months: 1, officer: true });
  assert.deepEqual([g.type, g.kazei], ['general', 3800000]);
  const zero = taishokuPlan({ amount: 8000000, years: 20 });
  assert.deepEqual([zero.kazei, zero.tax, zero.tedori], [0, 0, 8000000]);
  // 1,000円未満の切り捨て
  assert.equal(taishokuPlan({ amount: 8001999, years: 20 }).kazei, 0);
  assert.equal(taishokuPlan({ amount: 8002000, years: 20 }).kazei, 1000);
  assert.equal(shotokuzeiTaishoku(40000000), 13481284);
  assert.throws(() => taishokuPlan({ amount: 0, years: 10 }));
  assert.throws(() => taishokuPlan({ amount: 300000001, years: 10 }));
  assert.throws(() => taishokuPlan({ amount: NaN, years: 10 }));
});

test('失業給付：厚労省の例と区分の境目', () => {
  // 厚労省の発表の例（賃金日額6,000円→4,683円、9,000円→6,013円）
  assert.equal(benefitDaily(6000, 'u45'), 4683);
  assert.equal(benefitDaily(9000, 'u60'), 6013);
  // リーフレットの区分の端の額
  for (const band of ['u30', 'u45', 'u60', 'u65', 'o65']) {
    assert.equal(benefitDaily(1000, band), BENEFIT_MIN);
    assert.equal(benefitDaily(3203, band), 2562);
    assert.equal(benefitDaily(5479, band), 4383);
    assert.equal(benefitDaily(5480, band), 4384);
    assert.equal(benefitDaily(AGE_BANDS[band].wageMax, band), AGE_BANDS[band].benefitMax);
    assert.equal(benefitDaily(100000, band), AGE_BANDS[band].benefitMax);
  }
  assert.equal(benefitDaily(13490, 'u30'), 6745);
  assert.equal(benefitDaily(12120, 'u65'), 5454);
  assert.equal(benefitDaily(12121, 'u65'), 5454);
  // 賃金日額が上がって日額が下がることはない
  for (const band of ['u45', 'u65']) for (let w = 3204; w <= 18300; w++) assert.ok(benefitDaily(w, band) >= benefitDaily(w - 1, band), `${band} ${w}`);
  assert.deepEqual([29, 30, 44, 45, 59, 60, 64, 65].map(ageBand), ['u30', 'u45', 'u45', 'u60', 'u60', 'u65', 'u65', 'o65']);
  assert.equal(wageDaily(250000), 8333);
});

test('失業給付：給付日数と給付制限', () => {
  const d = (age, period, reason, difficult) => benefitDays({ age, period, reason, difficult });
  assert.deepEqual([d(35, 1, 'self'), d(35, 3, 'teinen'), d(64, 4, 'self')], [90, 120, 150]);
  assert.deepEqual([d(29, 1, 'kaiko'), d(34, 1, 'kaiko'), d(44, 1, 'yatoi'), d(45, 4, 'kaiko'), d(60, 4, 'kaiko')], [90, 120, 150, 330, 240]);
  assert.deepEqual([d(30, 2, 'kaiko'), d(35, 2, 'kaiko'), d(29, 3, 'kaiko')], [180, 180, 180]);
  // 加入1年未満：自己都合・定年は受給できず、会社都合ややむを得ない理由は90日
  assert.deepEqual([d(35, 0, 'self'), d(35, 0, 'teinen'), d(35, 0, 'kaiko'), d(35, 0, 'just')], [0, 0, 90, 90]);
  assert.deepEqual([d(44, 1, 'self', true), d(45, 1, 'self', true), d(50, 0, 'kaiko', true)], [300, 360, 150]);
  assert.deepEqual([d(65, 0, 'self'), d(65, 1, 'kaiko')], [30, 50]);
  assert.throws(() => d(20, 3, 'self'));
  assert.throws(() => d(14, 0, 'self'));
  const p = shitsugyoPlan({ monthly: 250000, age: 35, period: 1, reason: 'self' });
  assert.deepEqual([p.wage, p.daily, p.days, p.total, p.wait], [8333, 5775, 90, 519750, 1]);
  assert.equal(shitsugyoPlan({ monthly: 250000, age: 35, period: 1, reason: 'self', repeat: true }).wait, 3);
  assert.equal(shitsugyoPlan({ monthly: 250000, age: 35, period: 1, reason: 'kaiko', repeat: true }).wait, 0);
  assert.equal(shitsugyoPlan({ monthly: 250000, age: 35, period: 1, reason: 'juseki' }).wait, 3);
  assert.throws(() => shitsugyoPlan({ monthly: NaN, age: 35, period: 1, reason: 'self' }));
  assert.throws(() => shitsugyoPlan({ monthly: 250000, age: 35.5, period: 1, reason: 'self' }));
});

test('有給休暇: 厚労省の付与日数の表', () => {
  assert.deepEqual(Y_TYPES.full.days, [10, 11, 12, 14, 16, 18, 20]);
  assert.deepEqual(Y_TYPES.d4.days, [7, 8, 9, 10, 12, 13, 15]);
  assert.deepEqual(Y_TYPES.d3.days, [5, 6, 6, 8, 9, 10, 11]);
  assert.deepEqual(Y_TYPES.d2.days, [3, 4, 4, 5, 6, 6, 7]);
  assert.deepEqual(Y_TYPES.d1.days, [1, 2, 2, 2, 3, 3, 3]);
});

test('有給休暇: 付与日（月末・うるう年）', () => {
  const d = Date.UTC;
  assert.equal(addMonths(d(2026, 3, 1), 6), d(2026, 9, 1));
  assert.equal(addMonths(d(2026, 7, 31), 6), d(2027, 2, 1)); // 2/31 はないので3/1
  assert.equal(addMonths(d(2027, 7, 29), 6), d(2028, 1, 29)); // うるう年
  assert.equal(addMonths(d(2027, 2, 31), 6), d(2027, 9, 1)); // 9/31 はないので10/1
  assert.equal(grant(d(2027, 7, 29), 'full', 2).date, d(2029, 2, 1));
  assert.equal(grant(d(2027, 7, 29), 'full', 5).date, d(2032, 1, 29));
  assert.equal(grant(d(2026, 3, 1), 'full', 1).until, d(2028, 8, 30));
});

test('有給休暇: 入社日からの予定', () => {
  const d = Date.UTC;
  const hire = d(2025, 3, 1);
  const before = yukyuPlan({ hire, type: 'full', on: d(2025, 8, 30) });
  assert.equal(before.latest, null);
  assert.equal(before.daysToNext, 1);
  assert.equal(before.maxDays, 0);
  const day = yukyuPlan({ hire, type: 'full', on: d(2025, 9, 1) });
  assert.equal(day.latest.days, 10);
  assert.equal(day.next.days, 11);
  // 3回目の付与の日には、1回目は時効になっている。
  assert.equal(yukyuPlan({ hire, type: 'full', on: d(2027, 8, 30) }).maxDays, 21);
  assert.equal(yukyuPlan({ hire, type: 'full', on: d(2027, 9, 1) }).maxDays, 23);
  // 20年勤続でも20日で頭打ち、持てるのは40日。
  const long = yukyuPlan({ hire: d(2000, 3, 1), type: 'full', on: d(2026, 11, 24) });
  assert.equal(long.next.days, 20);
  assert.equal(long.maxDays, 40);
  assert.equal(long.schedule.at(-1).service, '29年6か月');
  // 年5日の義務は10日以上の付与だけ。
  assert.equal(grant(hire, 'd4', 3).fiveBy, null);
  assert.equal(grant(hire, 'd4', 4).days, 10);
  assert.ok(grant(hire, 'd4', 4).fiveBy);
  assert.throws(() => yukyuPlan({ hire: NaN, type: 'full', on: hire }), /入社日/);
  assert.throws(() => yukyuPlan({ hire, type: 'x', on: hire }), /働き方/);
});

test('育児休業給付金: 上限・下限と厚労省の例', () => {
  // 支給上限額・下限額（令和8年8月1日から）。
  assert.equal(amount(DAILY_MAX, 30, 67), 332454);
  assert.equal(amount(DAILY_MAX, 30, 50), 248100);
  assert.equal(amount(DAILY_MAX, 28, 67), 310290);
  assert.equal(amount(DAILY_MAX, 28, 13), 60205);
  assert.equal(amount(DAILY_MIN, 30, 67), 64380);
  assert.equal(amount(DAILY_MIN, 30, 50), 48045);
  assert.equal(amount(DAILY_MIN, 28, 13), 11658);
  assert.equal(ikujiDaily(1_000_000), 16540);
  assert.equal(ikujiDaily(50_000), 3203);
  // 賃金日額1万円: 30日で201,000円、28日の上乗せ36,400円。
  assert.equal(amount(ikujiDaily(300000), 30, 67), 201000);
  assert.equal(amount(ikujiDaily(300000), 28, 13), 36400);
});

test('育児休業給付金: 期間と180日の境目', () => {
  const d = Date.UTC;
  // 厚労省の例: 10月5日生まれ。母親は12月1日から、最後は1歳の誕生日の前々日。
  const birth = d(2026, 9, 5);
  const m = ikujiPlan({ monthly: 300000, birth, who: 'mother', length: 'y1' });
  assert.equal(m.start, d(2026, 11, 1));
  assert.equal(m.end, d(2027, 9, 3));
  assert.equal(m.periods.length, 11);
  assert.equal(m.periods[5].pay, 201000);
  assert.equal(m.periods[6].pay, 150000);
  assert.equal(m.periods.at(-1).days, 3); // 10月1日〜3日
  assert.equal(m.total, 201000 * 6 + 150000 * 4 + amount(10000, 3, 50) + 36400);
  // 父親2週間: 14日分の80%。
  const f = ikujiPlan({ monthly: 300000, birth, who: 'father', length: 'w2' });
  assert.equal(f.periods[0].days, 14);
  assert.equal(f.total, 112000);
  assert.equal(ikujiPlan({ monthly: 300000, birth, who: 'father', length: 'w2', support: false }).total, 93800);
  // 1か月は、終了日を含む期間なので暦の日数。
  assert.equal(ikujiPlan({ monthly: 300000, birth, who: 'father', length: 'm1' }).periods[0].days, 31);
  // 6か月: 30日×5 ＋ 最後の実日数。181日目以降は50%。
  const six = ikujiPlan({ monthly: 300000, birth: d(2026, 6, 1), who: 'father', length: 'm6' });
  assert.equal(six.periods.at(-1).days, 31);
  assert.equal(six.periods.at(-1).high, 30);
  assert.equal(six.periods.at(-1).pay, 201000 + 5000);
  assert.throws(() => ikujiPlan({ monthly: 0, birth, who: 'mother', length: 'y1' }), /月給/);
  assert.throws(() => ikujiPlan({ monthly: 1, birth: NaN, who: 'mother', length: 'y1' }), /出産日/);
});

test('育児休業給付金: 月末に始まる場合の支給単位期間（応当日がない月は末日）', () => {
  const d = Date.UTC;
  const r = ikujiPlan({ monthly: 300000, birth: d(2027, 0, 31), who: 'father', length: 'm3' });
  assert.deepEqual(r.periods.map((p) => [p.from, p.to]), [
    [d(2027, 0, 31), d(2027, 1, 27)],
    [d(2027, 1, 28), d(2027, 2, 30)],
    [d(2027, 2, 31), d(2027, 3, 29)],
    [d(2027, 3, 30), d(2027, 3, 30)],
  ]);
});

test('傷病手当金: 日額の端数処理（協会けんぽの支給額例）と上限', () => {
  // 標準報酬月額の平均17万円 → 5,670円 → 3,780円
  assert.equal(shobyoDaily(170000), 3780);
  assert.equal(shobyoDaily(300000), 6667);
  assert.equal(shobyoDaily(260000), 5780);
  const d = Date.UTC;
  const p = { monthly: 500000, start: d(2027, 0, 1), end: d(2027, 0, 31) };
  assert.equal(shobyoPlan({ ...p, short: true }).standard, 320000);
  assert.equal(shobyoPlan({ ...p, short: false }).standard, 500000);
  assert.equal(shobyoPlan({ ...p, monthly: 170000, short: true }).standard, 170000);
});

test('傷病手当金: 待期3日と通算1年6か月', () => {
  const d = Date.UTC;
  const p = { monthly: 300000, start: d(2027, 0, 4) };
  assert.equal(shobyoPlan({ ...p, end: d(2027, 0, 6) }).days, 0);
  const one = shobyoPlan({ ...p, end: d(2027, 0, 7) });
  assert.equal(one.days, 1);
  assert.equal(one.payStart, d(2027, 0, 7));
  assert.equal(one.total, 6667);
  // 厚労省の例は2022年3月4日開始で549日。同じ月日で始まる2028年3月4日でも549日になる。
  const long = shobyoPlan({ monthly: 300000, start: d(2025, 4, 1), end: d(2030, 0, 1) });
  assert.equal(long.capped, true);
  const mhlw = shobyoPlan({ monthly: 300000, start: d(2028, 2, 1), end: d(2030, 0, 1) });
  assert.equal(mhlw.payStart, d(2028, 2, 4));
  assert.equal(mhlw.maxDays, 549);
  assert.throws(() => shobyoPlan({ ...p, end: d(2027, 0, 3) }), /最後の日/);
  assert.throws(() => shobyoPlan({ ...p, monthly: 0, end: d(2027, 0, 9) }), /月給/);
});

test('出産予定日・産休：予定日どおり、多胎、早産・超過、保険料免除の月', () => {
  const D = (y, m, d) => Date.UTC(y, m - 1, d);
  assert.equal(dueFromLmp(D(2026, 9, 24)), D(2027, 7, 1));
  assert.deepEqual(gestation(D(2027, 7, 1), D(2026, 9, 24)), { total: 0, weeks: 0, days: 0 });
  assert.deepEqual(gestation(D(2027, 7, 1), D(2027, 7, 1)), { total: 280, weeks: 40, days: 0 });
  const r = sankyuPlan({ due: D(2027, 7, 1) });
  assert.equal(r.preStart, D(2027, 5, 21));
  assert.equal(r.postEnd, D(2027, 8, 26));
  assert.equal(r.ikujiStart, D(2027, 8, 27));
  assert.equal(r.earliestReturn, D(2027, 8, 13));
  assert.equal(r.days, 98);
  assert.deepEqual(r.exempt, { first: { year: 2027, month: 5 }, last: { year: 2027, month: 7 }, count: 3 });
  assert.equal(sankyuPlan({ due: D(2027, 7, 1), multiple: true }).days, 154);
  // 5日遅れ：産前が5日延びる。10日早い：産前は32日分。
  assert.equal(sankyuPlan({ due: D(2027, 7, 1), birth: D(2027, 7, 6) }).days, 103);
  assert.equal(sankyuPlan({ due: D(2027, 7, 1), birth: D(2027, 6, 21) }).days, 88);
  // 産前休業の前に生まれた場合は出産日から57日。
  assert.equal(sankyuPlan({ due: D(2027, 7, 1), birth: D(2027, 5, 1) }).days, 57);
  // 終了日が月末なら、その月まで免除。
  assert.deepEqual(sankyuPlan({ due: D(2027, 7, 6) }).exempt.last, { year: 2027, month: 8 });
  // うるう年：2028年3月1日の42日前は…（出産日を含む42日）
  assert.equal(sankyuPlan({ due: D(2028, 3, 1) }).preStart, D(2028, 1, 20));
  assert.throws(() => sankyuPlan({ due: NaN }), /出産予定日/);
  assert.throws(() => sankyuPlan({ due: D(2027, 7, 1), birth: D(2028, 7, 1) }), /離れすぎ/);
  // 協会けんぽの支給額例：標準報酬月額17万円 → 3,780円
  assert.equal(teate({ monthly: 170000, days: 98 }).daily, 3780);
  assert.equal(teate({ monthly: 500000, days: 1, short: true }).standard, 320000);
});

test('高額療養費: 区分ごとの限度額（協会けんぽの式）', () => {
  const t = 1000000;
  assert.deepEqual(Object.keys(CLASSES).map((cls) => limit({ cls, total: t })), [271290, 183130, 92940, 61500, 36900]);
  assert.deepEqual(Object.keys(CLASSES).map((cls) => limit({ cls, total: t, period: 'old' })), [254180, 171820, 87430, 57600, 35400]);
  assert.deepEqual(Object.keys(CLASSES).map((cls) => limit({ cls, total: t, many: true })), [140100, 93000, 44400, 44400, 24600]);
  // 総医療費が基準に満たないときは基準額のまま
  assert.equal(limit({ cls: 'u', total: 100000 }), 85800);
});

test('高額療養費: 1%部分は50銭以上切り上げ、窓口負担は10円単位', () => {
  assert.equal(limit({ cls: 'u', total: 286049 }), 85800);
  assert.equal(limit({ cls: 'u', total: 286050 }), 85801);
  assert.equal(copay(100010), 30000);
  assert.equal(copay(100050), 30020);
  assert.equal(copay(1000000, 2), 200000);
});

test('高額療養費: 払い戻し額と、月をまたぐ例', () => {
  const r = kogaku({ total: 1000000, cls: 'u' });
  assert.deepEqual([r.paid, r.refund, r.burden, r.annual], [300000, 207060, 92940, 530000]);
  assert.equal(kogaku({ total: 500000, cls: 'u' }).burden * 2, 175880);
  const small = kogaku({ total: 100000, cls: 'u' });
  assert.deepEqual([small.refund, small.burden], [0, 30000]);
  assert.equal(kogaku({ total: 1000000, cls: 'u', period: 'old' }).annual, null);
  assert.throws(() => kogaku({ total: 0, cls: 'u' }), /医療費/);
  assert.throws(() => kogaku({ total: 1000000, cls: 'x' }), /区分/);
});

test('ローマ字: パスポートの撥音・促音・長音', () => {
  const h = (s) => passportRomaji(s).hepburn;
  const cases = {
    ふじた: 'FUJITA', しんじ: 'SHINJI', なんば: 'NAMBA', ほんま: 'HOMMA', さんぺい: 'SAMPEI', じゅんいち: 'JUNICHI',
    はっとり: 'HATTORI', はっちょう: 'HATCHO', おおの: 'ONO', さとう: 'SATO', ゆうこ: 'YUKO', こうたろう: 'KOTARO',
    せのお: 'SENOO', よこお: 'YOKOO', たかとお: 'TAKATOO', けいこ: 'KEIKO', にいな: 'NIINA', ぢづを: 'JIZUO',
    'まつ・うら': 'MATSUURA', 'こ うら': 'KOURA', タロウ: 'TARO', ﾀﾛｳ: 'TARO', マリー: 'MARI',
  };
  for (const [kana, r] of Object.entries(cases)) assert.equal(h(kana), r, kana);
});

test('ローマ字: 長音の別の書き方と、変換できない入力', () => {
  assert.deepEqual(passportRomaji('おおの'), { hepburn: 'ONO', oh: 'OHNO', spelled: 'OONO' });
  assert.deepEqual(passportRomaji('さとう'), { hepburn: 'SATO', oh: 'SATOH', spelled: 'SATOU' });
  assert.deepEqual(passportRomaji('ゆうこ'), { hepburn: 'YUKO', oh: null, spelled: 'YUUKO' });
  assert.deepEqual(passportRomaji('せのお'), { hepburn: 'SENOO', oh: null, spelled: null });
  assert.equal(passportRomaji(' ').hepburn, '');
  assert.throws(() => passportRomaji('佐藤'), /漢字/);
  assert.throws(() => passportRomaji('てぃな'), /てぃ/);
  assert.throws(() => passportRomaji('あっ'), /っ/);
  assert.throws(() => passportRomaji('abc'), /ひらがなかカタカナ/);
});

test('ローマ字: ふつうの変換', () => {
  assert.equal(toRomaji('とうきょうと しんじゅくく'), 'toukyouto shinjukuku');
  assert.equal(toRomaji('こんや、ぱんを たべる。'), "kon'ya, pan'o taberu. ");
  assert.equal(toRomaji('しんぶん\nラーメン ファイル ヴァイオリン 2こ'), 'shinbun\nraamen fairu vaiorin 2ko');
});

test('ローマ字：長音を省いたあとの母音は書く', () => {
  assert.equal(passportRomaji('おおうち').hepburn, 'OUCHI');
  assert.equal(passportRomaji('おおおか').hepburn, 'OOKA');
  assert.equal(passportRomaji('おおうら').hepburn, 'OURA');
  assert.equal(passportRomaji('ゆううつ').hepburn, 'YUUTSU');
  assert.equal(passportRomaji('おおうち').spelled, 'OOUCHI');
});

test('医療費控除：10万円と所得の5%、200万円の上限', () => {
  assert.deepEqual(iryohiKojo({ paid: 300000, shotoku: 3560000 }), { net: 300000, threshold: 100000, deduction: 200000 });
  assert.equal(iryohiKojo({ paid: 300000, reimbursed: 250000, shotoku: 3560000 }).deduction, 0);
  assert.equal(iryohiKojo({ paid: 100000, shotoku: 1500000 }).deduction, 25000);
  assert.equal(iryohiKojo({ paid: 100000, shotoku: 1999999 }).threshold, 99999);
  assert.equal(iryohiKojo({ paid: 100000, shotoku: 2000000 }).threshold, 100000);
  assert.equal(iryohiKojo({ paid: 5000000, shotoku: 5000000 }).deduction, 2000000);
  assert.equal(iryohiKojo({ paid: 100000, reimbursed: 200000, shotoku: 0 }).net, 0);
  assert.throws(() => iryohiKojo({ paid: NaN, shotoku: 1 }), /医療費/);
  assert.throws(() => iryohiKojo({ paid: -1, shotoku: 1 }), /医療費/);
});

test('セルフメディケーション税制：12,000円を超える分、88,000円まで', () => {
  assert.equal(selfMedKojo({ paid: 20000 }), 8000);
  assert.equal(selfMedKojo({ paid: 12000 }), 0);
  assert.equal(selfMedKojo({ paid: 150000 }), 88000);
});

test('医療費控除で減る税金：税率の境目をまたぐ場合', () => {
  // 課税所得400万円（税率20%）で8,000円の控除：厚労省の資料の例は所得税1,600円・住民税800円（復興特別所得税を除く）
  assert.deepEqual(genzei({ kazei: 4000000, deduction: 8000 }), { shotoku: 1700, jumin: 800, total: 2500 });
  // 200万円から10万円引くと、195万円をまたぐ
  assert.equal(genzei({ kazei: 2000000, deduction: 100000 }).shotoku, 104600 - 96900);
  assert.deepEqual(genzei({ kazei: 0, deduction: 100000 }), { shotoku: 0, jumin: 0, total: 0 });
});

test('医療費控除：所得税がかからなくても住民税は減ることがある', () => {
  assert.deepEqual(genzei({ kazei: 0, juminKazei: 500000, deduction: 100000 }), { shotoku: 0, jumin: 10000, total: 10000 });
});

test('高額療養費の世帯合算：21,000円以上だけを足し、1%部分は足した件の総医療費で計算する', () => {
  const items = [{ total: 200000 }, { total: 200000 }, { total: 50000 }];
  const r = kogakuGassan({ items, cls: 'u' });
  assert.deepEqual(r.rows.map((x) => x.counted), [true, true, false]);
  assert.equal(r.limit, 86940);
  assert.equal(r.refund, 33060);
  assert.equal(r.burden, 135000 - 33060);
  // 21,000円ちょうどは対象。2割の未就学児は総医療費105,000円から
  assert.equal(kogakuGassan({ items: [{ total: 70000 }], cls: 'u' }).rows[0].counted, true);
  assert.equal(kogakuGassan({ items: [{ total: 104900, rate: 2 }], cls: 'u' }).rows[0].counted, false);
  assert.equal(kogakuGassan({ items: [{ total: 105000, rate: 2 }], cls: 'u' }).rows[0].counted, true);
  // 1件だけなら、合算しない計算と同じ
  for (const cls of Object.keys(CLASSES)) for (const total of [30000, 70000, 500000, 3000000]) for (const many of [false, true]) {
    assert.equal(kogakuGassan({ items: [{ total }], cls, many }).burden, kogaku({ total, cls, many }).burden);
  }
  assert.throws(() => kogakuGassan({ items: [], cls: 'u' }), /医療費/);
  assert.throws(() => kogakuGassan({ items: [{ total: 1000 }, { total: -1 }], cls: 'u' }), /医療費/);
});

test('高額療養費70歳以上：厚労省の世帯合算の例（75歳以上・1割・平成30年8月〜の限度額57,600円）', () => {
  // Aさん入院49万円、Bさん外来8万円＋薬局4万円 → 49,000＋12,000＝61,000円、超えた3,400円が戻る
  const r = kogaku70({ persons: [{ stay: 490000, rate: 1 }, { out: 120000, rate: 1 }], cls: 'ippan', period: 'old' });
  assert.equal(r.paid, 61000);
  assert.equal(r.burden, 57600);
  assert.equal(r.refund, 3400);
});

test('高額療養費70歳以上：外来は個人ごとに先に限度額をかける', () => {
  // 2割で外来30万円（6万円）→ 2万2千円。2人とも同じなら4万4千円で、世帯の61,500円以下
  const two = kogaku70({ persons: [{ out: 300000 }, { out: 300000 }], cls: 'ippan' });
  assert.equal(two.burden, 44000);
  assert.equal(two.refund, 76000);
  // 入院を足すと世帯の限度額まで
  assert.equal(kogaku70({ persons: [{ out: 300000, stay: 500000 }], cls: 'ippan' }).burden, 61500);
  assert.equal(kogaku70({ persons: [{ out: 300000, stay: 500000 }], cls: 'ippan', many: true }).burden, 44400);
  // 住民税非課税Ⅰは多数回該当がない。外来だけの限度額は多数回でも変わらない
  assert.equal(kogaku70({ persons: [{ stay: 500000, rate: 1 }], cls: 'low1', many: true }).burden, 15700);
  assert.equal(kogaku70({ persons: [{ out: 500000 }], cls: 'ippan', many: true }).burden, 22000);
});

test('高額療養費70歳以上：現役並みは外来の限度額がなく、70歳未満の区分と同じ式', () => {
  for (const [cls, u70] of [['g3', 'a'], ['g2', 'i'], ['g1', 'u']]) {
    for (const period of ['new', 'old']) {
      assert.equal(kogaku70({ persons: [{ out: 400000, stay: 600000, rate: 1 }], cls, period }).burden, kogaku({ total: 1000000, cls: u70, period }).burden);
    }
  }
  assert.equal(CLASSES70.g1.active, 'u');
  assert.throws(() => kogaku70({ persons: [{}], cls: 'ippan' }), /医療費/);
  assert.throws(() => kogaku70({ persons: [{ out: -1 }], cls: 'ippan' }), /医療費/);
  assert.throws(() => kogaku70({ persons: [{ out: 1000 }], cls: 'u' }), /区分/);
});

test('高額療養費：70歳未満と70歳以上が混じる世帯は、70歳以上を先に計算してから合算する', () => {
  const persons = [{ out: 200000 }];
  const r = kogakuKonzai({ items: [{ total: 1000000 }], persons, cls: 'u', cls70: 'ippan' });
  assert.equal(r.over.burden, 22000);
  assert.equal(r.combined, 322000);
  assert.equal(r.limit, 94940); // 85,800＋(120万−286,000)×1%
  assert.equal(r.burden, 94940);
  assert.equal(r.refund, 245060);
  // 70歳未満が21,000円未満だけなら、合算には入らず、そのまま払う
  const s = kogakuKonzai({ items: [{ total: 50000 }], persons, cls: 'u', cls70: 'ippan' });
  assert.equal(s.burden, 15000 + 22000);
  assert.equal(s.refund, 18000);
  // 現役並みの本人（70歳以上）と70歳未満の配偶者
  const g = kogakuKonzai({ items: [{ total: 500000 }], persons: [{ stay: 500000 }], cls: 'u', cls70: 'g1' });
  assert.equal(g.over.burden, 87940); // 85,800＋(50万−286,000)×1%
  assert.equal(g.limit, 92940);
  assert.equal(g.burden, 92940);
  // 払う額と戻る額の合計は、窓口の合計
  assert.equal(g.burden + g.refund, g.paid);
});
test('高額療養費：混じる世帯の区分の組み合わせ', () => {
  const p = { items: [{ total: 100000 }], persons: [{ out: 100000 }] };
  for (const [cls70, list] of Object.entries(PAIRS)) for (const cls of list) assert.ok(kogakuKonzai({ ...p, cls, cls70 }).burden > 0);
  assert.throws(() => kogakuKonzai({ ...p, cls: 'o', cls70: 'ippan' }), /組み合わせ/);
  assert.throws(() => kogakuKonzai({ ...p, cls: 'u', cls70: 'g3' }), /組み合わせ/);
  assert.throws(() => kogakuKonzai({ ...p, persons: [{}], cls: 'u', cls70: 'ippan' }), /医療費/);
});

test('割り勘の傾斜配分：小数の比率でも、割り切れる額は切り上げない', () => {
  const r = splitWeighted(1000, [{ count: 1, weight: 0.1 }, { count: 3, weight: 0.3 }], 1);
  assert.deepEqual(r.rows.map((x) => x.each), [100, 300]);
  assert.equal(r.surplus, 0);
  // 割り切れないときは、これまでどおり切り上げる
  assert.deepEqual(splitWeighted(1001, [{ count: 1, weight: 0.1 }, { count: 3, weight: 0.3 }], 1).rows.map((x) => x.each), [101, 301]);
  assert.throws(() => splitWeighted(3000, [{ count: 1.5, weight: 1 }, { count: 1.5, weight: 1 }]), /整数/);
  assert.throws(() => splitWeighted(3000, [{ count: 2, weight: -1 }, { count: 4, weight: 1 }]), /0以上/);
});

test('源泉徴収票の読み解き', () => {
  const base = { shiharai: 5000000, ato: 3560000, kojo: 1830000, gensen: 88200, shakai: 750000 };
  const r = readGensenhyo(base);
  // 課税所得173万円 × 5% = 86,500円 → ×102.1% = 88,316.5円 → 100円未満切り捨て 88,300円
  assert.equal(r.kazei, 1730000);
  assert.equal(r.rate, 5);
  assert.equal(r.tax, 88300);
  assert.equal(r.diff, -100);
  assert.equal(r.hikareta, 1440000);
  assert.equal(r.nokori, 4161800);
  assert.equal(r.tedori, null);
  assert.equal(readGensenhyo({ ...base, jumin: 240000 }).tedori, 3921800);
  assert.equal(readGensenhyo({ ...base, jumin: 0 }).tedori, 4161800);
  assert.equal(readGensenhyo({ shiharai: 2000000, gensen: 30000, jumin: 100000 }).tedori, 1870000);
  assert.throws(() => readGensenhyo({ ...base, jumin: NaN }), /住民税/);
  assert.throws(() => readGensenhyo({ ...base, jumin: 6000000 }), /1年分/);
  assert.equal(readGensenhyo({ ...base, loan: 1000000 }).tax, 0);
  assert.equal(readGensenhyo({ ...base, kojo: 5000000, gensen: 0 }).tax, 0);
  assert.equal(readGensenhyo({ shiharai: 2000000, gensen: 30000 }).adjusted, false);
  assert.throws(() => readGensenhyo({ ...base, ato: null }), /両方/);
  assert.throws(() => readGensenhyo({ ...base, ato: 6000000 }), /順番/);
  assert.throws(() => readGensenhyo({ ...base, shiharai: 0, gensen: 0 }), /支払金額/);
  assert.throws(() => readGensenhyo({ ...base, gensen: NaN }), /源泉徴収税額/);
});
