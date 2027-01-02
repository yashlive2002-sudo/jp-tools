import { kichijitsuList } from '../assets/js/lib/kichijitsu.js';
import { toWareki } from '../assets/js/lib/wareki.js';
// generators.mjs の続き（積立・時間・ガソリン代・偏差値の早見表）。
import { basic as jishin } from '../assets/js/lib/jishin.js';
import { OVER70, UNDER70 } from '../assets/js/lib/gassan.js';
import { yotei } from '../assets/js/lib/yoteinozei.js';
import { LIMITS, kaigoService } from '../assets/js/lib/kaigoservice.js';
import { tsumitate, doubleYears } from '../assets/js/lib/tsumitate.js';
import { breakdown } from '../assets/js/lib/kinshu.js';
import { toDecimal } from '../assets/js/lib/jikan.js';
import { tripCost, COMMUTE_LIMITS } from '../assets/js/lib/nenpi.js';
import { topPercent } from '../assets/js/lib/hensachi.js';
import { sozokuPlan } from '../assets/js/lib/sozoku.js';
import { rekinen } from '../assets/js/lib/zoyo.js';
import { DOCS, inshi } from '../assets/js/lib/inshi.js';
import { ACTIVITIES, byKey, burn } from '../assets/js/lib/undo.js';
import { ichiji as mankiIchiji } from '../assets/js/lib/manki.js';
import { gain as goldGain, extraTax as goldTax } from '../assets/js/lib/gold.js';
import { fxTax } from '../assets/js/lib/fx.js';
import { walk, SPEEDS as WALK_SPEEDS } from '../assets/js/lib/hosu.js';
import { compare as niniCompare } from '../assets/js/lib/ninikeizoku.js';
import { shohinouzei } from '../assets/js/lib/shohinouzei.js';
import { taxCut } from '../assets/js/lib/ideco.js';
import { yokoku, kyugyo } from '../assets/js/lib/heikinchingin.js';
import { kekkin } from '../assets/js/lib/kekkin.js';
import { leave } from '../assets/js/lib/taishokubi.js';
import { monthly as shahoMonth } from '../assets/js/lib/shakaihoken.js';
import { feetInches, convert } from '../assets/js/lib/tani.js';
import { invoice } from '../assets/js/lib/gensen.js';
import { ASSETS, straightRate } from '../assets/js/lib/genka.js';
import { BUILDINGS } from '../assets/js/lib/joto.js';
import { pension } from '../assets/js/lib/nenkingaku.js';

import { menjo, PREMIUM_R8 } from '../assets/js/lib/kokunen.js';
import { KISO_FULL_R8 } from '../assets/js/lib/nenkin.js';
import { kabuTax } from '../assets/js/lib/kabu.js';
import { entai, RATES } from '../assets/js/lib/entai.js';
import { jigyo } from '../assets/js/lib/jigyo.js';
import { convert as shinsu } from '../assets/js/lib/shinsu.js';
import { factor, divisors } from '../assets/js/lib/yakusu.js';
import { RATES as TAX_RATES, incomeTax, nenkinTax } from '../assets/js/lib/shotokuzei.js';
import { risoku } from '../assets/js/lib/risoku.js';
import { kakyu } from '../assets/js/lib/kakyu.js';
import { rourei as shienRourei } from '../assets/js/lib/shien.js';
import { selfLimit, familyLimit, salaryMax } from '../assets/js/lib/tokuji.js';
import { kojinnenkin } from '../assets/js/lib/kojinnenkin.js';
import { bunkatsu } from '../assets/js/lib/bunkatsu.js';
import { hayami, kakemochi } from '../assets/js/lib/kakemochi.js';
import { tochu, fromMonthly } from '../assets/js/lib/tochu.js';
import { kafu } from '../assets/js/lib/kafu.js';
import { fukugyo } from '../assets/js/lib/fukugyo.js';
import { dattai, kokumin, unit } from '../assets/js/lib/dattai.js';
import { priceFor, fromPrice, discountTimes } from '../assets/js/lib/rieki.js';
import { password } from '../assets/js/lib/password.js';
import { parse as iroParse } from '../assets/js/lib/iro.js';
import { pay as madoguchiPay } from '../assets/js/lib/madoguchi.js';
import { CITIES, diff as tzDiff, offset as tzOffset } from '../assets/js/lib/jisa.js';
import { period } from '../assets/js/lib/kinzoku.js';
import { SHAPES, shape } from '../assets/js/lib/zukei.js';
import { real } from '../assets/js/lib/hi.js';
import { calcShoyo, SHOYO_RATES, SHOYO_TABLES } from '../assets/js/lib/shoyo.js';
import { KINDS, limits, credit } from '../assets/js/lib/jutaku.js';
import { zaishoku, izoku, shogai } from '../assets/js/lib/nenkin3.js';
import { gakureki } from '../assets/js/lib/gakureki.js';
import { DRINKS, grams } from '../assets/js/lib/alcohol.js';
import { hms } from '../assets/js/lib/hayasa.js';
import { kaigohoken, CITIES as KAIGO } from '../assets/js/lib/kaigohoken.js';
import { tidy } from '../assets/js/lib/seiri.js';
import { nenkinTedori } from '../assets/js/lib/nenkintedori.js';
import { payment, MONTHS as NENKIN_MONTHS } from '../assets/js/lib/nenkinbi.js';
import { weekday as nbWeekday } from '../assets/js/lib/dates.js';
import { jifu, salaryLimit as jifuLine } from '../assets/js/lib/jifu.js';
import { byUnit, byRate } from '../assets/js/lib/bunkiten.js';
import { seconds as sendSec, usage as gigaUse, timeText } from '../assets/js/lib/tsushin.js';
import { solve as solve2, simplify as simpleRoot, rootText } from '../assets/js/lib/niji.js';
import { touki } from '../assets/js/lib/touki.js';
import { exchange } from '../assets/js/lib/kawase.js';
import { payday } from '../assets/js/lib/kyuryobi.js';
import { nishinomiya } from '../assets/js/lib/suido.js';
import { polygon } from '../assets/js/lib/takakukei.js';
import { sin as sinD, cos as cosD, tan as tanD } from '../assets/js/lib/sankaku.js';
import { karikae } from '../assets/js/lib/karikae.js';
import { CARS, BIKES, heavyYear } from '../assets/js/lib/kei.js';
import { comb as nCr, fact as nFact, text as bigText } from '../assets/js/lib/junretsu.js';
import { once as winOnce, tries as winTries } from '../assets/js/lib/kakuritsu.js';
import { baseDaily as rosaiBase, perDay as rosaiDay } from '../assets/js/lib/rosai.js';
import { bukka, half as halfYears } from '../assets/js/lib/bukka.js';
import { need as fireNeed } from '../assets/js/lib/fire.js';
import { phases as moonPhases, rokuyo, fromKyureki } from '../assets/js/lib/tsuki.js';
import { holidayName } from '../assets/js/lib/holidays.js';
import { kotei } from '../assets/js/lib/kotei.js';
import { jido, ym } from '../assets/js/lib/jido.js';
import { limit as freeLimit, salaryLimit, AREAS } from '../assets/js/lib/hikazei.js';
import { kouki as koukiPlan, PREFS as KOUKI } from '../assets/js/lib/kouki.js';
import { chars as speechChars } from '../assets/js/lib/speech.js';
import { kokuho as kokuhoPlan, CITIES as KOKUHO } from '../assets/js/lib/kokuho.js';
import { kariire, flatRatio } from '../assets/js/lib/kariire.js';
import { loan as loanPlan } from '../assets/js/lib/loan.js';
import { calcTedori } from '../assets/js/lib/tedori.js';
import { calcNenshu as nenshuPlan } from '../assets/js/lib/nenshu.js';
import { hoyo as hoyoPlan, YEARS as HOYO_YEARS } from '../assets/js/lib/hoyo.js';
import { splitRoundUp } from '../assets/js/lib/warikan.js';
import { shiftMonths as shiftM } from '../assets/js/lib/dates.js';
import { erasOfYear as erasY } from '../assets/js/lib/wareki.js';
import { renkyu, bridge, md } from '../assets/js/lib/calendar.js';
import { stack } from '../assets/js/lib/tanka.js';
import { GROUPS as SLEEP, guideText, bedtime, clock } from '../assets/js/lib/suimin.js';
import { kakei, ITEMS } from '../assets/js/lib/kakei.js';
import { toRoman } from '../assets/js/lib/roman.js';
import { monthlyFromWeek } from '../assets/js/lib/baito.js';
import { premium as kabePremium } from '../assets/js/lib/kabe.js';
import { limits as kenpeiLimits } from '../assets/js/lib/kenpei.js';
import { equalOff } from '../assets/js/lib/point.js';
import { kaigo } from '../assets/js/lib/kaigo.js';
import { keizoku, rate as keizokuRate } from '../assets/js/lib/koyokeizoku.js';
import { kyoiku, TYPES as KYOIKU } from '../assets/js/lib/kyoiku.js';
import { saishushoku, TOTAL_DAYS, need as saishuNeed } from '../assets/js/lib/saishushoku.js';
import { A as KAMI_A, B as KAMI_B, OTHERS, ENVELOPES, NAMES as KAMI, fit as kamiFit } from '../assets/js/lib/kami.js';
import { KINDS as DRILL } from '../assets/js/lib/drill.js';
import { nthDay, DOW } from '../assets/js/lib/daiyobi.js';
import { chintai } from '../assets/js/lib/chintai.js';
import { toKanji, yomi, mixed, STYLES as KANJI } from '../assets/js/lib/kanjisu.js';
import { anbun, METHODS as ANBUN } from '../assets/js/lib/anbun.js';
import { periods } from '../assets/js/lib/jikanwari.js';
import { calcNenshu as juminNenshu } from '../assets/js/lib/nenshu.js';
import { tokubetsu, hikazeiLimit } from '../assets/js/lib/juminzei.js';
import { wallpaper } from '../assets/js/lib/naiso.js';
import { convert as spoon, toFraction, toFine } from '../assets/js/lib/ryori.js';
import { layout as yoshiLayout } from '../assets/js/lib/yoshi.js';
import { SPEED } from '../assets/js/lib/bingo.js';
import { roundRobin, tournament } from '../assets/js/lib/taisen.js';
import { touban, fullCycle } from '../assets/js/lib/touban.js';
import { needed } from '../assets/js/lib/seiseki.js';
import { PARKING_CAP } from '../assets/js/lib/tsukin.js';
import { byTimes, ml } from '../assets/js/lib/kishaku.js';
import { parse as bunsuParse, decimal } from '../assets/js/lib/bunsu.js';
import { kyufu } from '../assets/js/lib/jitan.js';
import { GROUPS as PFC, target as pfcTarget, fromKcal } from '../assets/js/lib/pfc.js';
import { COMMON, PAPERS, need, resize } from '../assets/js/lib/aspect.js';
import { SPEEDS, chars } from '../assets/js/lib/speech.js';
import { ribo } from '../assets/js/lib/ribo.js';
import { convert as zenhanConvert, TARGETS as ZENHAN_TARGETS, PRESETS as ZENHAN_PRESETS } from '../assets/js/lib/zenhan.js';
import { toTarget, fmt as shioExact } from '../assets/js/lib/shokuensui.js';

const n = (x) => Math.round(x).toLocaleString('ja-JP');
const kamiOptions = (pick) => KAMI.map((x) => `<option value="${x}"${x === pick ? ' selected' : ''}>${x}</option>`).join('');
const cityOptions = (pick) => CITIES.map(([tz, name]) => `<option value="${tz}"${tz === pick ? ' selected' : ''}>${name}</option>`).join('');
const shapeTable = (dim) => table(['図形', '公式'], Object.values(SHAPES).filter((d) => d[4] === dim).map((d) => [d[0], d[2]]));
/** 小数第1位まで（切り捨て）。上限の額を、四捨五入で大きく見せないため。 */
const dec1 = (v) => (Math.floor(v * 10 + 1e-6) / 10).toLocaleString('ja-JP');
const shioFmt = (g) => shioExact(Math.round(g * 10) / 10);
export const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map((h) => (h ? `<th>${h}</th>` : '<td></td>')).join('')}</tr></thead><tbody>\n${rows
  .map(([h, ...c]) => `<tr>${h ? `<th>${h}</th>` : '<td></td>'}${c.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`;

const tsumitateTable = (rate) => table(['毎月', '10年', '20年', '30年'], [10000, 30000, 50000, 100000].map((monthly) => [`${monthly / 10000}万円`,
  ...[10, 20, 30].map((years) => { const r = tsumitate({ monthly, rate, years }); return `${n(r.value / 10000)}万円<br><span class="small">元本${n(r.paid / 10000)}万円</span>`; })]));

const sozokuTable = (spouse) => table(['遺産の額', '子1人', '子2人', '子3人'], [5000, 6000, 8000, 10000, 15000, 20000, 30000, 50000].map((man) => [`${man >= 10000 ? `${man / 10000}億` : `${n(man)}万`}円`,
  ...[1, 2, 3].map((count) => { const t = sozokuPlan({ estate: man * 10000, spouse, kind: 'child', count }).payable; return t ? `${n(t / 10000)}万円` : '0円'; })]));
const yenMan = (x) => (x >= 1e8 ? `${x / 1e8}億円` : `${n(x / 1e4)}万円`);
const inshiYen = (doc, amount) => `${n(inshi({ doc, amount, date: '2026-12-25' }).tax)}円`;

const f1 = (x) => x.toLocaleString('ja-JP', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
/** 2組を横に並べた対応表（スマホで縦に長くしないため）。 */
const renkyuTable = (y) => table(['連休', '日数'], renkyu(y).map((r) => [`${md(r.from)}〜${md(r.to)}`, `${r.days}日`]));
const pairs = (a, b, list, fn) => { const h = Math.ceil(list.length / 2); return table([a, b, a, b], list.slice(0, h).map((x, i) => [x, fn(x), ...(list[i + h] === undefined ? ['', ''] : [`<strong>${list[i + h]}</strong>`, fn(list[i + h])])])); };

export const kurashiGenerators = {
  'juminzei-table': () => table(['年収', '独身', '配偶者を扶養', '配偶者と高校生'], [150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 800, 900, 1000].map((m) => [`${n(m)}万円`, ...[{}, { spouse: true }, { spouse: true, teen: 1 }].map((o) => { const { total } = juminNenshu({ income: m * 10000, pref: '東京都', age: 'under40', ...o }).jumin; return total ? `${n(total)}円<br><span class="small">月約${n(tokubetsu(total).month)}円</span>` : '0円'; })])),
  'juminzei-hikazei': () => table(['扶養している人', '年収'], [0, 1, 2, 3, 4].map((k) => [k ? `${k}人` : 'なし（独身など）', `約${dec1(hikazeiLimit(k) / 10000)}万円以下`])),
  'kabe-premium': () => table(['年収（月の給料）', '40歳未満', '40〜64歳'], [1060000, 1200000, 1300000, 1500000, 1800000].map((pay) => [`${pay / 10000}万円（${n(Math.floor(pay / 12))}円）`, ...[30, 50].map((age) => `年${n(kabePremium({ pay, age }))}円`)])),
  'shoyo-table': () => table(['賞与の額面', '月給25万円', '月給30万円', '月給40万円'], [10, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 100, 120, 150, 200].map((man) => [`${man}万円`,
    ...[250000, 300000, 400000].map((pay) => { const r = calcShoyo({ bonus: man * 10000, pay, pref: '東京都', age: 'under40', year: 2026 }); return `${f1(r.tedori / 10000)}万円`; })])),
  // 甲欄の扶養0〜3人。行は率、セルは前月の給与（社会保険料控除後）の下限。2026年分。
  'shoyo-rate-table': () => table(['率', '0人', '1人', '2人', '3人'], SHOYO_RATES.map((rate, i) => [`${(rate / 1000).toFixed(3)}%`,
    ...[0, 1, 2, 3].map((d) => (i === 0 ? `${SHOYO_TABLES[2026][d][0] / 10}未満` : `${(SHOYO_TABLES[2026][d][i - 1] / 10).toLocaleString('ja-JP')}〜`))])),
  'jutaku-table': () => ['new', 'used'].map((house) => `<h3>${house === 'new' ? '新築' : '中古'}</h3>${table(['', '上限', '子育て・若い夫婦', '期間'], Object.entries(KINDS).map(([kind, name]) => { const c = (young) => { const l = limits({ house, kind, year: 2026, young }); return l.years ? `${f1(credit(Infinity, l.limit) / 10000)}万円` : '対象外'; }; const y = limits({ house, kind, year: 2026 }).years; return [name, c(false), c(true), y ? `${y}年` : '―']; }))}`).join(''),
  'zaishoku-table': () => table(['給料（月）', '年金5万円', '10万円', '15万円'], [40, 50, 55, 60, 65, 70, 80, 90].map((man) => [`${man}万円`, ...[5, 10, 15].map((k) => { const r = zaishoku({ kosei: k * 10000, pay: Math.min(man, 65) * 10000, bonus: Math.max(0, man - 65) * 120000 }); return r.stop ? (r.pay ? `<span style="white-space:nowrap">−${f1(r.stop / 10000)}万円</span>` : '全額停止') : '0円'; })])),
  'izoku-table': () => table(['子の人数', '1年の額', '1か月あたり'], [1, 2, 3, 4].map((c) => { const r = izoku({ type: 'kokunen', who: 'wife', age: 40, children: c }); return [`${c}人`, `${n(r.kiso)}円`, `約${n(r.monthly)}円`]; })),
  'shogai-table': () => table(['子の人数', '1級（1年）', '2級（1年）'], [0, 1, 2, 3].map((c) => [c ? `${c}人` : 'なし', ...[1, 2].map((grade) => { const r = shogai({ type: 'kokunen', grade, children: c }); return `${n(r.total)}円<br><span class="small">月 約${n(r.monthly)}円</span>`; })])),
  'gakureki-table': () => table(['生まれた年', '中学 卒業', '高校 卒業', '大学 卒業'], Array.from({ length: 32 }, (_, i) => 2011 - i).map((y) => { const r = gakureki({ y, m: 4, d: 2 }).rows, c = (k) => `${r[k].year}年3月<br><span class="small">${r[k].wareki}</span>`; return [`${y}年度`, c(3), c(5), c(7)]; })),
  'alcohol-table': () => table(['お酒', '度数', '純アルコール'], DRINKS.map(([name, ml, p]) => [`${name}<br><span class="small">${ml}ml</span>`, `${p}%`, `${f1(grams(ml, p))}g`])),
  'pace-table': () => table(['1kmのペース', '10km', 'ハーフ', 'フル'], [240, 270, 300, 330, 341, 360, 390, 420, 450, 480].map((s) => [hms(s), ...[10, 21.0975, 42.195].map((km) => { const t = Math.round(s * km); return `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; })])),
  'kokunen-table': () => { const y = (r) => `${n((KISO_FULL_R8 * r) / 40)}円`; return table(['', '毎月払う額', '1年分で増える年金'], [['全額納付', `${n(PREMIUM_R8)}円`, y(1)], ...[...menjo({ income: 0 }).lines].reverse().map((l) => [l.name, `${n(l.pay)}円`, y(l.rate)]), ['学生納付特例・納付猶予', '0円', '0円'], ['未納', '0円', '0円']]); },
  'kokunen-limit': () => table(['扶養の人数', '全額免除・納付猶予', '半額免除・学生納付特例'], [0, 1, 2, 3].map((d) => { const r = menjo({ income: 0, dependents: d }); return [`${d}人`, `${n(r.lines[0].limit / 10000)}万円以下`, `${n(r.gakusei / 10000)}万円＋社会保険料など 以下`]; })),
  'kabu-table': () => table(['利益', '税金', '残る額'], [10000, 50000, 100000, 200000, 300000, 500000, 1000000, 3000000, 5000000, 10000000].map((g) => { const t = kabuTax(g).total; return [`${n(g / 10000)}万円`, `${n(t)}円`, `${n(g - t)}円`]; })),
  'entai-table': () => table(['納める税金', '2か月', '6か月', '1年'], [100000, 300000, 500000, 1000000, 3000000].map((tax) => [`${n(tax / 10000)}万円`, ...['2026-05-16', '2026-09-16', '2027-03-16'].map((paid) => `${n(entai({ tax, legal: '2026-03-16', paid }).total)}円`)])),
  'entai-rates': () => table(['期間', '2か月まで', 'そのあと'], Object.entries(RATES).reverse().map(([y, [a, b]]) => [`${y}年`, `${f1(a / 10)}%`, `${f1(b / 10)}%`])),
  // 中学の問題でよく使う波の速さの組。初期微動継続時間から震源距離を出す
  'jishin-table': () => table(['初期微動<br>継続時間', 'P波8・S波4<br>（km/s）', 'P波6・S波4', 'P波6・S波3'], [1, 5, 8, 10, 12, 15, 20, 25, 30, 40].map((T) => [`${T}秒`, ...[[8, 4], [6, 4], [6, 3]].map(([vp, vs]) => `${n(jishin({ vp, vs, T }).d)}km`)])),
  'jigyo-table': () => table(['もうけ', '青色（65万円）', '白色'], [100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000].map((man) => [`${n(man)}万円`, ...[650000, 0].map((aoiro) => { const r = jigyo({ sales: man * 10000, aoiro }); return `${f1((r.tax + r.jumin) / 10000)}万円`; })])),
  'shinsu-table': () => table(['10進数', '2進数', '8進数', '16進数'], Array.from({ length: 32 }, (_, i) => { const r = shinsu(String(i), 10); return [r.dec, r.bin, r.oct, r.hex]; })),
  primes: () => `<p>${Array.from({ length: 199 }, (_, i) => i + 2).filter((x) => factor(x)[0][0] === x).join('、 ')}</p>`,
  'gensen-table': () => table(['報酬（税抜）', '源泉徴収', '振り込まれる額'], [10000, 30000, 50000, 100000, 200000, 300000, 500000, 1000000, 1500000, 2000000].map((fee) => { const r = invoice({ fee }); return [`${n(fee)}円`, `${n(r.withheld)}円`, `${n(r.net)}円`]; })),
  // 同じ年数が並ぶので、値に番号を付けて区別する
  'genka-options': () => { let i = 0; return Object.entries(ASSETS).map(([g, list]) => `<optgroup label="${g}">${list.map(([name, y]) => `<option value="${y}:${(i += 1)}">${name}：${y}年</option>`).join('')}</optgroup>`).join(''); },
  'genka-life': () => table(['もの', '耐用年数'], Object.values(ASSETS).flat().map(([name, y]) => [name, `${y}年`])),
  'genka-rate': () => pairs('年数', '償却率', [2, 3, 4, 5, 6, 7, 8, 10, 15, 20, 22, 24, 47, 50], (y) => (straightRate(y) / 1000).toFixed(3)),
  'joto-structures': () => Object.entries(BUILDINGS).map(([k, [name]]) => `<option value="${k}">${name}</option>`).join(''),
  'nenkingaku-table': () => table(['平均の年収', '20年', '30年', '40年'], [200, 250, 300, 350, 400, 450, 500, 600, 700, 800].map((man) => [`${man}万円`, ...[20, 30, 40].map((y) => `${f1(pension({ paidYears: 40, koseiYears: y, pay: (man * 10000) / 12 }).monthly / 10000)}万円`)])),
  'undo-options': () => Object.entries(ACTIVITIES).map(([g, list]) => `<optgroup label="${g}">${list.map(([k, name]) => `<option value="${k}">${name}</option>`).join('')}</optgroup>`).join(''),
  'undo-table': () => table(['運動・家事', '50kg', '60kg', '70kg'], ['walk', 'walk4', 'jog', 'run', 'bike', 'stairs', 'radio1', 'squat', 'swim', 'crawl', 'yoga', 'vacuum', 'weed', 'snow'].map((k) => { const { name, mets } = byKey(k); return [name, ...[50, 60, 70].map((weight) => n(burn({ mets, weight, minutes: 30 }).total))]; })),
  'tani-inch': () => pairs('インチ', 'cm', [1, 2, 3, 5, 6, 7, 8, 10, 12, 13, 14, 15, 16, 20, 24, 27, 32, 43, 55, 65], (x) => f1(x * 2.54)),
  'tani-height': () => pairs('身長', 'cm', ["5'0\"", "5'2\"", "5'4\"", "5'6\"", "5'8\"", "5'10\"", "6'0\"", "6'2\""], (x) => { const [a, b] = x.split("'").map(parseFloat); return f1(feetInches(a, b)); }),
  'tani-pound': () => pairs('ポンド', 'kg', [1, 2, 5, 10, 20, 50, 100, 120, 140, 160, 180, 200], (x) => f1(convert('weight', x, 'lb').kg)),
  'tani-temp': () => pairs('°F', '°C', [0, 32, 50, 60, 70, 80, 90, 100, 212, 300, 325, 350, 375, 400, 425, 450], (x) => f1(convert('temp', x, 'f').c)),
  'sozoku-spouse': () => sozokuTable(true),
  'sozoku-child': () => sozokuTable(false),
  'zoyo-table': () => table(['もらった額', '父母・祖父母から', 'それ以外から'], [110, 150, 200, 300, 400, 500, 700, 1000, 1500, 2000, 3000].map((m) => [`${n(m)}万円`, ...['special', 'general'].map((k) => `${n(rekinen({ [k]: m * 10000 }).tax)}円`)])),
  'inshi-options': () => Object.entries(DOCS).map(([k, d]) => `<option value="${k}">${d.label}</option>`).join(''),
  'inshi-receipt': () => {
    const t = DOCS.receipt.table;
    return table(['領収書の金額', '印紙税'], [['5万円未満', '非課税'], ...t.map(([top, tax], i) => [i === 0 ? `5万円以上${yenMan(top)}以下` : top === Infinity ? `${yenMan(t[i - 1][0])}超` : `${yenMan(top)}以下`, `${n(tax)}円`])]);
  },
  'inshi-contract': () => table(['契約書の金額', '不動産の売買', '建設工事の請負', 'ほかの請負', '借用書・土地の賃貸借'],
    [10, 50, 100, 200, 300, 500, 1000, 5000, 10000, 50000, 100000, 500000].map((m) => [`${yenMan(m * 10000)}以下`, ...['land', 'build', 'ukeoi', 'loan'].map((d) => inshiYen(d, m * 10000))])
      .concat([['50億円超', ...['land', 'build', 'ukeoi', 'loan'].map((d) => inshiYen(d, 5e9 + 1))]])),
  'tsumitate-3': () => tsumitateTable(3),
  'tsumitate-5': () => tsumitateTable(5),
  'tsumitate-72': () => table(['利回り', '72の法則', '正確な年数'], [1, 2, 3, 4, 5, 6, 8, 10].map((r) => [`${r}%`, `${(72 / r).toFixed(1).replace('.0', '')}年`, `${doubleYears(r).toFixed(1)}年`])),
  'jikan-table': () => {
    const c = (m) => { const d = toDecimal(m); return `${d.exact ? '＝' : '≒'}${d.value}時間`; };
    return table(['分', '小数', '分', '小数'], [5, 10, 15, 20, 25, 30].map((m) => [`${m}分`, c(m), `<strong>${m + 30}分</strong>`, c(m + 30)]));
  },
  'nenpi-table': () => table(['距離', '10km/L', '15km/L', '20km/L'], [10, 50, 100, 200, 300, 500, 1000].map((km) => [`${km.toLocaleString('ja-JP')}km`, ...[10, 15, 20].map((economy) => `${n(tripCost({ km, economy, price: 160 }).fuel)}円`)])),
  'tsukin-table': () => table(['片道の距離', '駐車場代なし', '駐車場代 月5,000円以上'], COMMUTE_LIMITS.map(([from, limit], i) => {
    const next = COMMUTE_LIMITS[i + 1]?.[0];
    return [i === 0 ? `${next}km未満` : next ? `${from}〜${next}km未満` : `${from}km以上`, limit ? `${n(limit)}円` : '全額課税', limit ? `${n(limit + PARKING_CAP)}円` : '全額課税'];
  })),
  'nenpi-commute': () => table(['片道の距離', '1か月の非課税の上限'], COMMUTE_LIMITS.map(([from, limit], i) => {
    const next = COMMUTE_LIMITS[i + 1]?.[0];
    return [i === 0 ? `${next}km未満` : next ? `${from}km以上${next}km未満` : `${from}km以上`, limit ? `${n(limit)}円` : 'なし（全額課税）'];
  })),
  'hensachi-table': () => table(['偏差値', '上から', '1,000人中'], [80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30].map((h) => { const p = topPercent(h); return [h, `${p < 1 ? p.toFixed(2) : p.toFixed(1)}%`, `約${n(Math.max(1, p * 10))}番`]; })),
  'shotokuzei-rates': () => table(['課税所得', '率', '控除額'], TAX_RATES.map(([max, rate, sub], i) => [max === Infinity ? `${n(TAX_RATES[i - 1][0] / 10000)}万円以上` : `${n(max / 10000)}万円未満`, `${rate}%`, `${n(sub)}円`])),
  'shotokuzei-table': () => table(['課税所得', '所得税', '1万円増えたら'], [50, 100, 150, 195, 250, 330, 400, 500, 600, 695, 800, 900, 1200, 1800, 2500, 4000].map((m) => { const r = incomeTax(m * 10000); return [`${n(m)}万円`, `${n(r.total)}円`, `＋${n(r.rate * 102.1)}円`]; })),
  'nenkinzei-table': () => table(['年金（1年）', '所得税', '住民税', '1か月の手取り'], [110, 150, 155, 160, 180, 200, 220, 250, 300, 350, 400].map((m) => { const r = nenkinTax({ income: m * 10000 }); return [`${n(m)}万円`, `${n(r.tax)}円`, `${n(r.jumin)}円`, `${f1(r.net / 120000)}万円`]; })),
  'risoku-table': () => table(['金利（年）', '税引き前', '税引き後'], [0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.25, 1.5, 2, 3].map((r) => { const x = risoku({ principal: 1000000, rate: r, months: 12 }); return [`${r}%`, `${n(x.interest)}円`, `${n(x.net)}円`]; })),
  'menseki-table': () => shapeTable(2),
  'taiseki-table': () => shapeTable(3),
  'en-table': () => table(['半径', '直径', '面積', '3.14で計算'], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 50].map((r) => [`${r}cm`, `${r * 2}cm`, `${shape('circle', [r]).value.toLocaleString('ja-JP', { maximumFractionDigits: 2 })}㎠`, `${((r * r * 314) / 100).toLocaleString('ja-JP')}㎠`])),
  'scale-table': () => table(['縮尺', '図の1cm', '使われるもの'], [[50, '部屋の図面'], [100, '家の間取り図'], [500, '敷地の図'], [2500, '市街地の詳しい地図'], [10000, '街歩きの地図'], [25000, '登山などの地形図'], [50000, '広い範囲の地形図'], [200000, '県くらいの範囲の地図']].map(([s, use]) => { const cm = real(1, s); return [`1：${n(s)}`, cm >= 100000 ? `${cm / 100000}km` : `${cm / 100}m`, use]; })),
  'tokuji-oya': () => table(['扶養の人数', '受け取る親の年収', '同居の家族の年収'], [0, 1, 2, 3, 4, 5].map((p) => [`${p}人`, ...[selfLimit('tokuji', p), familyLimit(p)].map((l) => `約${n(Math.floor(salaryMax(l, 'tokuji') / 10000))}万円`)])),
  'tokuji-hon': () => table(['扶養の人数', '本人の所得', '家族の所得'], [0, 1, 2, 3, 4, 5].map((p) => [`${p}人`, `${n(selfLimit('tokusho', p))}円まで`, `${n(familyLimit(p))}円未満`])),
  'kojinnenkin-table': () => table(['1年の年金', '総額', 'もうけ（1年）', '税金（1年）'], [55, 60, 65, 70, 80, 100].map((y) => { const r = kojinnenkin({ paid: 5e6, yearly: y * 10000, years: 10, base: { kind: 'kyuyo', pay: 5e6 } }); return [`${y}万円`, `${n(y * 10)}万円`, `${n(r.shotoku)}円`, `${n(r.yearTax)}円`]; })),
  'bunkatsu-table': () => table(['相手の年収', ...[5, 10, 20, 30].map((y) => `${y}年`)], [300, 400, 500, 600, 700].map((p) => [`${p}万円`, ...[5, 10, 20, 30].map((y) => `${n(bunkatsu({ high: p * 10000, highYears: y }).monthly)}円`)])),
  'nenkinkyuyo-table': () => table(['給料の年収', ...[140, 160, 180, 200].map((m) => `年金${m}万円`)], [120, 150, 200, 250, 300, 400, 500].map((p) => { const b = nenshuPlan({ income: p * 10000, pref: '東京都', age: 'under40' }); return [`${p}万円`, ...[140, 160, 180, 200].map((m) => n(kakemochi({ slips: [{ pay: p * 10000, gensen: b.tax }], kojo: b.shakai + b.kiso, pension: { pay: m * 10000, gensen: 0, senior: true } }).due))]; })),
  'kakemochi-table': () => table(['1つ目の年収', ...[3, 5, 8, 10].map((m) => `月${m}万円`)], [100, 150, 200, 300, 400, 500, 600].map((p) => { const b = nenshuPlan({ income: p * 10000, pref: '東京都', age: 'under40' }); return [`${p}万円`, ...[3, 5, 8, 10].map((m) => { const r = hayami(p * 10000, m * 10000, b); return r.refund ? `戻る${n(Math.round(r.refund / 100) * 100)}` : n(r.due); })]; })),
  'tochu-table': () => table(['月給', ...[3, 6, 9, 11].map((m) => `${m}か月`)], [20, 25, 30, 40, 50].map((p) => [`${p}万円`, ...[3, 6, 9, 11].map((m) => `${(Math.round(tochu(fromMonthly(p * 10000, m)).refund / 1000) / 10).toFixed(1)}万円`)])),
  'kafu-table': () => table(['納めた年数', '寡婦年金（1年）', '寡婦年金の5年分', '死亡一時金'], [3, 10, 15, 20, 25, 30, 35, 40].map((y) => { const r = kafu({ paid: y * 12, wifeMonths: 600 }); return [`${y}年`, r.year ? `${n(r.year)}円` : 'なし', r.total ? `約${Math.round(r.total / 10000)}万円` : 'なし', `${r.lump / 10000}万円`]; })),
  'fukugyo-table': () => table(['本業の年収', ...[20, 30, 50, 100].map((g) => `もうけ${g}万`)], [300, 400, 500, 600, 700, 800, 1000].map((p) => [`${n(p)}万円`, ...[20, 30, 50, 100].map((g) => `${(Math.round(fukugyo({ pay: p * 10000, sales: g * 10000 }).total / 1000) / 10).toFixed(1)}万円`)])),
  'shien-table': () => table(['納めた年数', '残りは未納', '残りは全額免除'], [40, 35, 30, 25, 20, 15, 10].map((y) => { const f = (exempt) => `月${n(shienRourei({ born: '1958-05-10', paid: y * 12, exempt, pension: 0 }).monthly)}円`; return [`${y}年`, f(0), f(480 - y * 12)]; })),
  'shien-hosoku': () => table(['収入と所得の合計', '1か月の額'], [826500, 840000, 860000, 880000, 900000, 920000, 926500].map((pension) => [`${n(pension)}円`, `${n(shienRourei({ born: '1958-05-10', paid: 480, pension }).monthly)}円`])),
  'dattai-kosei': () => table(['入っていた月数', '月給20万円', '月給25万円', '月給30万円'], [6, 12, 18, 24, 30, 36, 42, 48, 54, 60].map((m) => [m === 60 ? '60か月以上' : `${m}〜${m + 5}か月`, ...[20, 25, 30].map((p) => `${n(dattai({ koseiMonths: m, pay: p * 10000 }).kosei)}円`)])),
  'dattai-koku': () => table(['納めた月数', '最後が2026年度', '最後が2025年度'], [6, 12, 18, 24, 30, 36, 42, 48, 54, 60].map((m) => [m === 60 ? '60か月以上' : `${unit(m)}〜${m + 5}か月`, `${n(kokumin(m, 2026))}円`, `${n(kokumin(m, 2025))}円`])),
  'kakyu-table': () => table(['年の差', '受け取る期間', '合計'], [1, 2, 3, 5, 7, 10].map((d) => { const r = kakyu({ self: '1961-06-10', spouse: `${1961 + d}-06-10` }); return [`${d}歳下`, `${r.months / 12}年`, `約${n(r.total / 10000)}万円`]; })),
  'madoguchi-table': () => table(['1か月の医療費', '1割', '2割', '増える額'], [5000, 10000, 20000, 30000, 50000, 80000].map((t) => { const a = madoguchiPay(t, 1), b = madoguchiPay(t, 2); return [`${n(t)}円`, `${n(a)}円`, `${n(b)}円`, `＋${n(b - a)}円`]; })),
  'nencho-table': () => table(['増えた控除', '税率5%', '税率10%', '税率20%'], [20000, 40000, 50000, 120000, 276000, 380000, 630000].map((k) => [`${f1(k / 10000)}万円`, ...[5, 10, 20].map((r) => `${n(Math.floor((k * r * 1021) / 10000000) * 100)}円`)])),
  'rieki-table': () => table(['利益率', '原価率', '原価の何倍', '原価1,000円'], [10, 20, 25, 30, 35, 40, 50, 60, 70, 80].map((m) => { const p = priceFor(1000, m); return [`${m}%`, `${100 - m}%`, `${(fromPrice(1000, p).price / 1000).toFixed(2)}倍`, `${n(Math.ceil(p - 1e-9))}円`]; })),
  'password-table': () => table(['文字数', '数字だけ', '英小文字＋数字', '大小文字＋数字＋記号'], [6, 8, 10, 12, 16, 20].map((length) => [length, ...[['digit'], ['lower', 'digit'], ['lower', 'upper', 'digit']].map((use, i) => `${password({ length, use, symbols: i === 2 ? '!#$%&*+-=?@_' : '' }).bits}`)])),
  'iro-table': () => table(['色', '見本', 'HEX', 'RGB'], [['黒', '#000000'], ['白', '#FFFFFF'], ['灰色', '#808080'], ['赤', '#FF0000'], ['オレンジ', '#FFA500'], ['黄', '#FFFF00'], ['黄緑（lime）', '#00FF00'], ['緑（green）', '#008000'], ['水色（cyan）', '#00FFFF'], ['青', '#0000FF'], ['紺（navy）', '#000080'], ['紫（purple）', '#800080'], ['ピンク', '#FFC0CB'], ['茶（brown）', '#A52A2A'], ['ベージュ', '#F5F5DC'], ['金（gold）', '#FFD700'], ['銀（silver）', '#C0C0C0']].map(([name, h]) => [name, `<span style="display:inline-block;width:2.5em;height:1.4em;border:1px solid #999;background:${h}"></span>`, h, `<span style="white-space:nowrap">${iroParse(h).join(',')}</span>`])),
  'jisa-options': () => cityOptions('Asia/Tokyo'),
  'jisa-options-to': () => cityOptions('America/New_York'),
  'jisa-table': () => {
    const h = (m) => (m === 0 ? '0' : `${m > 0 ? '＋' : '−'}${Math.abs(m) / 60}時間`);
    return table(['場所', '1月', '7月'], CITIES.slice(1).map(([tz, name]) => [name, ...[0, 6].map((mo) => h(tzDiff('Asia/Tokyo', tz, Date.UTC(2027, mo, 15))))]));
  },
  'jisa-natsu': () => {
    // 時刻データから、時計が切り替わる現地の日付を拾う。始まり（進める）と終わり（戻す）。
    const day = (tz, y, sign) => {
      for (let t = Date.UTC(y, 0, 1), prev = tzOffset(tz, t); t < Date.UTC(y + 1, 0, 1); t += 3600000) {
        const o = tzOffset(tz, t);
        if (Math.sign(o - prev) === sign) { const d = new Date(t + prev * 60000); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; }
        prev = o;
      }
      throw new Error(`${tz} の ${y}年の切り替えがありません`);
    };
    const rows = [['アメリカ・カナダ', 'America/New_York'], ['ヨーロッパ・イギリス', 'Europe/London'], ['オーストラリア（シドニー）', 'Australia/Sydney'], ['ニュージーランド', 'Pacific/Auckland']];
    // 南半球は年をまたぐので、1年の中では「4月まで」と「9〜10月から」の2つに分かれる
    const cell = (tz, y) => { const s = day(tz, y, 1), e = day(tz, y, -1); return tz.startsWith('America') || tz.startsWith('Europe') ? `${s}〜${e}` : `${e}まで<br>${s}から`; };
    return table(['地域', '2027年', '2028年'], rows.map(([name, tz]) => [name, cell(tz, 2027), cell(tz, 2028)]));
  },
  'kinzoku-table': () => table(['入社（4月1日）', '2027年3月末まで'], [2025, 2024, 2023, 2022, 2021, 2017, 2012, 2007, 2002, 1997, 1992, 1987].map((y) => [`${y}年`, `${period(`${y}-04-01`, '2027-03-31').years}年`])),
  'zenhan-presets': () => `${Object.entries(ZENHAN_PRESETS).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('')}<option value="">自分で選ぶ</option>`,
  'zenhan-targets': () => Object.entries(ZENHAN_TARGETS).map(([k, label]) => `<div class="row"><label>${label} <select id="${k}">${[['han', '半角に'], ['zen', '全角に'], ['', 'そのまま']].map(([v, t]) => `<option value="${v}"${ZENHAN_PRESETS.standard.opts[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>`).join('\n'),
  'zenhan-table': () => table(['もとの文字', 'すべて半角', 'すべて全角'], ['ＡＢＣ１２３', 'abc123', 'パソコン', 'ﾃﾞｰﾀ', '（税込）', 'No.1!'].map((s) => [s, zenhanConvert(s, ZENHAN_PRESETS.han.opts).text, zenhanConvert(s, ZENHAN_PRESETS.zen.opts).text])),
  'calendar-months': () => Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}月</option>`).join(''),
  'renkyu-2026': () => renkyuTable(2026),
  'renkyu-2027': () => renkyuTable(2027),
  'bridge-2027': () => table(['休む日', '連休', '日数'], bridge(2027).map((r) => [md(r.day), `${md(r.from)}〜${md(r.to)}`, `${r.days}日`])),
  'tanka-items': () => [['A', 398, 500], ['B', 298, 350], ['C', '', ''], ['D', '', '']].map(([k, p, a]) => `${k === 'C' ? '<details><summary>商品C・Dも比べる</summary>' : ''}<fieldset><legend>商品${k}</legend>
      <div class="row"><label>値段 <input type="number" id="p${k}" inputmode="numeric" min="1" value="${p}" style="width:6em"> 円</label><label>量 <input type="number" id="a${k}" inputmode="decimal" min="0" step="any" value="${a}" style="width:6em"></label></div>
      <details><summary>個数・割引</summary><div class="row"><label>個数 <input type="number" id="n${k}" inputmode="numeric" min="1" value="1" style="width:5em"></label><label>割引 <input type="number" id="w${k}" inputmode="decimal" min="0" max="99" value="0" style="width:5em"> %引き</label><label>値引き <input type="number" id="o${k}" inputmode="numeric" min="0" value="0" style="width:6em"> 円引き</label></div></details></fieldset>${k === 'D' ? '</details>' : ''}`).join('\n'),
  'stack-table': () => table(['割引', '合わせると', '10,000円なら'], [[10, 5], [10, 10], [20, 10], [30, 10], [30, 20], [50, 10], [50, 20], [50, 30], [50, 50]].map((l) => { const r = stack(10000, l); return [`${l[0]}%引き → ${l[1]}%引き`, `<strong>${Math.round(r.total * 10) / 10}%引き</strong>`, `${n(r.pay)}円`]; })),
  'suimin-groups': () => Object.entries(SLEEP).map(([k, g]) => `<option value="${k}">${g.label}</option>`).join(''),
  'suimin-table': () => table(['年代', '睡眠時間の目安'], Object.entries(SLEEP).map(([k, g]) => [g.label, guideText(k)])),
  'suimin-bed': () => table(['起きる', '6時間', '7時間', '8時間', '9時間'], [300, 330, 360, 390, 420, 450, 480].map((w) => [clock(w), ...[6, 7, 8, 9].map((h) => clock(bedtime(w, h, 15)))])),
  'ribo-table': () => table(['毎月の額', '手数料を足して払う', '手数料が含まれる'], [5000, 10000, 15000, 20000, 30000, 50000].map((pay) => [`${n(pay)}円`, ...['gankin', 'ganri'].map((method) => { const r = ribo({ balance: 300000, rate: 15, pay, method }); return `${n(r.interest)}円<br>${r.months}回`; })])),
  'kakei-items': () => ITEMS.map(([k, name, v]) => `<div class="row"><label>${name} <input type="number" id="${k}" inputmode="numeric" min="0" value="${v}" style="width:6.5em"> 円</label></div>`).join('\n  '),
  'kakei-table': () => table(['手取り（月）', '10%', '20%', '30%'], [18, 20, 22, 25, 28, 30, 35, 40, 50].map((m) => [`${m}万円`, ...[10, 20, 30].map((g) => `${f1((kakei({ income: m * 10000, costs: {}, goal: g }).target * 12) / 10000)}万円`)])),
  'yakusu-table': () => table(['数', '素因数分解', '約数（個数）'], Array.from({ length: 100 }, (_, i) => i + 1).map((k) => {
    const f = factor(k), d = divisors(k);
    const expr = k === 1 ? '−' : f.length === 1 && f[0][1] === 1 ? '素数' : f.map(([p, e]) => `${p}${e > 1 ? `<sup>${e}</sup>` : ''}`).join('×');
    return [`${k}`, expr, `${d.join('、')}<span style="white-space:nowrap">（${d.length}個）</span>`];
  })).replace('class="table-wrap"', 'class="table-wrap text"'),
  'bunsu-table': () => pairs('分数', '小数', ['1/2', '1/3', '2/3', '1/4', '3/4', '1/5', '2/5', '3/5', '4/5', '1/6', '5/6', '1/7', '1/8', '3/8', '5/8', '7/8', '1/9', '1/10', '1/12', '1/16'], (x) => { const d = decimal(bunsuParse(x)); return d.exact ? d.head : `${(d.head + d.loop.repeat(4)).slice(0, 5)}…`; }),
  'roman-table': () => pairs('数', 'ローマ数字', [...Array.from({ length: 20 }, (_, i) => i + 1), 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 900, 1000, 2000], toRoman),
  'roman-years': () => pairs('西暦', 'ローマ数字', [1980, 1985, 1990, 1995, 1999, 2000, 2005, 2010, 2015, 2020, 2024, 2025, 2026, 2027, 2028, 2030], toRoman),
  'jitan-table': () => table(['前の給料', '8時間→7時間', '8時間→6時間', '8時間→5時間'], [18, 20, 23, 25, 28, 30, 35, 40, 45, 50].map((m) => [`${m}万円`, ...[7, 6, 5].map((h) => `${n(kyufu(m * 10000, Math.round((m * 10000 * h) / 8)).pay)}円`)])),
  'pfc-groups': () => Object.entries(PFC).map(([k, g]) => `<option value="${k}"${k === 'a18' ? ' selected' : ''}>${g.label}</option>`).join(''),
  'pfc-table': () => table(['1日', 'たんぱく質', '脂質', '炭水化物'], [1200, 1400, 1600, 1800, 2000, 2200, 2400, 2600, 2800, 3000].map((kcal) => [`${n(kcal)}kcal`, ...fromKcal({ kcal, p: 15, f: 25 }).map((x) => `${n(x.g)}g`)])),
  'pfc-target': () => table(['年齢', 'たんぱく質', '脂質', '炭水化物', '飽和脂肪酸'], Object.entries(PFC).map(([k, g]) => { const t = pfcTarget(k); return [g.label, ...['p', 'f', 'c'].map((x) => `${t[x].join('〜')}%`), g.sat ? `${g.sat}%以下` : '−']; })),
  'aspect-papers': () => Object.entries(PAPERS).map(([k, [name, a, b]]) => `<option value="${k}">${name}（${a}×${b}mm）</option>`).join(''),
  'aspect-common': () => table(['比', '使われるもの', '例'], [[1, 1, 1080], [16, 9, 1920], [9, 16, 1080], [4, 3, 4032], [3, 2, 6000], [16, 10, 1920], [4, 5, 1080]].map(([a, b, w]) => [`${a}:${b}`, COMMON.find((c) => c[0] === a && c[1] === b)[2], `${w}×${(w * b) / a}`])),
  'aspect-169': () => table(['解像度（幅×高さ）', '呼び方', '画素数'], [[640, '360p'], [1280, 'HD（720p）'], [1600, 'HD+'], [1920, 'フルHD（1080p）'], [2560, 'WQHD（1440p）'], [3840, '4K（UHD）'], [7680, '8K']].map(([w, name]) => { const { h } = resize({ rw: 16, rh: 9, w }); return [`${w}×${h}`, name, `約${Math.round((w * h) / 1e4).toLocaleString('ja-JP')}万`]; })),
  'aspect-heights': () => table(['幅', '16:9', '4:3', '3:2', '1.91:1'], [320, 640, 800, 1080, 1200, 1280, 1920].map((w) => [`${w}`, ...[[16, 9], [4, 3], [3, 2], [1.91, 1]].map(([rw, rh]) => { const { h } = resize({ rw, rh, w }); return Number.isInteger(h) ? `${h}` : `約${Math.round(h)}`; })])),
  'aspect-print': () => table(['用紙', '200dpi', '300dpi'], Object.entries(PAPERS).map(([k, [name]]) => [name, ...[200, 300].map((d) => { const x = need(k, d); return `${x.short}×${x.long}`; })])),
  'speech-speeds': () => Object.entries(SPEEDS).map(([k, [name, v]]) => `<option value="${v}"${k === 'mid' ? ' selected' : ''}>${name}</option>`).join(''),
  'speech-table': () => table(['時間', 'ゆっくり', 'ふつう', '速め'], [0.5, 1, 2, 3, 5, 7, 10, 15, 20, 30].map((m) => [m === 0.5 ? '30秒' : `${m}分`, ...[250, 300, 350].map((v) => `${n(chars(m * 60, v))}字`)])),
  'baito-shifts': () => [['A', '18:00', '23:00', 0, 8], ['B', '10:00', '19:00', 60, 4], ['C', '22:00', '5:00', 60, 0]].map(([k, a, b, r, d]) => `${k === 'C' ? '<details><summary>もう1つの時間帯を足す</summary>' : ''}<fieldset><legend>シフト${k}</legend>
      <div class="row"><label>始まり <input type="text" id="s${k}" value="${a}" autocomplete="off" style="width:5em"></label><label>終わり <input type="text" id="e${k}" value="${b}" autocomplete="off" style="width:5em"></label></div>
      <div class="row"><label>休憩 <input type="number" id="r${k}" inputmode="numeric" min="0" value="${r}" style="width:5em"> 分</label><label>月に <input type="number" id="d${k}" inputmode="numeric" min="0" max="31" value="${d}" style="width:4.5em"> 日</label></div></fieldset>${k === 'C' ? '</details>' : ''}`).join('\n    '),
  'baito-table': () => table(['時給', '週10時間', '週15時間', '週20時間', '週28時間'], [1000, 1050, 1100, 1150, 1200, 1250, 1300, 1400, 1500].map((w) => [n(w), ...[10, 15, 20, 28].map((h) => n(monthlyFromWeek(w, h)))])),
  'kenpei-table': () => table(['敷地', '50/100', '60/200', '80/300'], [60, 80, 100, 120, 150, 165, 200, 250, 300].map((site) => [`${site}㎡`, ...[[50, 100], [60, 200], [80, 300]].map(([ken, yo]) => { const r = kenpeiLimits({ site, ken, yo }); return `${r.foot.toLocaleString('ja-JP')}／${r.floor.toLocaleString('ja-JP')}`; })])),
  'point-table': () => pairs('還元', '値引きなら', ['0.5%', '1%', '1.5%', '2%', '3%', '5%', '7%', '10%', '15%', '20%', '25%', '30%'], (r) => `${equalOff(parseFloat(r)).toFixed(2)}%`),
  'kaigo-table': () => table(['月給', '30日', '93日'], [15, 20, 25, 30, 35, 40, 45, 50, 55, 60].map((m) => { const f = (start, end, used) => kaigo({ monthly: m * 10000, start, end, used }); const one = f(Date.UTC(2027, 3, 1), Date.UTC(2027, 3, 30), 0).total; const three = f(Date.UTC(2027, 3, 1), Date.UTC(2027, 5, 3), 30).total; return [`${m}万円`, `${n(one)}円`, `${n(one + three)}円`]; })),
  'koyokeizoku-table': () => table(['60歳前', '50%', '60%', '65%', '70%'], [20, 25, 30, 35, 40, 45, 50].map((m) => [`${m}万円`, ...[50, 60, 65, 70].map((x) => { const r = keizoku({ before: m * 10000, now: m * 100 * x }); return r.pay ? n(r.pay) : 'なし'; })])),
  'koyokeizoku-rate': () => table(['割合', '2025年4月以後', '2025年3月以前'], [75, 74, 73, 72, 71, 70, 69, 68, 67, 66, 65, 64, 63, 62, 61].map((x) => [x === 75 ? '75%以上' : x === 61 ? '61%以下' : `${x}%`, ...['new', 'old'].map((k) => `${keizokuRate(x, k).toFixed(2)}%`)])),
  'kyoiku-types': () => table(['種類', '修了', '就職', '賃金増'], Object.values(KYOIKU).map((t) => { let sum = 0, max = 0; return [t.name.replace('教育訓練', ''), ...['main', 'get', 'raise'].map((k) => { const x = k === 'main' ? t : t[k]; if (!x) return '—'; sum += x.rate; max += x.max; return `${sum}%<br>（${max / 10000}万円）`; })]; })),
  'kyoiku-table': () => table(['費用', '一般', '特定一般', '特定（就職）'], [3, 5, 10, 20, 30, 40, 50, 60].map((m) => { const g = (type) => kyoiku({ type, fee: m * 10000 }); return [`${m}万円`, `${n(g('ippan').main)}円`, `${n(g('tokutei').main)}円`, `${n(g('tokutei').total)}円`]; })),
  'saishushoku-days': () => TOTAL_DAYS.map((d) => `<option value="${d}">${d}日</option>`).join(''),
  'saishushoku-need': () => table(['給付日数', '60%になる残り', '70%になる残り'], TOTAL_DAYS.map((d) => { const r = saishuNeed(d); return [`${d}日`, `${r.r60}〜${r.r70 - 1}日`, `${r.r70}日以上`]; })),
  'saishushoku-table': () => table(['月給', '残り30日', '残り60日', '残り90日'], [15, 20, 25, 30, 35, 40, 50].map((m) => [`${m}万円`, ...[30, 60, 90].map((left) => `${n(saishushoku({ monthly: m * 10000, age: 35, total: 90, left }).pay)}`)])),
  'kami-options-a4': () => kamiOptions('A4'),
  'kami-options-a3': () => kamiOptions('A3'),
  'kami-ab': () => table(['番号', 'A判', 'B判'], KAMI_A.map(([, w, h], i) => [String(i), `A${i}：${w}×${h}`, `B${i}：${KAMI_B[i][1]}×${KAMI_B[i][2]}`])),
  'kami-zoom': () => { const s = ['A3', 'B4', 'A4', 'B5', 'A5']; return table(['もと', ...s], s.map((a) => [a, ...s.map((b) => (a === b ? '—' : `${kamiFit(a, b).percent}%`))])); },
  'kami-others': () => table(['もの', '大きさ（mm）'], OTHERS.map(([x, w, h]) => [x, `${w}×${h}`])),
  'kami-envelopes': () => table(['封筒', '大きさ（mm）', '入る紙'], ENVELOPES.map(([x, w, h, use]) => [x, `${w}×${h}`, use])),
  'drill-options': () => `${Object.entries(DRILL).map(([k, [name]]) => `<option value="${k}"${k === 'kuku' ? ' selected' : ''}>${name}</option>`).join('')}<option value="masuadd">百ます計算（たし算）</option><option value="masusub">百ます計算（ひき算）</option><option value="masumul">百ます計算（かけ算）</option>`,
  'drill-kinds': () => table(['学年', '種類'], ['1年生', '2年生', '3年生'].map((g) => [g, Object.values(DRILL).filter((d) => d[1] === g).map((d) => d[0]).join('、')])),
  'kuku-table': () => table(['×', ...Array.from({ length: 9 }, (_, i) => i + 1)], Array.from({ length: 9 }, (_, i) => [i + 1, ...Array.from({ length: 9 }, (_, j) => (i + 1) * (j + 1))])),
  'daiyobi-range': () => table(['日付', '第何か'], [1, 2, 3, 4, 5].map((k) => [`${7 * k - 6}日〜${Math.min(7 * k, 31)}日`, `第${k}`])),
  'daiyobi-days': () => table(['記念日・祝日', '決め方', '2027年'], [['成人の日', 1, 2, 1], ['母の日', 5, 2, 0], ['父の日', 6, 3, 0], ['海の日', 7, 3, 1], ['敬老の日', 9, 3, 1], ['スポーツの日', 10, 2, 1], ['感謝祭（アメリカ）', 11, 4, 4]].map(([name, m, k, w]) => [name, `${m}月の第${k}${DOW[w]}曜日`, `${m}月${nthDay(2027, m, k, w)}日`])),
  'chintai-table': () => table(['家賃', '敷1・礼1', '敷1・礼0', '敷0・礼0'], [4, 5, 6, 7, 8, 10, 12, 15].map((m) => [`${m}万円`, ...[[1, 1], [1, 0], [0, 0]].map(([shiki, rei]) => `${f1(chintai({ rent: m * 10000, shiki, rei, chukai: 1.1, hosho: 50, other: 40000, move: { y: 2027, m: 4, d: 1 }, nextMonth: false }).total / 10000)}万円`)])),
  'kanjisu-shugi': () => table(['金額', '書き方'], [3000, 5000, 10000, 20000, 30000, 50000, 70000, 80000, 100000].map((x) => [`${n(x)}円`, `金${toKanji(x, 'shugi')}圓`])),
  'kanjisu-daiji': () => table(['数', '漢数字', '大字'], [...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => [String(d), KANJI.kanji.digits[d], KANJI.old.digits[d]]), ...['10', '100', '1000'].map((d, i) => [d, KANJI.kanji.units[i], KANJI.old.units[i]]), ['1万', '万', KANJI.old.man], ['円', '円', '圓']]),
  'kanjisu-kurai': () => table(['数字', '位で区切る', '読み方'], [10000, 100000, 1000000, 10000000, 100000000, 1000000000, 10000000000, 100000000000, 1000000000000].map((x) => [n(x), mixed(x), yomi(x)])),
  'anbun-hasu': () => table(['端数の扱い', 'A', 'B', 'C', '合計'], Object.keys(ANBUN).map((k) => { const r = anbun(100000, [1, 1, 1], k); return [{ largest: '大きい順', first: '1番目に', round: '四捨五入' }[k], ...r.shares.map((x) => n(x.amount)), n(r.sum)]; })),
  'anbun-kijun': () => table(['分けるもの', 'よく使う基準'], [['事務所の家賃・共益費', '使っている面積'], ['水道代・消耗品', '人数'], ['電気代・ガス代', '面積、使った時間、日数'], ['送料・手数料', '商品の金額、重さ、個数'], ['月の途中で入れ替わる費用', 'それぞれの日数'], ['共同で買った土地や建物の税金', '持分の割合']]),
  'jikanwari-time': () => { const a = periods({ start: '8:45', len: 45, gap: 5, mid: 20, lunch: 65, count: 6 }), b = periods({ start: '8:45', len: 50, gap: 10, mid: 10, lunch: 50, count: 7 }); return table(['', '45分授業', '50分授業'], b.map((x, i) => [`${i + 1}時間目`, a[i] ? `${a[i].from}〜${a[i].to}` : '—', `${x.from}〜${x.to}`])); },
  'amida-use': () => table(['決めたいこと', '行き先に入れる言葉'], [['1人だけ選ぶ', '当たり'], ['3人に当番を割りふる', '月曜日、火曜日、水曜日（1行に1つ）'], ['発表の順番', '1番、2番、3番…（人数分）'], ['席替え', '窓側1、窓側2…（席の数だけ）'], ['プレゼント交換', '1、2、3…（プレゼントにつけた番号）']]),
  'amida-kakuritsu': () => table(['横線の数', '両端の人', '2番目・4番目の人', '真ん中の人'], [4, 8, 12, 20, 40].map((m) => { let v = [0, 0, 1, 0, 0]; for (let k = 0; k < m; k++) v = v.map((x, i) => { const L = i > 0, R = i < 4; return x * (1 - (L + R) / 4) + (L ? v[i - 1] / 4 : 0) + (R ? v[i + 1] / 4 : 0); }); return [`${m}本`, ...[v[0], v[1], v[2]].map((x) => `${f1(x * 100)}%`)]; })),
  'naiso-kabe': () => table(['広さ', '壁の長さの合計', '枚数', '必要な長さ'], [['4.5畳', 2.73, 2.73], ['6畳', 2.73, 3.64], ['8畳', 3.64, 3.64], ['10畳', 3.64, 4.55], ['12畳', 3.64, 5.46]].map(([name, a, b]) => { const around = Math.round((a + b) * 200) / 100, r = wallpaper({ around, height: 2.4 }); return [name, `${around.toFixed(2)}m`, `${r.sheets}枚`, `${r.total}m`]; })),
  'taisen-kazu': () => table(['組の数', 'トーナメント', '1回戦なし', 'リーグ戦'], [3, 4, 5, 6, 7, 8, 10, 12, 16, 24, 32].map((k) => { const l = Array.from({ length: k }, (_, i) => `${i}`), t = tournament(l), r = roundRobin(l); return [`${k}組`, `${t.matches.length}試合`, 2 ** t.rounds - k ? `${2 ** t.rounds - k}組` : 'なし', `${r.reduce((a, x) => a + x.games.length, 0)}試合（${r.length}節）`]; })),
  'touban-kaisu': () => table(['人数（班）', '係が2つ', '3つ', '4つ', '5つ'], [3, 4, 5, 6, 8, 10, 12].map((k) => [`${k}`, ...[2, 3, 4, 5].map((d) => `${fullCycle(k, d)}回`)])),
  'bingo-speed': () => table(['人数', '1人目', '3人目', '5人目'], SPEED.map(([p, ...v]) => [`${p}人`, ...v.map((x) => `約${x}個目`)])),
  'seiseki-need': () => table(['目標', '10科目', '20科目', '30科目', '40科目'], [3.5, 3.8, 4, 4.3, 4.5, 4.8].map((t) => [t.toFixed(1), ...[10, 20, 30, 40].map((k) => { const r = needed({ n: 0, sum: 0 }, k, t).need, d = r - 4 * k; return `${r}（${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}）`; })])),
  'kishaku-hayami': () => table(['倍率', '1L', '2L', '5L', '10L'], [2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].map((t) => [`${t.toLocaleString('ja-JP')}倍`, ...[1000, 2000, 5000, 10000].map((a) => ml(byTimes({ amount: a, times: t }).stock).replace(/（.*/, ''))])),
  'ryori-spoon': () => table(['ml', '大さじ', '小さじ', 'カップ'], [5, 15, 30, 45, 50, 60, 75, 100, 150, 180, 200].map((v) => { const c = spoon(v, 'ml'); return [`${v}ml`, toFraction(c['大さじ']), toFraction(c['小さじ']), v < 50 ? '—' : { 50: '1/4', 100: '1/2', 150: '3/4' }[v] ?? String(c['カップ'])]; })),
  'ryori-ninzu': () => table(['元の量', '2人→1人', '2人→3人', '3人→4人'], [['大さじ1', 1], ['大さじ2', 2], ['小さじ1', 1], ['1個', 1], ['200g', 200]].map(([name, v]) => [name, ...[0.5, 1.5, 4 / 3].map((k) => (name === '200g' ? `${toFine(v * k)}g` : name.replace(/\d+/, toFraction(v * k))))])),
  'yoshi-masu': () => table(['間隔', '横×縦のマス', '向いている使い方'], [[3, '細かい図、編み物の図案'], [5, 'グラフ、メモ、間取りの下書き'], [6, '細めの罫線、手帳'], [7, 'ふつうの罫線、レポート'], [8, '広めの罫線、手紙'], [10, '1cmの方眼、算数の筆算、工作'], [15, '高学年の漢字練習'], [20, '低学年の漢字・ひらがなの練習'], [25, '大きめの字の練習']].map(([v, use]) => { const l = yoshiLayout({ paper: 'A4', size: v, margin: 10 }); return [`${v}mm`, `${l.cols}×${l.rows}`, use]; })),
  'sekigae-seki': () => table(['人数', '並べ方の例', '余る席'], [[12, 3, 4], [16, 4, 4], [20, 4, 5], [24, 4, 6], [28, 5, 6], [30, 5, 6], [32, 6, 6], [35, 6, 6], [40, 7, 6]].map(([k, r, c]) => [`${k}人`, `前から${r}列 × 横${c}席`, r * c - k ? `${r * c - k}席` : 'なし'])),
  'mochimono-top': () => table(['場面', '出る前にもう一度見る物'], [['国内旅行', 'スマホの充電器、いつもの薬、予約の控え'], ['海外旅行', 'パスポート、クレジットカード、変換プラグ'], ['入院', 'お薬手帳、診察券、長めの充電ケーブル'], ['出産の入院', '母子健康手帳、診察券'], ['引っ越しの当日', '前の家のかぎ、カーテン、トイレットペーパー'], ['非常持ち出し袋', 'いつもの薬、携帯トイレ、予備の電池'], ['キャンプ', 'ライター、ペグとハンマー、ランタンの電池']]),
  'age-year-table': () => {
    const y = new Date(Date.now() + 9 * 3600000).getUTCFullYear(), c = (v) => `${v}年<br><span class="small">${erasY(v).map((e) => e.label).join('・')}</span>`;
    return `<p>${y}年に、その年齢の人が何年生まれかの表です。今年の誕生日が来たかどうかで、1年違います。</p>${table(['年齢', '誕生日が来た人', '誕生日がまだの人'], Array.from({ length: 101 }, (_, a) => [`${a}歳`, c(y - a), c(y - a - 1)]))}`;
  },
  // 二十歳の集い（成人式）。成人の日は1月の第2月曜日。対象は、前の年の4月に始まる年度に20歳になる学年。
  'hatachi-table': () => {
    const y = new Date(Date.now() + 9 * 3600000).getUTCFullYear();
    const era = (v, m, d) => toWareki(v, m, d).label;
    return table(['開く年', '成人の日', '対象の生まれた日（学年で区切る場合）'], [y, y + 1, y + 2].map((v) => {
      const day = 8 + ((8 - new Date(Date.UTC(v, 0, 1)).getUTCDay()) % 7);
      return [`${v}年`, `<span style="white-space:nowrap">1月${day}日（月）</span>`, `<span style="white-space:nowrap">${v - 21}年4月2日〜</span><span style="white-space:nowrap">${v - 20}年4月1日</span><br><span class="small">${era(v - 21, 4, 2)}〜${era(v - 20, 4, 1)}</span>`];
    }));
  },
  'days-table': () => table(['日数', '週', '月（約）', '年（約）'], [7, 10, 14, 30, 50, 60, 90, 100, 120, 150, 180, 200, 300, 365, 500, 730, 1000, 3650, 10000].map((d) => [`${d.toLocaleString('ja-JP')}日`, d % 7 ? `${Math.floor(d / 7).toLocaleString('ja-JP')}週と${d % 7}日` : `${(d / 7).toLocaleString('ja-JP')}週`, d < 14 ? '—' : `${(d / 30.436875).toFixed(1)}か月`, d < 100 ? '—' : `${(d / 365.2425).toFixed(d < 1000 ? 2 : 1)}年`])),
  'days-month': () => { const f = (t) => { const d = new Date(t); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; }; return table(['もとの日（2027年）', '1か月後', '3か月後', '6か月後'], [[1, 15], [1, 31], [3, 31], [8, 31]].map(([m, d]) => { const t = Date.UTC(2027, m - 1, d); return [f(t), ...[1, 3, 6].map((n) => f(shiftM(t, n)))]; })); },
  'mojisu-table': () => table(['文字数', '400字の原稿用紙', 'A4（40字×30行）', '読み上げる時間'], [140, 200, 400, 600, 800, 1000, 1200, 1600, 2000, 3000, 4000, 10000, 20000].map((n) => { const sec = (n / 300) * 60, m = sec >= 3600 ? Math.round(sec / 60) : Math.floor(sec / 60); return [`${n.toLocaleString('ja-JP')}字`, `${n / 400 < 1 ? '1枚以内' : `${(n / 400).toLocaleString('ja-JP', { maximumFractionDigits: 1 })}枚`}`, n < 1200 ? '1ページ以内' : `約${(n / 1200).toLocaleString('ja-JP', { maximumFractionDigits: 1 })}ページ`, m >= 60 ? `約${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}` : m ? `約${m}分${Math.round(sec % 60) ? `${Math.round(sec % 60)}秒` : ''}` : `約${Math.round(sec)}秒`]; })) + '<p class="small">改行や空白をはさまずに、字だけで埋めた場合の計算です。実際は段落の改行で、枚数が1〜3割ほど増えます。読み上げは1分300字の場合。</p>',
  'kinshu-table': () => table(['1人分の金額', '1万円札', '5,000円札', '1,000円札'], [3000, 5000, 8000, 10000, 13000, 16000, 25000, 30000].map((a) => { const m = new Map(breakdown(a)); return [`${a.toLocaleString('ja-JP')}円`, ...[10000, 5000, 1000].map((d) => `${m.get(d) ?? 0}枚`)]; })),
  'warikan-table': () => table(['合計', '3人', '4人', '5人', '6人', '8人', '10人'], [5000, 10000, 15000, 20000, 25000, 30000, 40000, 50000].map((t) => [t.toLocaleString('ja-JP'), ...[3, 4, 5, 6, 8, 10].map((n) => splitRoundUp(t, n, 100).each.toLocaleString('ja-JP'))])) + '<p class="small">1人あたりの額（円）。100円単位で切り上げています。</p>',
  'hoyo-year': () => { const y = new Date(Date.now() + 9 * 3600000).getUTCFullYear(), c = (v) => `${v}年<br><span class="small">${erasY(v).map((e) => e.label).join('・')}</span>`; return table(['法要', `${y}年に迎える人`, `${y + 1}年に迎える人`, `${y + 2}年に迎える人`], HOYO_YEARS.map(([, name, after]) => [`<span style="white-space:nowrap">${name}</span>`, c(y - after), c(y + 1 - after), c(y + 2 - after)])); },
  'hoyo-example': () => { const f = (t) => { const d = new Date(t); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}）`; }; return table(['法要', '何日目', '2027年1月10日に亡くなった場合'], hoyoPlan(Date.UTC(2027, 0, 10)).days.map((x) => [`${x.name}<br><span class="small">${x.yomi}</span>`, `${x.n}日目`, f(x.date)])); },
  'loan-amount-table': () => table(['借入額<br>（万円）', '1%', '1.5%', '2%', '3%'], [1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 6000, 7000, 8000].map((m) => [m.toLocaleString('ja-JP'), ...[1, 1.5, 2, 3].map((rate) => loanPlan({ principal: m * 10000, rate, months: 420 }).monthly.first.toLocaleString('ja-JP'))])) + '<p class="small">毎月の返済額（円）。元利均等・ボーナス払いなし・35年・全期間同じ金利の場合。</p>',
  'tedori-table': () => {
    const y = (n) => n.toLocaleString('ja-JP');
    return table(['月給', '2026年<br>住民税<br>なし', '2027年<br>住民税<br>なし', '住民税<br>の目安', '2027年<br>住民税<br>あり'], [150000, 160000, 170000, 180000, 190000, 200000, 210000, 220000, 230000, 240000, 250000, 260000, 270000, 280000, 290000, 300000, 320000, 330000, 350000, 380000, 400000, 450000, 500000, 600000, 700000, 800000].map((pay) => {
      const who = { pay, pref: '東京都', age: 'under40' }, t = calcTedori({ ...who, year: 2026 }), u = calcTedori({ ...who, year: 2027 }), j = Math.floor(nenshuPlan({ income: pay * 12, pref: '東京都', age: 'under40' }).jumin.total / 1200) * 100;
      return [`<span style="white-space:nowrap">${pay / 10000}万円</span>`, y(t.tedori), y(u.tedori), y(j), y(u.tedori - j)];
    })) + '<p class="small">単位は円。東京都の会社・39歳以下・扶養なし・通勤手当なし・協会けんぽの場合。2026年分・2027年分は所得税の年分で、社会保険料はどちらも2026年度の料率です（2027年3月分からの料率は未反映）。住民税は前の年も同じ月給（賞与なし）だった場合の目安です。働き始めて1年目は、ふつう「住民税なし」の額になります。</p>';
  },
  'kariire-table': () => table(['年収', '20%<br>余裕あり', '25%<br>無理が少ない', '30〜35%<br>上限の目安'], [250, 300, 350, 400, 450, 500, 550, 600, 700, 800, 900, 1000, 1200].map((m) => [m.toLocaleString('ja-JP'), ...[20, 25, flatRatio(m * 10000)].map((ratio, i) => `${(kariire({ income: m * 10000, rate: 1.5, months: 420, ratio }).amount / 10000).toLocaleString('ja-JP')}${i === 2 ? `<span class="small" style="white-space:nowrap">（${ratio}%）</span>` : ''}`)])) + '<p class="small">単位は万円。金利1.5%・35年・元利均等・ほかの借入れなしの場合。かっこと上の%は返済負担率です。</p>',
  'kariire-rate': () => table(['審査の金利', '借りられる額の目安', '年収の何倍'], [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((rate) => { const r = kariire({ income: 5000000, rate, months: 420 }); return [`${rate}%`, `${(r.amount / 10000).toLocaleString('ja-JP')}万円`, `約${r.times.toFixed(1)}倍`]; })),
  'ninshin-months': () => table(['月数', '週数', '時期', '予定日まで'], Array.from({ length: 10 }, (_, i) => [`<span style="white-space:nowrap">${i + 1}か月</span>`, `<span style="white-space:nowrap">${i * 4}〜${i * 4 + 3}週</span>`, i * 4 < 14 && i * 4 + 3 >= 14 ? '初期（13週まで）<br>→中期' : i * 4 < 14 ? '初期' : i * 4 < 28 ? '中期' : '後期', `<span style="white-space:nowrap">${280 - i * 28}〜${280 - i * 28 - 27}日</span>`])),
  'shohinouzei-table': () => { const y = (n) => n.toLocaleString('ja-JP'), f = (v, year, key, kind = 5) => y(shohinouzei({ year, sales: [v * 10000, 0], kind }).rows.find((r) => r.key === key).sum);
    return table(['売上（税込）', '2割特例<br>2026年分', '3割特例<br>2027年分', '簡易課税<br>サービス業'], [220, 330, 440, 550, 660, 770, 880, 990, 1100].map((v) => [`<span style="white-space:nowrap">${v.toLocaleString('ja-JP')}万円</span>`, f(v, 2026, 'special'), f(v, 2027, 'special'), f(v, 2027, 'simple')])) + '<p class="small">円。国と地方の消費税の合計です。</p>'; },
  'ideco-table': () => { const y = (n) => n.toLocaleString('ja-JP');
    return table(['年収', '月1万円', '月2万円', '月6.2万円'], [300, 350, 400, 450, 500, 600, 700, 800, 1000].map((v) => [`<span style="white-space:nowrap">${y(v)}万円</span>`, ...[10000, 20000, 62000].map((m) => y(taxCut({ kind: 'kaisha', income: v * 10000, paid: m * 12 }).total))])) + '<p class="small">円。1年で減る所得税と住民税の合計です。東京都・39歳以下で、扶養する家族がいない場合。</p>'; },
  'kaigoservice-table': () => table(['区分と上限', '1割', '2割', '3割'], LIMITS.map(([k, name, u]) => [`<span style="white-space:nowrap">${name}</span><br><span class="small" style="white-space:nowrap">${n(u)}単位</span>`, ...[1, 2, 3].map((rate) => n(kaigoService({ level: k, rate, cap: 'c690' }).pay))])) + '<p class="small">上限まで使ったときの1か月の自己負担（円）。1単位10円で計算し、払いすぎた分が戻る前の額です。</p>',
  'yoteinozei-table': () => table(['前の年の税額', '1回分（円）', '2回の合計（円）'], [10, 15, 20, 30, 50, 80, 100, 200].map((m) => { const r = yotei(m * 10000); return [`${m}万円`, r.due ? n(r.one) : 'なし', r.due ? n(r.total) : 'なし']; })) + '<p class="small">1回分は、前の年の申告納税額の3分の1（100円未満切り捨て）です。残りは確定申告で精算します。</p>',
  'gassan-table': () => { const f = (list) => list.map(([, name, memo, cap]) => [`${name}<br><span class="small">${memo}</span>`, `${n(cap / 10000)}万円`]); return '<h3>70歳以上（75歳以上も同じ）</h3>' + table(['所得の区分', '1年の上限'], f(OVER70)) + '<p class="small">低所得Ⅰは、収入が年金だけなら1人あたり年80万円くらいまでが目安です。低所得Ⅰで介護を使う人が2人以上いるときは、31万円です。</p><h3>70歳未満</h3>' + table(['所得の区分', '1年の上限'], f(UNDER70)) + '<p class="small">国民健康保険の人は、標準報酬月額ではなく、前の年の所得で区分が決まります。</p>'; },
  'heikinchingin-table': () => { const y = (n) => n.toLocaleString('ja-JP'), t = Date.UTC(2027, 0, 10);
    return table(['月給', '平均賃金<br>1日', '解雇予告手当<br>30日分', '休業手当<br>1日'], [180000, 200000, 220000, 250000, 280000, 300000, 350000, 400000, 500000].map((p) => { const o = { pays: [p, p, p] }, r = yokoku({ notice: t, leave: t, ...o }); return [`<span style="white-space:nowrap">${p / 10000}万円</span>`, y(Math.floor(r.avg)), y(r.pay), y(kyugyo({ start: t, off: 1, ...o }).pay)]; })) + '<p class="small">円。残業代や通勤手当も入れた月給が3か月とも同じで、10〜12月の92日で割った場合です。</p>'; },
  'kekkin-table': () => { const y = (n) => n.toLocaleString('ja-JP');
    return table(['月給', '欠勤1日', '遅刻1時間', '欠勤3日'], [180000, 200000, 220000, 250000, 280000, 300000, 350000, 400000, 500000].map((pay) => { const f = (o) => kekkin({ pay, t: Date.UTC(2027, 0, 10), ...o }).rows[0].cut; return [`<span style="white-space:nowrap">${pay / 10000}万円</span>`, y(f({ absent: 1 })), y(f({ minutes: 60 })), y(f({ absent: 3 }))]; })) + '<p class="small">円。年間休日120日・1日8時間の会社で、年の平均の働く日数（月20.42日）で割った場合です。</p>'; },
  'taishokubi-table': () => table(['月給', '月末', '前日<br>（国保）', '前日<br>（任意継続）'], [180000, 200000, 220000, 250000, 280000, 300000, 350000, 400000, 450000, 500000, 600000].map((pay) => {
    const f = (after) => leave({ month: '2027-03', pay, pref: '東京都', age: 'a20', after }), a = f('kokuho'), y = (n) => n.toLocaleString('ja-JP'), c = f('nini').b.total, w = (n) => (n === Math.min(a.a.total, a.b.total, c) ? `<strong>${y(n)}</strong>` : y(n));
    return [`<span style="white-space:nowrap">${pay / 10000}万円</span>`, w(a.a.total), w(a.b.total), w(c)];
  })) + '<p class="small">辞める月の1か月分（円）。太字は、いちばん少ない額。前日は、国民年金に、国保（中野区の料率での目安）か任意継続を足した額です。配偶者の扶養に入る人は、前日なら0円です。</p>',
  'shakaihoken-table': () => {
    const y = (n) => n.toLocaleString('ja-JP');
    return table(['月給', '標準報酬<br>月額', '本人の<br>負担', '会社の<br>負担'], [100000, 150000, 180000, 200000, 220000, 250000, 280000, 300000, 320000, 350000, 380000, 400000, 450000, 500000, 550000, 600000, 700000, 800000, 1000000].map((pay) => { const r = shahoMonth({ pay, pref: '東京都', age: 'under40' }); return [`<span style="white-space:nowrap">${pay / 10000}万円</span>`, y(r.kenpo.standard), y(r.self), y(r.company)]; })) + '<p class="small">1か月分（円）。健康保険・子育て支援金・厚生年金・雇用保険の合計で、会社は子育て拠出金もふくみます。40〜64歳は、標準報酬月額の0.81%ずつ（30万円なら2,430円ずつ）増えます。</p>';
  },
  'ninikeizoku-table': () => {
    const row = (m, family) => { const r = niniCompare({ pay: (m * 10000) / 12, pref: '東京都', self: 'adult', income: m * 10000, family, city: 'nakano' }), f = (on, n) => (on ? `<strong>${n.toLocaleString('ja-JP')}</strong>` : n.toLocaleString('ja-JP')); return [`${m}万円`, f(r.cheaper === 'nini', r.nini.year), f(r.cheaper === 'kokuho', r.kokuho.year)]; };
    const one = (title, family) => `<h3>${title}</h3>${table(['年収', '任意継続', '国保（中野区）'], [150, 200, 250, 300, 350, 400, 500, 600, 700, 800, 1000].map((m) => row(m, family)))}`;
    return one('1人の場合', {}) + one('配偶者と小学生の子1人（収入なし）がいる場合', { adult: 1, child: 1 }) + '<p class="small">保険料は1年分（円）。太字が安いほうです。月給は年収の12分の1（賞与なし）としています。賞与があった人は月給が下がるので、任意継続はこの表より安くなることがあります。</p>';
  },
  'kokuho-table': () => {
    const f = (age, other, rates) => kokuhoPlan({ people: [{ age, other: other * 10000 }], rates }).year.toLocaleString('ja-JP');
    const one = (c) => `<h3>${KOKUHO[c].name}</h3>${table(['所得', '39歳以下・<br>65〜74歳', '40〜64歳'], [0, 50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000].map((m) => [`${m.toLocaleString('ja-JP')}万円`, f('adult', m, KOKUHO[c]), f('mid', m, KOKUHO[c])]))}`;
    return one('nakano') + one('nishinomiya') + '<p class="small">保険料は1年分（円）。所得は、収入から給与所得控除や経費を引いたあとの額です。給与だけなら、年収300万円で所得202万円、年収500万円で所得356万円になります（2025年分）。65歳以上で年金の人は、軽減の判定で15万円が引かれるため、これより安くなることがあります。</p>';
  },
  'kouki-table': () => table(['年金の年収', '東京都', '兵庫県'], [80, 110, 150, 168, 180, 200, 220, 250, 300, 350, 400, 500].map((m) => [`${m}万円`, ...['tokyo', 'hyogo'].map((p) => { const r = koukiPlan({ me: { pension: m * 10000 }, rates: KOUKI[p] }); return `${r.total.toLocaleString('ja-JP')}円${r.off ? `<br><span class="small">${r.off}割軽減</span>` : ''}`; })])) + '<p class="small">収入が年金だけの場合の1年分です。「○割軽減」は均等割の軽減。東京都は所得割の軽減も入れています。</p>',
  'speech-scene': () => table(['場面', '時間', '文字数の目安'], [['面接の自己紹介', 1], ['朝礼のひとこと', 1], ['乾杯のあいさつ', 1], ['送別会・歓迎会', 2], ['結婚式のスピーチ', 3], ['卒業式の答辞', 5], ['会議・学会の発表', 10], ['講演', 60]].map(([a, m]) => [a, `${m}分`, `${(speechChars(m * 60, 300) * 0.9).toLocaleString('ja-JP')}〜${speechChars(m * 60, 300).toLocaleString('ja-JP')}字`])) + '<p class="small">1分300字で、持ち時間の9割からちょうどまでの字数です。時間は一般的な例なので、頼まれた時間に合わせてください。</p>',
  'kinzoku-nenme': () => { const y = new Date(Date.now() + 9 * 3600000).getUTCFullYear(); return table(['入社', `${y}年9月30日の時点`, `${y + 1}年3月31日の時点`], [0, 1, 2, 4, 9, 19].map((k) => { const f = (m) => { const p = period(`${y - k}-04-01`, m === 9 ? `${y}-09-30` : `${y + 1}-03-31`); return `${k + 1}年目<br><span class="small">勤続${p.years}年${p.months ? `${p.months}か月` : ''}${p.days ? `${p.days}日` : ''}</span>`; }; return [`${y - k}年4月`, f(9), f(3)]; })); },
  'hikazei-kyuyo': () => table(['扶養', '1級地', '2級地', '3級地'], [0, 1, 2, 3, 4].map((k) => [k ? `${k}人` : 'なし', ...[1, 2, 3].map((c) => `${dec1(salaryLimit(freeLimit(c, k)) / 10000)}万円`)])) + '<p class="small">この額以下なら非課税です。1級地は東京23区・大阪市・名古屋市・札幌市など、2級地は県庁のある市などです。</p>',
  'hikazei-nenkin': () => table(['扶養', '1級地', '2級地', '3級地'], [0, 1, 2].map((k) => [k ? `${k}人` : 'なし', ...[1, 2, 3].map((c) => `${dec1((freeLimit(c, k) + 1100000) / 10000)}万円`)])) + '<p class="small">夫婦2人で、年金の多いほうが相手を扶養しているなら「1人」の行を見ます。相手も「なし」の行の額以下なら、非課税世帯です。</p>',
  'hikazei-list': () => Object.entries(AREAS).map(([p, a]) => `<p><strong>${p}</strong><br>${[1, 2].filter((c) => a[c].length).map((c) => `<span class="small">${c}級地：${a[c].join('、')}</span>`).join('<br>')}</p>`).join(''),
  'rieki-nebiki': () => table(['元の利益率', '5%引き', '10%引き', '20%引き'], [20, 25, 30, 40, 50, 60].map((m) => [`${m}%`, ...[5, 10, 20].map((o) => { const t = discountTimes(100 - m, 100, o); return t ? `${(Math.ceil(t * 100 - 1e-9) / 100).toFixed(2)}倍` : '利益なし'; })])),
  'hayasa-kuruma': () => table(['距離', '時速40km', '時速60km', '時速80km'], [5, 10, 20, 30, 50, 100, 200, 300, 500].map((km) => [`${km}km`, ...[40, 60, 80].map((v) => { const t = Math.round((km / v) * 60), h = Math.floor(t / 60); return `${h ? `${h}時間` : ''}${t % 60 ? `${t % 60}分` : ''}`; })])),
  'hayasa-toho': () => table(['距離', '歩く（分速80m）', '自転車（時速15km）'], [400, 800, 1000, 1200, 1500, 2000, 3000, 5000].map((m) => [m < 1000 ? `${m}m` : `${m / 1000}km`, `${Math.ceil(m / 80)}分`, `${Math.ceil((m / 250) - 1e-9)}分`])),
  'roman-dates': () => table(['日付', '日・月・年の順'], [[1, 1, 2027], [14, 2, 2027], [4, 7, 2026], [22, 11, 2026], [25, 12, 2026]].map(([d, m, y]) => [`${y}年${m}月${d}日`, `${toRoman(d)}.${toRoman(m)}.${toRoman(y)}`])),
  'daiyobi-fifth': () => table(['曜日', '第5がある月（2027年）'], [1, 2, 3, 4, 5, 6, 0].map((w) => [`${'日月火水木金土'[w]}曜日`, Array.from({ length: 12 }, (_, m) => m).filter((m) => [29, 30, 31].some((d) => { const x = new Date(Date.UTC(2027, m, d)); return x.getUTCMonth() === m && x.getUTCDay() === w; })).map((m) => `${m + 1}月`).join('・')])),
  'jido-umare': () => pairs('生まれ月', '合計', [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3].map((m) => `${m}月`), (x) => { const m = parseInt(x, 10); return `${n(jido({ kids: [{ birth: Date.UTC(m < 4 ? 2027 : 2026, m - 1, 15) }], from: ym(2026, 4) }).total / 10000)}万円`; }),
  'nenreisa-oya': () => table(['出生時', '小学校入学', '高校卒業', '大学卒業'], [20, 25, 28, 30, 33, 35, 38, 40, 45].map((a) => [`${a}歳`, ...[6, 18, 22].map((k) => `${a + k}〜${a + k + 1}`)])) + '<p class="small">数字は親の年齢（歳）です。大学は4年で卒業する場合。</p>',
  'point-kiriste': () => table(['買い物', '100円ごとに1', '200円ごとに2'], [190, 390, 550, 980, 1500, 3000].map((price) => [`${n(price)}円`, ...[100, 200].map((unit) => { const p = Math.floor(price / unit) * (unit / 100); return `${Math.floor(p)}ポイント<br><span class="small">実際は${((Math.floor(p) / price) * 100).toFixed(2)}%</span>`; })])),
  'kotei-table': () => table(['土地の評価', '建物 500', '建物 1,000', '建物 1,500'], [500, 1000, 1500, 2000, 3000, 4000, 5000].map((l) => [n(l), ...[500, 1000, 1500].map((h) => `${n(kotei({ land: l * 10000, area: 100, house: h * 10000, floor: 100 }).total)}`)])) + '<p class="small">評価額の単位は万円、税額は1年分（円）。固定資産税1.4%・都市計画税0.3%の合計で、新築の減額がない場合です。</p>',
  'kotei-sarachi': () => table(['土地の評価', '住宅あり', '住宅なし'], [500, 1000, 1500, 2000, 3000].map((l) => [`${n(l)}万円`, ...[true, false].map((home) => `${n(kotei({ land: l * 10000, area: 150, home }).total)}円`)])) + '<p class="small">土地だけの1年分（150㎡・固定資産税と都市計画税の合計）。住宅なしは、課税標準額が上限の70%の場合。建物の税金は、取り壊すとなくなります。</p>',
  'kaigohoken-nenkin': () => table(['年金の年収', '中野区', '西宮市'], [80, 100, 120, 150, 155, 160, 200, 250, 300, 350, 400].map((m) => [`${m}万円`, ...['nakano', 'nishinomiya'].map((c) => `${n(kaigohoken({ pension: m * 10000, city: KAIGO[c] }).year)}円`)])) + '<p class="small">2026年度の年額。65歳以上で、ほかの収入も扶養する人もない場合。</p>',
  'kaigohoken-dan': () => table(['段階', '本人の年金とほかの所得', '同じ世帯の家族'], [['第1', '82万6,500円以下', '課税なし'], ['第2', '120万円以下', '課税なし'], ['第3', '120万円を超える', '課税なし'], ['第4', '82万6,500円以下', '課税の人がいる'], ['第5', '82万6,500円を超える', '課税の人がいる']]) + '<p class="small">第1〜第5は、本人に住民税がかからない人。「課税」は住民税がかかること。生活保護を受けている人は第1段階です。</p>',
  'kaigohoken-city': () => { const N = KAIGO.nakano, S = KAIGO.nishinomiya, top = (c, i) => (i < 5 ? '' : i - 5 < c.tops.length ? `${n(c.tops[i - 5])}万円未満` : `${n(c.tops.at(-1))}万円以上`), cell = (c, i) => (c.amounts[i] ? `${n(c.amounts[i])}円${i < 5 ? '' : `<br><span class="small">${top(c, i)}</span>`}` : '—'); return table(['段階', '中野区', '西宮市'], N.amounts.map((_, i) => [`第${i + 1}`, cell(N, i), cell(S, i)])) + '<p class="small">2026年度の年額。小さい字は、その段階になる合計所得です。</p>'; },
  'seiri-rei': () => table(['したいこと', '貼り付けた文', '結果'], [['改行を消す', ['お世話に', 'なっております'], { join: '' }], ['重なりをまとめる', ['りんご', 'みかん', 'りんご'], { dedupe: true }], ['数の順に並べる', ['第10回', '第2回', '第1回'], { sort: 'asc' }], ['1行につなげる', ['東京', '大阪', '福岡'], { join: '、' }], ['番号を付ける', ['牛乳', '卵'], { number: true }], ['引用符で囲む', ['A01', 'A02'], { prefix: '"', suffix: '"', join: ',' }]].map(([t, l, o]) => [t, l.join('<br>'), tidy(l.join('\n'), o).text.replace(/"/g, '&quot;').replace(/\n/g, '<br>')])),
  'suimin-kodomo': () => table(['起きる', '小学生', '中高生', '3〜5歳'], [360, 375, 390, 405, 420, 435, 450].map((w) => [clock(w), ...['child', 'teen', 'infant'].map((k) => clock(bedtime(w, SLEEP[k].min, 15)))])) + '<p class="small">この時刻までに布団に入れば、目安のいちばん短い時間（小学生9時間、中高生8時間、3〜5歳10時間）眠れます。寝つくまで15分で計算。</p>',
  'touban-rei': () => table(['回', '教室', 'ろうか', 'トイレ'], touban({ names: ['1班', '2班', '3班', '4班', '5班'], duties: ['教室', 'ろうか', 'トイレ'], start: Date.UTC(2027, 0, 11), unit: 'week', count: 5 }).map((r, i) => [`${i + 1}回目`, ...r.who])),
  'nenkinbi-table': () => table(['支給日', '支払われる分'], [...NENKIN_MONTHS.map((m) => payment(2027, m)), payment(2028, 2)].map((p) => { const d = new Date(p.date); return [`${d.getUTCFullYear() === 2027 ? '' : '2028年'}${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${nbWeekday(p.date)}）${p.moved ? '<br><span class="small">前にずれる</span>' : ''}`, `${p.covers[0]}月分・${p.covers[1]}月分`]; })),
  'nenkintedori-table': () => table(['年金（年）', '65〜74歳', '75歳以上'], [80, 100, 120, 150, 180, 200, 220, 250, 300, 350, 400].map((m) => [`${m}万円`, ...['young', 'old'].map((age) => { const r = nenkinTedori({ pension: m * 10000, age }); return `月${n(Math.round(r.net / 12))}円<br><span class="small">年${n(Math.round(r.net / 10000))}万円</span>`; })])) + '<p class="small">2026年度の目安。年金だけで、ほかの収入や控除がない場合です。</p>',
  'nenkintedori-fufu': () => table(['2人の年金（年）', '1か月の手取り', '1年の手取り'], [[180, 80], [200, 80], [220, 80], [250, 80], [250, 120], [200, 200]].map(([a, b]) => { const r = nenkinTedori({ pension: a * 10000, spouse: b * 10000 }); return [`${a}万＋${b}万`, `${n(Math.round(r.net / 12))}円`, `約${n(Math.round(r.net / 10000))}万円`]; })) + '<p class="small">2人の年金は、世帯主と配偶者の額（円）です。</p>',
  'nenkintedori-kabe': () => table(['年金（年）', '65〜74歳の手取り', '75歳以上の手取り'], [150, 155, 156, 160, 165, 170].map((m) => [`${m}万円`, ...['young', 'old'].map((age) => `${n(nenkinTedori({ pension: m * 10000, age }).net)}円`)])) + '<p class="small">1人暮らし・中野区の1年の手取り。</p>',
  'jifu-line': () => table(['子ども', '全部支給', '一部支給'], [1, 2, 3, 4].map((k) => [`${k}人`, ...['full', 'part'].map((t) => `年収 約${n(Math.floor(jifuLine(k, t) / 10000))}万円まで`)])) + '<p class="small">養育費やほかの控除がなく、子どもが全員、税金の扶養に入っていて16歳未満の場合。</p>',
  'jifu-table': () => table(['給与の年収', '子ども1人', '2人', '3人'], [150, 180, 200, 220, 250, 280, 300, 330, 350, 380, 400, 450].map((m) => [`${m}万円`, ...[1, 2, 3].map((k) => { const r = jifu({ kids: k, salary: m * 10000 }); return r.month ? n(r.month) : 'なし'; })])) + '<p class="small">月額（円）。養育費がない場合。年収は2025年1〜12月の額面です。</p>',
  'bunkiten-table': () => table(['固定費', '30%', '40%', '50%'], [10, 20, 30, 50, 80, 100, 200].map((f) => [`${f}万円`, ...[30, 40, 50].map((r) => `${(Math.ceil(byRate({ fixed: f * 10000, rate: r }).sales / 1000) / 10).toLocaleString('ja-JP')}万円`)])) + '<p class="small">上の行は変動費率。1,000円未満は切り上げ。</p>',
  'bunkiten-nebiki': () => { const base = byUnit({ fixed: 300000, price: 1000, variable: 400 }).count; return table(['値下げ', '売値', '残る額', '必要な数'], [0, 5, 10, 20, 30].map((o) => { const p = 1000 - o * 10, r = byUnit({ fixed: 300000, price: p, variable: 400 }); return [o ? `${o}%` : 'なし', `${n(p)}円`, `${r.margin}円`, `${n(r.count)}個${o ? `<br><span class="small">${(r.count / base).toFixed(2)}倍</span>` : ''}`]; })) + '<p class="small">固定費30万円、売値1,000円、1つあたりの変動費400円の場合。</p>'; },
  'tsushin-table': () => table(['データ', '10Mbps', '100Mbps', '500Mbps'], [['5MB', 5, 'MB'], ['100MB', 100, 'MB'], ['1GB', 1, 'GB'], ['5GB', 5, 'GB'], ['50GB', 50, 'GB'], ['100GB', 100, 'GB']].map(([t, v, u]) => [t, ...[10, 100, 500].map((m) => timeText(sendSec(v, u, m)).replace('約', ''))])) + '<p class="small">5MBはスマホの写真1枚くらい。</p>',
  'tsushin-giga': () => table(['1秒のデータ量', '1時間', '20GBなら'], [0.5, 1, 2.5, 5, 10, 25].map((m) => [`${m}Mbps`, `${Math.round(gigaUse(m, 1) * 100) / 100}GB`, `約${20 / gigaUse(m, 1) < 10 ? Math.round(200 / gigaUse(m, 1)) / 10 : n(20 / gigaUse(m, 1))}時間`])),
  'niji-rei': () => table(['式', '答え'], [[1, -5, 6], [1, 2, -8], [1, -6, 9], [2, 3, -2], [1, 3, 1], [1, -4, -1], [3, -5, 1], [1, 0, -12]].map(([a, b, c]) => [`${a === 1 ? '' : a}x²${b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x` : ''}${c ? ` ${c < 0 ? '−' : '+'} ${Math.abs(c)}` : ''} = 0`, `x = ${solve2(a, b, c).exact.join('、')}`])),
  'sankaku-trig': () => table(['角度', 'sin', 'cos', 'tan'], Array.from({ length: 19 }, (_, i) => i * 5).map((d) => [`${d}度`, sinD(d).toFixed(4), cosD(d).toFixed(4), tanD(d) === null ? 'なし' : tanD(d).toFixed(4)]), '小数第4位まで（四捨五入）。√で書くと、sin 45度 ＝ √2/2、sin 60度 ＝ √3/2、tan 30度 ＝ √3/3、tan 60度 ＝ √3 です。'),
  'manki-table': () => table(['利益', '所得に足す額', '増える税金'], [50, 70, 90, 100, 150, 200, 300, 500, 1000].map((m) => { const x = mankiIchiji({ got: m * 10000, paid: 0 }).taxable, t = goldTax({ pay: 5000000, taxable: x }).total; return [`${n(m)}万円`, x ? `${n(x / 10000)}万円` : '0円', t ? `約${(t / 10000).toFixed(1)}万円` : '0円']; })) + '<p class="small">増える所得税と翌年度の住民税の合計。39歳以下・東京都の協会けんぽ・扶養なしの場合。90万円までの行は、確定申告がいらない人なら所得税の分がかかりません。</p>',
  'fx-table': () => table(['利益', '税金', '手元に残る額'], [10, 20, 30, 50, 100, 200, 300, 500, 1000].map((m) => { const r = fxTax(m * 10000); return [`${n(m)}万円`, `${n(r.total)}円`, `${n(m * 10000 - r.total)}円`]; })) + '<p class="small">経費と繰り越した損失を引いた後の利益です。給料がある人の目安。20万円以下で所得税の申告がいらない人は、住民税（5%）だけがかかります。</p>',
  'angoshisan-table': () => table(['利益', '年収300万', '年収500万', '年収800万'], [20, 50, 100, 300, 500, 1000].map((m) => [`${n(m)}万円`, ...[300, 500, 800].map((p) => `約${(goldTax({ pay: p * 10000, taxable: m * 10000 }).total / 10000).toFixed(1)}万円`)])) + '<p class="small">増える所得税と翌年度の住民税の合計。39歳以下・東京都の協会けんぽ、扶養なしの場合。20万円の利益は、確定申告がいらない人なら所得税の分がかかりません。</p>',
  'gold-table': () => table(['利益', '5年以内', '5年超'], [50, 100, 200, 300, 500, 1000, 2000].map((m) => [`${n(m)}万円`, ...[false, true].map((long) => { const t = goldTax({ pay: 5000000, taxable: goldGain([{ sell: m * 10000, buy: 0, long }]).taxable }).total; return t ? `約${(t / 10000).toFixed(1)}万円` : '0円'; })])) + '<p class="small">増える所得税と翌年度の住民税の合計。39歳以下・東京都の協会けんぽ、扶養なしの場合。</p>',
  'hosu-speeds': () => WALK_SPEEDS.map(([k, name]) => `<option value="${k}">${name}</option>`).join(''),
  'hosu-table': () => table(['歩数', '距離', '時間', 'カロリー'], [1000, 2000, 3000, 5000, 6000, 8000, 10000, 12000, 15000, 20000].map((s) => { const r = walk({ by: 'steps', value: s, stride: 70, speed: 'slow', weight: 60 }), m = Math.round(r.minutes); return [`${n(s)}歩`, `${Math.round(r.km * 10) / 10}km`, m < 60 ? `${m}分` : `${Math.floor(m / 60)}時間${m % 60}分`, `${Math.round(r.total)}kcal`]; })) + '<p class="small">歩幅70cm、体重60kg、ふつうの速さ（分速67m）の場合。カロリーは、座っていても使う分を含みます。</p>',
  'ougi-en': () => table(['半径', '円周', '面積'], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => [`${r}cm`, `${(r * 628) / 100}cm`, `${(r * r * 314) / 100}㎠`])),
  'takakukei-hyo': () => table(['正多角形', '内角の和', '1つの内角', '1つの外角', '対角線'], [3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 20, 24, 36].map((n) => { const r = polygon(n), d = (x) => (Number.isInteger(x) ? `${x}度` : `約${x.toFixed(2)}度`); return [`正${n}角形`, `${r.sum.toLocaleString('ja-JP')}度`, d(r.inner), d(r.outer), `${r.diagonals}本`]; })),
  'sankaku-seisu': () => table(['a', 'b', 'c（斜辺）', '面積'], Array.from({ length: 50 }, (_, i) => i + 1).flatMap((c) => Array.from({ length: c }, (_, i) => i + 1).map((a) => [a, Math.sqrt(c * c - a * a), c]).filter(([a, b]) => Number.isInteger(b) && a < b && ![2, 3, 5, 7].some((p) => a % p === 0 && b % p === 0))).map(([a, b, c]) => [a, b, c, (a * b) / 2])),
  'suretsu-ruijo': () => table(['n', '2のn乗', '3のn乗', '5のn乗'], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => [k, n(2 ** k), n(3 ** k), n(5 ** k)])),
  'niji-root': () => table(['√', '簡単な形', '小数'], Array.from({ length: 30 }, (_, i) => i + 1).map((k) => [`√${k}`, rootText(simpleRoot(k)), Number.isInteger(Math.sqrt(k)) ? `${Math.sqrt(k)}` : Math.sqrt(k).toFixed(5)])),
  'karikae-table': () => table(['残高・残り', '0.3%差', '0.5%差', '1%差'], [[1000, 10], [1000, 20], [2000, 20], [3000, 20], [3000, 30]].map(([b, y]) => [`${n(b)}万円<br>${y}年`, ...[0.3, 0.5, 1].map((d) => { const v = karikae({ balance: b * 10000, rate: 1.8, months: y * 12, newRate: Math.round((1.8 - d) * 10) / 10, cost: 500000 + b * 100 }).save; return v >= 0 ? `${n(Math.floor(v / 10000))}万円` : `−${n(Math.ceil(-v / 10000))}万円`; })])) + '<p class="small">今の金利を1.8%、諸費用を50万円＋残高の1%とした例。諸費用を引いたあとの額で、マイナスは損。得は1万円未満を切り捨て、損は切り上げ。</p>',
  'kei-table': () => table(['種類', '2015年3月まで', '2015年4月から', '13年を過ぎた車'], ['joyo', 'kamotsu', 'san'].map((k) => [`<span style="white-space:nowrap">${{ joyo: '乗用', kamotsu: '貨物', san: '3輪' }[k]}</span>`, ...CARS[k].slice(0, 3).map((v) => n(v))])) + '<p class="small">単位は円。自家用。年月は初度検査の時期。</p>',
  'kei-bike': () => table(['種類', '1年（円）'], Object.values(BIKES).map(([v, name]) => [name, n(v)])),
  'kei-juka': () => table(['初度検査の時期', '高くなる年度'], [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020].map((y) => [y === 2012 ? '2013年3月まで' : `${y}年4月〜${y + 1}年3月`, `${heavyYear(y, 4)}年度${y === 2012 ? 'までに' : 'から'}`])),
  'junretsu-table': () => table(['n', 'nC2', 'nC3', 'nC4', 'nC5'], [3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 30].map((k) => [`${k}`, ...[2, 3, 4, 5].map((r) => (r > k ? '−' : bigText(nCr(k, r))))])),
  'junretsu-fact': () => table(['n', 'n!'], Array.from({ length: 13 }, (_, k) => k).concat([15, 20]).map((k) => [`${k}`, bigText(nFact(k))])),
  'kakuritsu-table': () => table(['1回の確率', '50%', '90%', '99%'], [0.1, 0.5, 1, 2, 3, 5, 10, 20].map((p) => [`${p}%`, ...[0.5, 0.9, 0.99].map((g) => `${n(winTries(p / 100, g))}回`)])) + '<p class="small">上の行は、少なくとも1回当たる確率。</p>',
  'kakuritsu-saikoro': () => table(['回数', '6が1回以上出る'], [1, 2, 3, 4, 6, 10, 20].map((k) => [`${k}回`, `約${(winOnce(1 / 6, k) * 100).toFixed(1)}%`])),
  'shokuensui-shio': () => { const P = [1, 2, 3, 5, 10]; return table(['水の量', ...P.map((p) => `${p}%`)], [100, 200, 500, 1000].map((w) => [`${n(w)}g`, ...P.map((p) => shioFmt(toTarget(0, w, p).salt))])); },
  'kakuritsu-kai': () => table(['確率と回数', '1回以上当たる'], [2, 6, 10, 100, 1000].map((k) => [`${n(k)}分の1を${n(k)}回`, `${k === 2 ? '' : '約'}${(winOnce(1 / k, k) * 100).toFixed(k === 2 ? 0 : 1)}%`])),
  'rosai-table': () => table(['月給', '日額', '1日', '30日分'], [10, 15, 20, 25, 30, 35, 40, 50].map((m) => { const b = rosaiBase({ total: m * 30000, days: 92 }).base, d = rosaiDay(b).sum; return [`${m}万円`, n(b), n(d), n(d * 30)]; })) + '<p class="small">単位は円。前の3か月が92日の場合。月給10万円は最低保障額の4,350円で計算。</p>',
  'bukka-worth': () => table(['年数', '年1%', '年2%', '年3%'], [5, 10, 20, 30, 40].map((y) => [`${y}年後`, ...[1, 2, 3].map((r) => `${(bukka(100, r, y).worth).toFixed(1)}`)])) + '<p class="small">単位は万円。</p>',
  'bukka-price': () => table(['年数', '年1%', '年2%', '年3%'], [5, 10, 20, 30, 40].map((y) => [`${y}年後`, ...[1, 2, 3].map((r) => `${(bukka(100, r, y).price).toFixed(1)}`)])) + '<p class="small">単位は万円。</p>',
  'bukka-half': () => table(['物価の上がり方', '半分になるまで'], [1, 2, 3, 4, 5, 10].map((r) => [`年${r}%`, `約${halfYears(r).toFixed(1)}年`])),
  'fire-table': () => table(['生活費（月）', '3%', '4%', '5%'], [10, 15, 20, 25, 30, 40].map((c) => [`${c}万円`, ...[3, 4, 5].map((r) => `${n(Math.ceil(fireNeed({ cost: c * 120000, rate: r }) / 10000 - 1e-6))}`)])) + '<p class="small">単位は万円。上の行は、1年に取りくずす割合。ほかの収入がない場合。1万円未満は切り上げ。</p>',
  'rokuyo-taian': () => { const by = Array.from({ length: 12 }, () => []); for (let t = Date.UTC(2027, 0, 1); t <= Date.UTC(2027, 11, 31); t += 864e5) { const d = new Date(t), w = d.getUTCDay(), h = holidayName(t); if (rokuyo(t) === '大安' && (w === 0 || w === 6 || h)) by[d.getUTCMonth()].push(`${d.getUTCDate()}日（${'日月火水木金土'[w]}${h && w % 6 ? '・祝' : ''}）`); } return table(['月', '大安の土日・祝日'], by.map((v, m) => [`<span style="white-space:nowrap">${m + 1}月</span>`, v.join('、') || 'なし'])).replace('class="table-wrap"', 'class="table-wrap text"'); },
  'kichijitsu-2027': () => { const { manbai, tensha } = kichijitsuList(2027); const f = (t) => { const d = new Date(t), h = holidayName(t); return `${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}${h ? '・祝' : ''}）`; }; const md = (t) => `<span style="white-space:nowrap">${new Date(t).getUTCMonth() + 1}月${f(t)}</span>`; return `<h3>天赦日（年${tensha.length}回）</h3>` + table(['天赦日', '六曜', '一粒万倍日と'], tensha.map((t) => [md(t), rokuyo(t), manbai.includes(t) ? '<strong>重なる</strong>' : '—'])) + `<h3>一粒万倍日（年${manbai.length}回）</h3>` + table(['月', '一粒万倍日'], Array.from({ length: 12 }, (_, m) => [`<span style="white-space:nowrap">${m + 1}月</span>`, manbai.filter((t) => new Date(t).getUTCMonth() === m).map((t) => `<span style="white-space:nowrap">${rokuyo(t) === '大安' || tensha.includes(t) ? `<strong>${f(t)}</strong>` : f(t)}</span>`).join('、')]), '太字は、大安か天赦日と重なる日。').replace('class="table-wrap"', 'class="table-wrap text"'); },
  'tsuki-2027': () => { const f = (p) => { if (!p) return ''; const d = new Date(Math.round(p.at / 6e4) * 6e4); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}）<br>${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`; }, l = moonPhases(2027), F = l.filter((p) => p.full), N = l.filter((p) => !p.full); return table(['満月', '新月'], Array.from({ length: Math.max(F.length, N.length) }, (_, i) => [f(F[i]), f(N[i])])); },
  'tsuki-meigetsu': () => { const f = (t) => { const d = new Date(t); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}）`; }; return table(['年', '中秋の名月', '十三夜'], [2026, 2027, 2028, 2029, 2030, 2031, 2032].map((y) => [`${y}年`, f(fromKyureki(y, 8, 15)), f(fromKyureki(y, 9, 13))])); },
  'touki-buy': () => table(['土地・建物<br>借入', '新築', '中古', '中古で<br>軽減なし'], [[1000, 500, 2000], [1500, 1000, 3000], [2000, 1500, 4000], [3000, 2000, 5000]].map(([l, h, b]) => { const man = (x) => String(x / 1e4), v = { land: l * 1e4, house: h * 1e4, loan: b * 1e4 }; return [`<span style="white-space:nowrap">${n(l)}・${n(h)}</span><br>${n(b)}`, man(touki({ kind: 'new', own: true, ...v }).total), man(touki({ kind: 'used', own: true, ...v }).total), man(touki({ kind: 'used', ...v }).total)]; }), '単位はすべて万円。左の列は、上が土地と建物の評価額、下が借りる額。右の3列は、土地・建物・抵当権の合計。2027年3月31日までに登記する場合。'),
  'touki-inherit': () => table(['評価額', '土地', '建物'], [50, 100, 300, 500, 1000, 2000, 3000, 5000].map((m) => [`${n(m)}万円`, ...['land', 'house'].map((k) => { const r = touki({ kind: 'inherit', [k]: m * 1e4 }); return r.free ? '免税' : `${n(r.total)}円`; })]), '2027年3月31日までに登記する場合。'),
  'gyoji-753': () => table(['年齢', '2027年に祝う子', '2028年に祝う子'], [3, 5, 7].map((a) => [`${a}歳`, ...[2027, 2028].map((y) => `満 ${y - a}年<br>数え ${y - a + 1}年`)]), '数字は生まれた年。「満」は満年齢、「数え」は数え年で行う場合。'),
  'kawase-fee': () => table(['手数料<br>（1ドル）', '10万円で<br>買えるドル', '1,000ドルを<br>円に戻すと'], [0, 0.25, 1, 3, 5, 10].map((f) => [`${f}円`, `${exchange({ to: 'foreign', amount: 1e5, rate: 150, fee: f }).get.toFixed(2)}ドル`, `${n(exchange({ to: 'yen', amount: 1000, rate: 150, fee: f }).get)}円`]), '1ドル150円の場合。'),
  'kawase-move': () => table(['外貨の額', '1円の円安', '10円の円安'], [100, 500, 1000, 3000, 10000].map((d) => [`${n(d)}ドル`, `＋${n(d)}円`, `＋${n(d * 10)}円`]), '同じドルの額を円に直したときの差。円高なら、同じ額だけ減ります。'),
  ...Object.fromEntries([['kyuryobi-2027', () => { const c = (m, d) => { const p = payday(2027, m, d), t = new Date(p.date), s = `${t.getUTCMonth() + 1}/${t.getUTCDate()} ${'日月火水木金土'[t.getUTCDay()]}`; return p.moved ? `<strong>${s}</strong>` : s; }; return table(['月', '15日払い', '25日払い', '月末払い'], Array.from({ length: 12 }, (_, i) => [`<span style="white-space:nowrap">${i + 1}月</span>`, c(i + 1, 15), c(i + 1, 25), c(i + 1, 31)])); }],
    ['kyuryobi-2027-hoka', () => { const c = (m, d) => { const p = payday(2027, m, d), t = new Date(p.date), s = `${t.getUTCMonth() + 1}/${t.getUTCDate()} ${'日月火水木金土'[t.getUTCDay()]}`; return p.moved ? `<strong>${s}</strong>` : s; }; return table(['月', '5日払い', '10日払い', '20日払い'], Array.from({ length: 12 }, (_, i) => [`<span style="white-space:nowrap">${i + 1}月</span>`, c(i + 1, 5), c(i + 1, 10), c(i + 1, 20)])); }],
    ['kyuryobi-nenkin', () => table(['支給日', '何月分'], [2, 4, 6, 8, 10, 12].map((m) => { const t = new Date(payday(2027, m, 15).date); return [`${t.getUTCMonth() + 1}月${t.getUTCDate()}日（${'日月火水木金土'[t.getUTCDay()]}）`, m === 2 ? '12月・1月分' : `${m - 2}月・${m - 1}月分`]; }))]]),
  'suido-shower': () => table(['シャワー', '1分12L', '1分8L'], [3, 5, 10, 15, 20].map((m) => [`${m}分`, `${m * 12}L`, `${m * 8}L`]), '8Lは、水の量を3分の1減らしたシャワーヘッドの例。湯船は200L前後が目安です。'),
  'suido-table': () => table(['2か月の量', '水道＋下水道', '平均の単価'], [10, 20, 30, 40, 50, 60, 80].map((m) => { const r = nishinomiya(m); return [`${m}m³`, `${n(r.total)}円`, `${n(r.total / m)}円/m³`]; }), '市の料金表から計算。水道と下水道のそれぞれで1円未満を切り捨て。'),
};
