// ページ内の <!--gen:名前--> に差し込むHTMLを作る。ビルドした年を基準にするので、年が変わっても古くならない。
import { simplifiable } from '../assets/js/lib/heihoukon.js';
import { erasOfYear } from '../assets/js/lib/wareki.js';
import { list as sekkiList, greetings } from '../assets/js/lib/sekki.js';
import { sunTimes, hm, minutes, PLACES } from '../assets/js/lib/hinode.js';
import { eto, etoYomi, parseISODate, weekday } from '../assets/js/lib/dates.js';
import { fiscalYear, gradeTable, entryGraduation } from '../assets/js/lib/gakunen.js';
import { toWareki } from '../assets/js/lib/wareki.js';
import { shutsugan } from '../assets/js/lib/gakureki.js';
import { yearDay } from '../assets/js/lib/dates.js';
import { HOLIDAYS, countBusinessDays } from '../assets/js/lib/holidays.js';
import { fromExcluded, fromIncluded, compareFood, RATES } from '../assets/js/lib/shohizei.js';
import { seimeiKubun } from '../assets/js/lib/kojo.js';
import { RATE_TABLE } from '../assets/js/lib/haito.js';
import { kinrogakusei } from '../assets/js/lib/kinrogakusei.js';
import { SHOGAI, SINGLE, kazokukojo } from '../assets/js/lib/kazokukojo.js';
import { FUYO } from '../assets/js/lib/nenshu.js';
import { FOOD, ROOM } from '../assets/js/lib/shisetsu.js';
import { zassonKojo } from '../assets/js/lib/zasson.js';
import { KENPO_RATES_R8, KAIGO_RATE, SHIENKIN_RATE } from '../assets/js/lib/tedori.js';
import { discount, toBuai } from '../assets/js/lib/percent.js';
import { JO_TYPES, joM2, convertArea } from '../assets/js/lib/menseki.js';
import { convertLength, fromShakkan, toShakkan, shakkanText } from '../assets/js/lib/nagasa.js';
import { costByWatts } from '../assets/js/lib/denki.js';
import { annuity, loan, prepay } from '../assets/js/lib/loan.js';
import { calcNenshu, incomeForTedori } from '../assets/js/lib/nenshu.js';
import { furusatoLimit } from '../assets/js/lib/furusato.js';
import { CHOJU, yakuTable, chojuTable } from '../assets/js/lib/yakudoshi.js';
import { BMI_CLASSES, BMI_TARGETS, weightRange, weightForBmi } from '../assets/js/lib/bmi.js';
import { AGE_GROUPS } from '../assets/js/lib/taisha.js';
import { KISO_FULL_R8, adjustPermille, adjusted, breakevenAge, ageText, rateText } from '../assets/js/lib/nenkin.js';
import { zangyoPay, hourlyFromMonthly } from '../assets/js/lib/zangyo.js';
import { taishokuKojo, taishokuPlan } from '../assets/js/lib/taishoku.js';
import { AGE_BANDS, TOKUTEI_DAYS, GENERAL_DAYS, benefitDaily, wageDaily } from '../assets/js/lib/shitsugyo.js';
import { SERVICE as YUKYU_SERVICE, TYPES as YUKYU_TYPES } from '../assets/js/lib/yukyu.js';
import { wageDaily as ikujiDaily, amount as ikujiAmount } from '../assets/js/lib/ikuji.js';
import { kenpoGrade } from '../assets/js/lib/tedori.js';
import { shobyoDaily } from '../assets/js/lib/shobyo.js';
import { payday } from '../assets/js/lib/kyuryobi.js';
import { MONTHS as NENKIN_MONTHS, payment as nenkinPayment } from '../assets/js/lib/nenkinbi.js';
import { CLASSES, kogaku } from '../assets/js/lib/kogaku.js';
import { iryohiKojo, genzei } from '../assets/js/lib/iryohi.js';
import { BASIC, YOON } from '../assets/js/lib/romaji.js';
import { kurashiGenerators } from './generators-kurashi.mjs';
import { sankyuPlan } from '../assets/js/lib/sankyu.js';
import { MIN_WAGE_R8, MIN_WAGE_AVG_R8, workHours, convertPay } from '../assets/js/lib/jikyu.js';

// ヘボン式の一覧表（五十音と拗音）。
const romajiTable = () => {
  const cell = (k, r) => (k ? `<td>${k}<br>${r.toUpperCase()}</td>` : '<td></td>');
  const rows = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や ゆ よ', 'らりるれろ', 'わ   を', 'がぎぐげご', 'ざじずぜぞ', 'だぢづでど', 'ばびぶべぼ', 'ぱぴぷぺぽ']
    .map((row) => `<tr>${[...row].map((k) => cell(k.trim(), BASIC[k])).join('')}</tr>`);
  const keys = Object.keys(YOON);
  const yoon = [];
  for (let i = 0; i < keys.length; i += 3) yoon.push(`<tr>${keys.slice(i, i + 3).map((k) => cell(k, YOON[k])).join('')}</tr>`);
  const wrap = (body) => `<div class="table-wrap"><table><tbody>\n${body.join('\n')}\n</tbody></table></div>`;
  return `${wrap(rows)}\n<p class="small">「ん」は N（B・M・P の前は M）。</p>\n<h3>小さい「ゃ・ゅ・ょ」がつく音</h3>\n${wrap(yoon)}`;
};

const pct = (bp) => `${(bp / 100).toFixed(2)}%`;

// 年度の切り替え（4月1日）を日本時間で判定する。
const jstNow = () => Date.now() + 9 * 3600000;

const jstYear = () => new Date(jstNow()).getUTCFullYear();
// 表に出す「今年」も日本時間で決める（公開の作業は世界標準時で動くので、元日の0〜9時に前の年にならないように）
const buildYear = jstYear;
const eraShort = (y) => erasOfYear(y).map((e) => e.label).join('<br>');

/** wareki の見出しにある「○年の年齢早見表」の年。site.config.mjs の h1・description と合わせる（tests で確認）。 */
export const NENREI_YEAR = 2027;
// 公開が見出しの年より前（年末）でも見出しと同じ年の表にする。見出しの年を過ぎたら公開した年に進む
const nenreiYear = () => Math.max(buildYear(), NENREI_YEAR);

// 繰上返済の早見表。items は [見出し, prepay の結果] の配列。
const prepayTable = (head, items) => {
  const y = (n) => `約${(Math.round(n / 1000) / 10).toFixed(1)}万円`;
  const span = (m) => `${m >= 12 ? `${Math.floor(m / 12)}年` : ''}${m % 12 ? `${m % 12}か月` : ''}`;
  const rows = items.map(([name, r]) => `<tr><th>${name}</th><td>${y(r.kikan.saved)}<br><span class="small">${span(r.kikan.shorter)}短縮</span></td><td>${y(r.gaku.saved)}<br><span class="small">毎月${r.gaku.less.toLocaleString('ja-JP')}円減</span></td></tr>`).join('\n');
  return `<div class="table-wrap"><table><thead><tr><th>${head}</th><th>期間短縮型で<br>減る利息</th><th>返済額軽減型で<br>減る利息</th></tr></thead><tbody>\n${rows}\n</tbody></table></div><p class="small">元利均等・ボーナス払いなし・金利が最後まで同じ場合の目安。手数料は含みません。</p>`;
};

// 参考表2（推定エネルギー必要量）。
const eerTable = (sex) => `<div class="table-wrap"><table><thead><tr><th>年齢</th><th>低い</th><th>ふつう</th><th>高い</th></tr></thead><tbody>\n${AGE_GROUPS.map((g) =>
  `<tr><th>${g.label}</th>${g[sex].eer.map((v) => `<td>${v === null ? '—' : v.toLocaleString('ja-JP')}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`;

const mainGenerators = {
  'heihoukon-list': () => {
    const list = simplifiable(100);
    const rows = [];
    for (let i = 0; i < list.length; i += 3) rows.push(`<tr>${[0, 1, 2].map((j) => (list[i + j] ? `<td>√${list[i + j].n} ＝ ${list[i + j].text}</td>` : '<td></td>')).join('')}</tr>`);
    return `<div class="table-wrap text"><table><tbody>\n${rows.join('\n')}\n</tbody></table></div>`;
  },
  'haito-table': () => {
    const r = (n) => `${n < 0 ? '−' : ''}${Math.abs(n)}%`;
    return `<div class="table-wrap"><table><thead><tr><th>課税所得</th><th>所得税</th><th>住民税</th><th>合計</th></tr></thead><tbody>\n${RATE_TABLE.map((x) => `<tr><th>${x.label}</th><td>${r(x.shotoku)}</td><td>${r(x.jumin)}</td><td>${r(x.total)}</td></tr>`).join('\n')}\n</tbody></table></div>`;
  },
  'nenkin-table': () => `<div class="table-wrap"><table><thead><tr><th>受け取り<br>始める年齢</th><th>増減率</th><th>基礎年金<br>満額の月額</th><th>65歳開始と<br>総額が並ぶ年齢</th></tr></thead><tbody>\n${Array.from({ length: 16 }, (_, i) => {
    const m = (i - 5) * 12, p = adjustPermille(m), be = breakevenAge(m);
    return `<tr><th>${60 + i}歳</th><td>${m ? rateText(p) : '—'}</td><td>${Math.floor(adjusted(KISO_FULL_R8, p) / 12).toLocaleString('ja-JP')}円</td><td>${be ? ageText(be) : '—'}</td></tr>`;
  }).join('\n')}\n</tbody></table></div>`,
  // 年収から手取り・ふるさと納税で共通の、扶養と控除の入力欄（読み取りは ui.js の readKojo）
  // 給料・賞与・年収の手取りで共通の、健康保険（協会けんぽ／健康保険組合）の入力欄（読み取りは kumiai-ui.js の readKumiai）
  'kumiai-inputs': () => `  <div class="row">
    <label>健康保険
      <select id="hoken">
        <option value="kyokai">協会けんぽ</option>
        <option value="kumiai">健康保険組合（率を入れる）</option>
      </select>
    </label>
  </div>
  <div id="kumiaiBox" hidden>
    <fieldset class="row">
      <legend>どちらの率を入れますか？</legend>
      <label><input type="radio" name="basis" id="basisSelf" value="self" checked> 本人負担の率（「被保険者」の欄）</label>
      <label><input type="radio" name="basis" id="basisTotal" value="total"> 全体の率（会社＋本人の合計）</label>
    </fieldset>
    <div class="row"><label><span id="kenkoLabel">健康保険料率（本人負担）</span> <input type="number" id="kRate" inputmode="decimal" min="0" step="any"> %</label></div>
    <div class="row" id="kaigoRow"><label><span id="kaigoLabel">介護保険料率（本人負担）</span> <input type="number" id="kKaigo" inputmode="decimal" min="0" step="any"> %</label></div>
    <p class="small">率は組合のホームページの「保険料率」の表にあります。「1,000分の45」は4.5%です。子ども・子育て支援金は別に計算するので、含めないでください。</p>
  </div>`,
  'kojo-inputs': () => {
    const n = (id, label, unit, step = '1') => `<div class="row"><label>${label} <input type="number" id="${id}" inputmode="${step === '1' ? 'numeric' : 'decimal'}" placeholder="0" min="0" step="${step}" style="width:6em"> ${unit}</label></div>`;
    return ['<p><strong>子ども・親などの扶養</strong>（人数）</p>',
      n('child', '16歳未満', '人'), n('teen', '16〜18歳', '人'), n('student', '19〜22歳', '人'), n('general', '23〜69歳', '人'),
      n('elderHome', '70歳以上（同居の親・祖父母）', '人'), n('elder', '70歳以上（それ以外）', '人'),
      '<p class="small">自分の扶養に入れる人数です。年齢は12月31日時点で、給与だけなら年収136万円以下の家族が対象です。16歳未満の子どもは扶養控除がありませんが、住民税の非課税の判定などに使います。</p>',
      '<p class="small">「同居の親・祖父母」には、配偶者の親・祖父母も含みます。入院中は同居、老人ホームに入っている場合は「それ以外」です。</p>',
      '<div class="row"><label><input type="checkbox" id="kidsElsewhere"> 23歳未満の子どもは配偶者の扶養に入れている</label></div>',
      '<p class="small">年収850万円を超える人は、この場合も所得金額調整控除を受けられるのでチェックしてください。</p>',
      '<div class="row"><label><input type="checkbox" id="spouseOld"> 扶養している配偶者は70歳以上</label></div>',
      '<p><strong>配偶者の年収が136万円を超える場合</strong>（配偶者特別控除）</p>',
      n('spousePay', '配偶者の給与年収', '万円', 'any'),
      '<p class="small">入れると、上の「配偶者を扶養している」のチェックより、この金額を優先して判定します。給与だけの配偶者向けです。</p>',
      '<p><strong>生命保険料控除</strong>（今年払う保険料の年額）</p>',
      n('lifeGeneral', '一般の生命保険（新）', '円'), n('lifeCare', '介護医療保険', '円'), n('lifePension', '個人年金保険（新）', '円'),
      n('lifeOldGeneral', '一般の生命保険（旧）', '円'), n('lifeOldPension', '個人年金保険（旧）', '円'),
      '<p class="small">新は2012年1月1日以後、旧は2011年12月31日以前に契約した保険です。保険会社の控除証明書で区分を確かめてください。</p>'].join('\n');
  },
  // 年末に作ったページが年明けも役に立つように、今年と来年の2年分を出す。
  // 10月からは、次の年と、その次の年を出す（厄年は年末に次の年の分を調べる人が多い）
  'yaku-table': () => ((y) => [y, y + 1])(new Date(Date.now() + 9 * 36e5 + 92 * 864e5).getUTCFullYear()).map((year) => [['male', '男性'], ['female', '女性']].map(([sex, name]) => {
    const c = (y) => `<td>${y}年<br><span class="small">${eraShort(y)}<br>${eto(y).animal}</span></td>`;
    const rows = yakuTable(year, sex).map((r) => `<tr><th>${r.kazoe}歳${r.big ? '<br><span class="small">大厄</span>' : ''}${r.optional ? '<br><span class="small">寺社による</span>' : ''}</th>${c(r.mae)}${c(r.hon)}${c(r.ato)}</tr>`).join('\n');
    return `<h3>${year}年（${eraShort(year)}）の${name}の厄年</h3><div class="table-wrap"><table><thead><tr><th>本厄の<br>数え年</th><th>前厄の人</th><th>本厄の人</th><th>後厄の人</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  }).join('\n')).join('\n'),
  'choju-table': () => [jstYear(), jstYear() + 1].map((year) => {
    const c = (y) => `<td>${y}年<br><span class="small">${eraShort(y)}</span></td>`;
    const rows = chojuTable(year).map((r) => `<tr><th>${r.name}<br><span class="small">${r.kazoe === r.man ? `${r.man}歳` : `数え${r.kazoe}歳・満${r.man}歳`}</span></th>${c(r.byKazoe)}${c(r.byMan)}</tr>`).join('\n');
    return `<h3>${year}年（${eraShort(year)}）に長寿祝いを迎える人</h3><div class="table-wrap"><table><thead><tr><th>お祝い</th><th>数え年で祝う<br>生まれ年</th><th>満年齢で祝う<br>生まれ年</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  }).join('\n'),
  'choju-why': () => `<ul>\n${CHOJU.map((c) => `<li><strong>${c.name}</strong>（${c.yomi}）：${c.why}</li>`).join('\n')}\n</ul>`,
  'nenshu-tedori-table': () => {
    const o = { pref: '東京都', age: 'under40' };
    const man = (n) => (Math.round(n / 1000) / 10).toLocaleString('ja-JP', { minimumFractionDigits: 1 });
    const rows = [150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 900, 1000, 1200, 1500, 2000].map((m) => {
      const income = m * 10000, r = calcNenshu({ ...o, income }), s = calcNenshu({ ...o, income, spouse: true });
      return `<tr><td>${m.toLocaleString('ja-JP')}</td><td>${man(r.tedori)}</td><td>${man(r.tedori / 12)}</td><td>${Math.round((r.tedori / income) * 100)}%</td><td>${man(s.tedori)}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>年収</th><th>手取り<br>（扶養なし）</th><th>12で<br>割ると</th><th>割合</th><th>手取り<br>（配偶者を扶養）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      '<p class="small">単位は万円。東京都の会社・39歳以下・賞与なし・協会けんぽの場合の目安。住民税を含みます。</p>';
  },
  'furusato-table': () => {
    const cols = [{}, { spouse: true }, { spouse: true, teen: 1 }, { spouse: true, student: 1 }];
    const rows = [300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 900, 1000, 1200, 1500, 2000].map((m) =>
      `<tr><td>${m.toLocaleString('ja-JP')}万円</td>${cols.map((c) => `<td>${furusatoLimit({ pref: '東京都', age: 'under40', income: m * 10000, ...c }).limit.toLocaleString('ja-JP')}</td>`).join('')}</tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>年収</th><th>独身・<br>共働き</th><th>配偶者を<br>扶養</th><th>配偶者＋<br>高校生1人</th><th>配偶者＋<br>大学生1人</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      '<p class="small">単位は円（1,000円未満切り捨て）。東京都の会社・39歳以下・賞与なし・協会けんぽで、ほかに控除がない場合の目安。高校生は16〜18歳、大学生は19〜22歳。</p>';
  },
  'nenshu-need-table': () => {
    const rows = [15, 18, 20, 23, 25, 28, 30, 35, 40, 45, 50, 60].map((m) => {
      const income = incomeForTedori(m * 120000, { pref: '東京都', age: 'under40' });
      return `<tr><td>${m}万円</td><td>${m * 12}万円</td><td>約${income / 10000}万円</td><td>約${(Math.round(income / 12000) / 10).toFixed(1)}万円</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>手取り<br>（月）</th><th>手取り<br>（年）</th><th>必要な年収</th><th>額面の月給</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      '<p class="small">東京都の会社・39歳以下・扶養なし・賞与なしの場合の目安。住民税も引いたあとの額です。</p>';
  },
  'loan-table': () => {
    const terms = [20, 25, 30, 35, 40];
    const rows = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4].map((r) =>
      `<tr><td>${r}%</td>${terms.map((t) => `<td>${annuity(1e7, r, t * 12).toLocaleString('ja-JP')}</td>`).join('')}</tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>金利</th>${terms.map((t) => `<th>${t}年</th>`).join('')}</tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      '<p class="small">単位は円。元利均等・ボーナス払いなし・全期間同じ金利の場合。1円未満は切り捨て。</p>';
  },
  'loan-method-table': () => {
    const y = (n) => `${n.toLocaleString('ja-JP')}円`, m = (n) => `約${Math.round(n / 10000).toLocaleString('ja-JP')}万円`;
    const rows = [1, 1.5, 2, 3].map((rate) => {
      const a = loan({ principal: 3e7, rate, months: 420 }), b = loan({ principal: 3e7, rate, months: 420, method: 'gankin' });
      return `<tr><td>${rate}%</td><td>毎月${y(a.monthly.first)}<br>利息${m(a.interest)}</td><td>1回目${y(b.monthly.first)}→最後${y(b.monthly.last)}<br>利息${m(b.interest)}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>金利</th><th>元利均等</th><th>元金均等</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'kuriage-rate-table': () => prepayTable('金利', [0.5, 1, 1.5, 2, 2.5, 3].map((rate) => [`${rate}%`, prepay({ principal: 2.5e7, rate, months: 300, amount: 1e6 })])),
  'kuriage-time-table': () => {
    const { years } = loan({ principal: 3e7, rate: 1.5, months: 420 });
    return prepayTable('返す時期', [1, 5, 10, 15, 20, 25, 30].map((y) => [`${y}年後`, prepay({ principal: years[y - 1].balance, rate: 1.5, months: 420 - y * 12, amount: 1e6 })]));
  },
  'denki-table': () => {
    const P = 31;
    const f = (x) => { const d = x < 1 ? 3 : x < 10 ? 1 : 0; return x.toLocaleString('ja-JP', { maximumFractionDigits: d }) + '円'; };
    const rows = [1, 5, 10, 50, 100, 300, 500, 700, 1000, 1200, 1500].map((w) => {
      const a = costByWatts({ watts: w, hoursPerDay: 1, daysPerMonth: 30, price: P });
      const b = costByWatts({ watts: w, hoursPerDay: 8, daysPerMonth: 30, price: P });
      const c = costByWatts({ watts: w, hoursPerDay: 24, daysPerMonth: 30, price: P });
      return `<tr><td>${w.toLocaleString('ja-JP')}W</td><td>${f(a.hour.yen)}</td><td>${f(a.month.yen)}</td><td>${f(b.month.yen)}</td><td>${f(c.month.yen)}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>消費電力</th><th>1時間</th><th>1日1時間×30日</th><th>1日8時間×30日</th><th>24時間×30日</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      `<p class="small">単価${P}円/kWhで計算し、1円未満は小数第3位まで、10円未満は小数第1位まで、10円以上は1円未満を四捨五入しています。</p>`;
  },
  'jo-table': () => {
    const f = (x) => x.toLocaleString('ja-JP', { maximumFractionDigits: 5 });
    const rows = Object.entries(JO_TYPES).map(([k, t]) => {
      const m = joM2(k), c = convertArea(1, 'tsubo');
      return `<tr><td>${t.name.replace(/（.*$/, '')}</td><td>${t.w ? `${t.w}cm × ${t.d}cm` : '（面積の基準のみ）'}</td><td>${f(m)}㎡</td><td>${f(Number((m * 6).toFixed(2)))}㎡</td><td>約${c.jo[k].toFixed(2)}畳</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>種類</th><th>畳1枚の寸法</th><th>1畳の面積</th><th>6畳の面積</th><th>1坪は何畳</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      '<p class="small">京間は関西・中国・四国・九州、中京間は東海・北陸など、江戸間は関東・東北・北海道など、団地間は集合住宅で多いといわれますが、地域と畳の種類は一対一ではありません。</p>';
  },
  'tsubo-table': () => {
    const f = (x, d = 2) => x.toLocaleString('ja-JP', { maximumFractionDigits: d });
    const rows = [1, 2, 3, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 80, 100].map((t) => {
      const c = convertArea(t, 'tsubo');
      return `<tr><td>${t}坪</td><td>${f(Number(c.m2.toFixed(2)))}㎡</td><td>${f(Number(c.jo.koukoku.toFixed(1)), 1)}畳</td><td>${f(Number(c.jo.edoma.toFixed(1)), 1)}畳</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>坪</th><th>㎡（小数点以下2桁）</th><th>畳（1.62㎡）</th><th>畳（江戸間）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'shaku-table': () => {
    const f = (m, d) => Number((m * 100).toFixed(d)).toLocaleString('ja-JP', { maximumFractionDigits: d });
    const list = [[0, 0, 1], [0, 1, 0], [0, 2, 0], [0, 3, 0], [0, 3, 5], [0, 4, 0], [0, 5, 0], [1, 0, 0], [1, 5, 0], [2, 0, 0], [3, 0, 0], [4, 0, 0], [5, 0, 0], [6, 0, 0], [8, 0, 0], [10, 0, 0]];
    const rows = list.map(([shaku, sun, bu]) => {
      const p = { shaku, sun, bu }, kane = fromShakkan(p), kuji = fromShakkan(p, true);
      const note = shaku === 6 ? '（1間）' : shaku === 10 ? '（1丈）' : shaku === 3 && !sun ? '（半間）' : '';
      return `<tr><td>${shakkanText(p)}${note}</td><td>${f(kane, shaku || sun ? 2 : 3)}cm</td><td>${f(kuji, shaku || sun ? 2 : 3)}cm</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>尺・寸・分</th><th>曲尺（建築・一般）</th><th>鯨尺（着物）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      '<p class="small">cmは小数点以下2桁（1分は3桁）に四捨五入しています。</p>';
  },
  'cm-shaku-table': () => {
    const rows = [50, 100, 120, 140, 150, 155, 160, 165, 170, 175, 180, 190, 200].map((cm) => {
      const m = cm / 100, a = toShakkan(m), b = toShakkan(m, { kujira: true });
      return `<tr><td>${cm}cm</td><td>${a.exact ? '' : '約'}${a.text}</td><td>${b.exact ? '' : '約'}${b.text.replace('（鯨尺）', '')}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>cm</th><th>曲尺</th><th>鯨尺</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      '<p class="small">分は小数第1位まで（四捨五入）。「約」がついているものは割り切れない値です。</p>';
  },
  'ken-table': () => {
    const f = (x) => Number(x.toFixed(1)).toLocaleString('ja-JP', { maximumFractionDigits: 1 });
    const rows = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10].map((k) =>
      `<tr><td>${k === 0.5 ? '半間' : `${k}間`}</td><td>${k * 6}尺</td><td>${f(convertLength(k, 'ken', 'cm'))}cm</td><td>${(k * 1820).toLocaleString('ja-JP')}mm</td></tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>間</th><th>尺</th><th>正確な値（1間＝6尺）</th><th>910mmモジュールの図面</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'waribiki-table': () => {
    const prices = [500, 980, 1000, 1500, 1980, 2980, 3000, 5000, 9800, 10000, 19800, 30000];
    const rates = [10, 15, 20, 30, 40, 50];
    const y = (n) => n.toLocaleString('ja-JP');
    const head = rates.map((r) => `<th>${r}%<br>${toBuai(r).text}引</th>`).join('');
    const rows = prices.map((p) => `<tr><td>${y(p)}</td>${rates.map((r) => `<td>${y(discount(p, r).after)}</td>`).join('')}</tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>もとの価格</th>${head}</tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'nenrei-year': () => String(nenreiYear()),
  'wareki-table': () => {
    const cur = nenreiYear();
    let rows = '';
    for (let y = Math.min(cur + 1, buildYear() + 1); y >= 1926; y--) {
      const w = erasOfYear(y).map((e) => e.label).join(' / ');
      const e = eto(y);
      const a = (n) => (n >= 0 ? `${n}歳` : '—');
      rows += `<tr><td>${y}年</td><td>${w}</td><td>${e.branch}（${e.animal}）</td><td>${a(cur - y - 1)}</td><td>${a(cur - y)}</td></tr>\n`;
    }
    return `<div class="table-wrap"><table><thead><tr><th>生まれ年<br>（西暦）</th><th>和暦</th><th>干支</th><th>${cur}年の<br>誕生日前</th><th>${cur}年の<br>誕生日後</th></tr></thead><tbody>\n${rows}</tbody></table></div>`;
  },
  'eto-now': () => {
    const cur = buildYear();
    const line = (y) => `<strong>${y}年（${erasOfYear(y)[0].label}）の干支は「${eto(y).kanshi}（${etoYomi(y)}）」</strong>、動物では${eto(y).animal}年`;
    return `<p>${line(cur)}です。${line(cur + 1)}です。</p>`;
  },
  'eto-table': () => {
    const last = buildYear() + 1;
    const rows = Array.from({ length: 12 }, (_, i) => {
      const e = eto(2020 + i);
      const newest = last - ((((last - 2020 - i) % 12) + 12) % 12);
      const years = Array.from({ length: 8 }, (_, k) => newest - (7 - k) * 12);
      return `<tr><th>${e.branch}<br><span class="small">${e.animal}</span></th><td>${years.map((y) => `${y}年`).join('、')}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap text"><table><thead><tr><th>十二支</th><th>生まれ年（西暦）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'gakunen-table': () => {
    const fy = fiscalYear(jstNow());
    const wa = (p) => toWareki(p.y, p.m, p.d).label;
    const rows = gradeTable(fy).map((g) =>
      `<tr><td>${g.label}</td><td>${g.from.y}年4月2日〜<br>${g.to.y}年4月1日</td><td>${wa(g.from)}〜<br>${wa(g.to)}</td></tr>`).join('\n');
    return `<p>${fy}年度（${fy}年4月〜${fy + 1}年3月）の学年と、生まれた日の範囲です。</p>` +
      `<div class="table-wrap"><table><thead><tr><th>学年</th><th>生まれた日（西暦）</th><th>和暦</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  // 次の春に入学・卒業する人の生まれた日（年末から春にかけて調べる人が多い）
  'nyugaku-table': () => {
    const year = fiscalYear(jstNow()) + 1;
    const wa = (p) => toWareki(p.y, p.m, p.d).label;
    const { entry, graduation } = entryGraduation(year);
    // スマホで折り返しすぎないように2列にし、和暦は西暦の下に小さく添える
    const table = (head, list) => `<div class="table-wrap"><table><thead><tr><th>${head}</th><th>生まれた日</th></tr></thead><tbody>\n${list.map((g) =>
      `<tr><td>${g.label}</td><td>${g.from.y}年4月2日〜<br>${g.to.y}年4月1日<br><span class="small">${wa(g.from)}〜<br>${wa(g.to)}</span></td></tr>`).join('\n')}\n</tbody></table></div>`;
    return `<h2 id="nyugaku">${year}年（${erasOfYear(year)[0].label}）春に入学・卒業する人の生まれ年</h2>\n` +
      `<h3>${year}年4月の入学</h3>\n${table('入学する学校', entry)}\n<h3>${year}年3月の卒業</h3>\n${table('卒業する学校', graduation)}`;
  },
  // 願書・出願書類に書く年（次の春に受験する人。浪人・留年がない場合）
  'shutsugan-table': () => {
    const year = fiscalYear(jstNow()) + 1;
    const d = (y, m) => { const w = toWareki(y, m, m === 4 ? 2 : 1); return `${y}年${m}月<br><span class="small">${w.era}${w.year === 1 ? '元' : w.year}年${m}月</span>`; };
    return shutsugan(year).map((x) => `<h3>${x.exam}（${year}年4月に入学）</h3>\n` +
      `<p>生まれた日が${x.from.y}年4月2日〜${x.to.y}年4月1日（${toWareki(x.from.y, 4, 2).label}〜${toWareki(x.to.y, 4, 1).label}）の人</p>\n` +
      `<div class="table-wrap"><table><thead><tr><th>学歴</th><th>年月</th></tr></thead><tbody>\n${x.rows.map((r) => `<tr><th>${r.name}<br>${r.what}</th><td>${d(r.year, r.month)}</td></tr>`).join('\n')}\n</tbody></table></div>`).join('\n');
  },
  'eigyobi-2027': () => {
    const count = (from, to, nenmatsu) => countBusinessDays(from, to, { nenmatsu }).business;
    const row = (label, from, to) => {
      const days = (to - from) / 864e5 + 1, a = count(from, to, false), b = count(from, to, true);
      return `<tr><th>${label}</th><td>${days}日</td><td>${a}日</td><td>${b}日</td></tr>`;
    };
    const months = Array.from({ length: 12 }, (_, i) => row(`${i + 1}月`, Date.UTC(2027, i, 1), Date.UTC(2027, i + 1, 0))).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>2027年</th><th>日数</th><th>土日祝が休み</th><th>年末年始も休み</th></tr></thead><tbody>\n${months}\n${row('1年', Date.UTC(2027, 0, 1), Date.UTC(2027, 11, 31))}\n</tbody></table></div>`;
  },
  'holiday-table': () => {
    const rows = Object.entries(HOLIDAYS).map(([iso, name]) => {
      const [y, m, d] = iso.split('-').map(Number);
      return `<tr><td>${y}年${m}月${d}日（${weekday(parseISODate(iso))}）</td><td>${name}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>日付</th><th>祝日・休日</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'pref-options': () => Object.keys(KENPO_RATES_R8).map((p) => `<option>${p}</option>`).join(''),
  'kenpo-rate-table': () => {
    const rows = Object.entries(KENPO_RATES_R8).map(([p, r]) =>
      `<tr><td>${p}</td><td>${pct(r)}</td><td>${pct(r + KAIGO_RATE)}</td></tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>都道府県</th><th>健康保険料率</th><th>40〜64歳（介護保険料を含む）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>` +
      `<p class="small">このほかに子ども・子育て支援金（全国一律${pct(SHIENKIN_RATE)}）がかかります。</p>`;
  },
  'shohizei-table': () => {
    const amounts = [100, 300, 500, 1000, 1500, 2000, 3000, 5000, 10000, 30000, 50000, 100000];
    const y = (n) => `${n.toLocaleString('ja-JP')}円`;
    // f は計算関数、k は表に出す側（税込価格 incl か 税抜価格 excl）
    const rows = (f, k) => amounts.map((a) => {
      const t = f(a, 10), e = f(a, 8);
      return `<tr><td>${y(a)}</td><td>${y(t[k])}（税 ${y(t.tax)}）</td><td>${y(e[k])}（税 ${y(e.tax)}）</td></tr>`;
    }).join('\n');
    return `<h3>税抜価格 → 税込価格</h3><div class="table-wrap"><table><thead><tr><th>税抜価格</th><th>10%の税込価格</th><th>8%の税込価格</th></tr></thead><tbody>\n${rows(fromExcluded, 'incl')}\n</tbody></table></div>` +
      `<h3>税込価格 → 税抜価格（消費税額は1円未満切り捨て）</h3><div class="table-wrap"><table><thead><tr><th>税込価格</th><th>10%の場合の税抜価格</th><th>8%の場合の税抜価格</th></tr></thead><tbody>\n${rows(fromIncluded, 'excl')}\n</tbody></table></div>`;
  },
  'shohizei-rate-options': () => RATES.map((r) => `<option value="${r.rate}">${r.label}</option>`).join(''),
  'shohizei-food-table': () => {
    const y = (n) => `${n.toLocaleString('ja-JP')}円`;
    const rows = [100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000, 30000, 50000].map((a) => {
      const c = compareFood(a, 'excl');
      return `<tr><td>${y(a)}</td><td>${y(c.at8.incl)}</td><td>${y(c.at1.incl)}</td><td>${y(c.diff)}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>税抜価格</th><th>8%の税込</th><th>1%の税込</th><th>差</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'minwage-options': () => Object.keys(MIN_WAGE_R8).map((p) => `<option>${p}</option>`).join(''),
  'minwage-table': () => {
    const y = (n) => `${Math.round(n).toLocaleString('ja-JP')}円`;
    const md = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}月${d}日`; };
    const rows = Object.entries(MIN_WAGE_R8).map(([p, [a, from, prev]]) =>
      `<tr><td>${p}</td><td>${y(a)}</td><td>${md(from)}</td><td>${y(prev)}</td><td>${y(a * 160)}</td></tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>都道府県</th><th>最低賃金（時間額）</th><th>発効日（2026年）</th><th>改定前</th><th>月160時間働いた場合</th></tr></thead><tbody>\n${rows}\n` +
      `<tr><td>全国加重平均</td><td>${y(MIN_WAGE_AVG_R8)}</td><td>—</td><td>1,121円</td><td>${y(MIN_WAGE_AVG_R8 * 160)}</td></tr>\n</tbody></table></div>`;
  },
  'zangyo-table': () => {
    const hours = [10, 20, 30, 45, 80];
    const rows = [18, 20, 22, 25, 28, 30, 35, 40, 45, 50].map((man) => {
      const wage = hourlyFromMonthly(man * 10000, 120, 8);
      return `<tr><th>${man}万円<br><span class="small">時給${wage.toLocaleString('ja-JP')}円</span></th>${hours.map((over) => `<td>${(zangyoPay({ wage, over }).total / 10000).toFixed(1)}</td>`).join('')}</tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>月給</th>${hours.map((h) => `<th>${h}時間</th>`).join('')}</tr></thead><tbody>\n${rows}\n</tbody></table></div><p class="small">残業代の単位は万円です（四捨五入）。</p>`;
  },
  'taishoku-kojo-table': () => `<div class="table-wrap"><table><thead><tr><th>勤続年数</th><th>退職所得控除額<br><span class="small">ここまでは税金0円</span></th></tr></thead><tbody>\n${[1, 3, 5, 10, 15, 20, 25, 30, 35, 38, 40, 43].map((n) =>
    `<tr><th>${n}年</th><td>${(taishokuKojo(n) / 10000).toLocaleString('ja-JP')}万円</td></tr>`).join('\n')}\n</tbody></table></div>`,
  'taishoku-table': () => {
    const years = [10, 20, 30, 38];
    const rows = [500, 1000, 1500, 2000, 2500, 3000].map((man) => `<tr><th>${man.toLocaleString('ja-JP')}万円</th>${years.map((y) => {
      const r = taishokuPlan({ amount: man * 10000, years: y });
      return `<td>${Math.round(r.tedori / 10000).toLocaleString('ja-JP')}万<br><span class="small">税${(r.tax / 10000).toFixed(r.tax ? 1 : 0)}万</span></td>`;
    }).join('')}</tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>退職金</th>${years.map((y) => `<th>勤続<br>${y}年</th>`).join('')}</tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'shitsugyo-daily-table': () => {
    const bands = ['u30', 'u45', 'u60', 'u65'];
    const rows = [15, 20, 25, 30, 35, 40, 50].map((man) => `<tr><th>${man}万円</th>${bands.map((b) => `<td>${benefitDaily(wageDaily(man * 10000), b).toLocaleString('ja-JP')}円</td>`).join('')}</tr>`).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>月給</th>${bands.map((b) => `<th>${AGE_BANDS[b].label}</th>`).join('')}</tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'shitsugyo-general-table': () => `<div class="table-wrap"><table><thead><tr><th>加入期間</th><th>給付日数（65歳未満）</th></tr></thead><tbody>\n${['1年以上10年未満', '10年以上20年未満', '20年以上'].map((l, i) =>
    `<tr><th>${l}</th><td>${GENERAL_DAYS[i + 2]}日</td></tr>`).join('\n')}\n</tbody></table></div>`,
  'shitsugyo-tokutei-table': () => `<div class="table-wrap"><table><thead><tr><th>年齢＼加入期間</th>${['1年<br>未満', '1〜5年', '5〜10年', '10〜20年', '20年<br>以上'].map((l) => `<th>${l}</th>`).join('')}</tr></thead><tbody>\n${TOKUTEI_DAYS.map((r) =>
    `<tr><th>${r.label}</th>${r.days.map((d) => `<td>${d ?? '―'}${d ? '日' : ''}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`,
  'yukyu-full-table': () => `<div class="table-wrap"><table><thead><tr><th>継続勤務</th><th>付与日数</th></tr></thead><tbody>\n${YUKYU_SERVICE.map((s, i) => `<tr><th>${s}</th><td>${YUKYU_TYPES.full.days[i]}日</td></tr>`).join('\n')}\n</tbody></table></div>`,
  'yukyu-part-table': () => `<div class="table-wrap"><table><thead><tr><th>継続勤務</th>${['d4', 'd3', 'd2', 'd1'].map((k) => `<th>週${YUKYU_TYPES[k].week}<br><span class="small">年${YUKYU_TYPES[k].year.replace('〜', '〜<wbr>')}</span></th>`).join('')}</tr></thead><tbody>\n${YUKYU_SERVICE.map((s, i) => `<tr><th>${s.replace('年', '年<wbr>')}</th>${['d4', 'd3', 'd2', 'd1'].map((k) => `<td>${YUKYU_TYPES[k].days[i]}日</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`,
  'ikuji-table': () => `<div class="table-wrap"><table><thead><tr><th>月給</th><th>180日まで<br>67%</th><th>181日目<br>から50%</th><th>13%上乗せ<br>（28日分）</th></tr></thead><tbody>\n${[15, 18, 20, 22, 25, 28, 30, 35, 40, 45, 50, 60].map((man) => {
    const d = ikujiDaily(man * 10000);
    const y = (rate, days) => `${ikujiAmount(d, days, rate).toLocaleString('ja-JP')}円`;
    return `<tr><th>${man}万円</th><td>${y(67, 30)}</td><td>${y(50, 30)}</td><td>${y(13, 28)}</td></tr>`;
  }).join('\n')}\n</tbody></table></div>`,
  'shobyo-table': () => `<div class="table-wrap"><table><thead><tr><th>月給</th><th>標準報酬<br>月額</th><th>1日あたり</th><th>30日分</th></tr></thead><tbody>\n${[15, 18, 20, 22, 25, 28, 30, 35, 40, 45, 50, 60].map((man) => {
    const { standard } = kenpoGrade(man * 10000);
    const d = shobyoDaily(standard);
    return `<tr><th>${man}万円</th><td>${standard / 10000}万円</td><td>${d.toLocaleString('ja-JP')}円</td><td>${(d * 30).toLocaleString('ja-JP')}円</td></tr>`;
  }).join('\n')}\n</tbody></table></div>`,
  'romaji-table': romajiTable,
  'shotokuzei-nenshu': () => {
    const rows = [200, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500].map((m) => {
      const tax = (o) => calcNenshu({ income: m * 10000, pref: '東京都', age: 'under40', ...o }).tax.toLocaleString('ja-JP');
      return `<tr><th>${m.toLocaleString('ja-JP')}万円</th><td>${tax({})}円</td><td>${tax({ spouse: true })}円</td><td>${tax({ spouse: true, teen: 1 })}円</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>年収</th><th>独身</th><th>配偶者あり</th><th>配偶者と<br>高校生</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'iryohi-table': () => {
    const incomes = [200, 300, 500, 700, 1000];
    const rows = [15, 20, 30, 50, 100].map((man) => `<tr><th>${man}万円</th>${incomes.map((inc) => {
      const n = calcNenshu({ income: inc * 10000, pref: '東京都', age: 'under40' });
      const d = iryohiKojo({ paid: man * 10000, shotoku: n.shotoku }).deduction;
      return `<td>${genzei({ kazei: n.kazei, juminKazei: n.jumin.kazei ?? 0, deduction: d }).total.toLocaleString('ja-JP')}</td>`;
    }).join('')}</tr>`);
    return `<div class="table-wrap"><table><thead><tr><th>医療費</th>${incomes.map((i) => `<th>年収<br>${i.toLocaleString('ja-JP')}万</th>`).join('')}</tr></thead><tbody>\n${rows.join('\n')}\n</tbody></table></div>`;
  },
  'kogaku-classes': () => {
    const f = (n) => n.toLocaleString('ja-JP');
    return `<div class="table-wrap"><table><thead><tr><th>区分</th><th>1か月の限度額</th><th>多数回該当</th><th>年間の上限</th></tr></thead><tbody>\n${Object.values(CLASSES).map((c) => {
      const v = c.new;
      const cap = v.over ? `${f(v.base)}円＋（総医療費−${f(v.over)}円）×1%` : `${f(v.base)}円`;
      return `<tr><th>${c.name}<br><span class="small"${c.nenshu ? ' style="white-space:nowrap"' : ''}>${c.nenshu ? `月給${c.income.replace('標準報酬月額', '').replace('万円', '万')}<br>年収の目安<br>${c.nenshu.replaceAll('約', '').replace('万円', '万')}` : c.income}</span></th><td>${cap}</td><td>${f(v.many)}円</td><td>${v.annual / 10000}万円</td></tr>`;
    }).join('\n')}\n</tbody></table></div>`;
  },
  'kogaku-table': () => `<div class="table-wrap"><table><thead><tr><th>総医療費</th><th>3割</th>${Object.values(CLASSES).map((c) => `<th>${c.name}</th>`).join('')}</tr></thead><tbody>\n${[10, 30, 50, 100, 200, 300].map((man) => {
    const r = Object.keys(CLASSES).map((cls) => kogaku({ total: man * 10000, cls }));
    const m = (n) => `${(Math.round(n / 1000) / 10).toFixed(1)}`;
    return `<tr><th>${man}万円</th><td>${m(r[0].paid)}</td>${r.map((x) => `<td>${m(x.burden)}</td>`).join('')}</tr>`;
  }).join('\n')}\n</tbody></table></div>`,
  'sankyu-table': () => {
    const md = (t) => { const d = new Date(t); return `${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
    // 今月から15か月分の「1日が予定日」の行を出す。
    const now = new Date(jstNow());
    const rows = Array.from({ length: 15 }, (_, i) => {
      const due = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1);
      const r = sankyuPlan({ due });
      const m = sankyuPlan({ due, multiple: true });
      return `<tr><th>${md(due)}</th><td>${md(r.preStart)}</td><td>${md(m.preStart)}</td><td>${md(r.postEnd)}</td></tr>`;
    });
    return `<div class="table-wrap"><table><thead><tr><th>出産予定日</th><th>産前休業<br>開始</th><th>双子の<br>場合</th><th>産後休業<br>終了</th></tr></thead><tbody>\n${rows.join('\n')}\n</tbody></table></div>`;
  },
  'jikyu-table': () => {
    const h = workHours(8, 20, 'month');
    const y = (n) => `${Math.round(n).toLocaleString('ja-JP')}`;
    const rows = [1000, 1050, 1100, 1150, 1200, 1250, 1300, 1350, 1400, 1450, 1500, 1600, 1700, 1800, 2000, 2500, 3000].map((w) => {
      const r = convertPay('hourly', w, h);
      return `<tr><td>${y(w)}</td><td>${y(r.daily)}</td><td>${y(r.monthly)}</td><td>${y(r.annual)}</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>時給</th><th>日給<br>（8時間）</th><th>月給<br>（160時間）</th><th>年収<br>（賞与なし）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div><p class="small">単位は円です。</p>`;
  },
  'nenshu-table': () => {
    const h = workHours(8, 20, 'month');
    const y = (n) => `${Math.round(n).toLocaleString('ja-JP')}円`;
    const rows = [200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000].map((man) => {
      const a = convertPay('annual', man * 10000, h), b = convertPay('annual', man * 10000, h, (man * 10000) / 16 * 4);
      return `<tr><td>${man}万円</td><td>${y(a.monthly)}（時給 ${y(Math.floor(a.hourly))}）</td><td>${y(b.monthly)}（時給 ${y(Math.floor(b.hourly))}）</td></tr>`;
    }).join('\n');
    return `<div class="table-wrap"><table><thead><tr><th>年収（額面）</th><th>賞与なし（12等分）</th><th>賞与あり（月給4か月分）</th></tr></thead><tbody>\n${rows}\n</tbody></table></div>`;
  },
  'bmi-class-table': () => `<div class="table-wrap"><table><thead><tr><th>BMI</th><th>判定</th></tr></thead><tbody>\n${BMI_CLASSES.map((c) => `<tr><td>${c.range}</td><td>${c.name}</td></tr>`).join('\n')}\n</tbody></table></div>`,
  'bmi-target-table': () => `<div class="table-wrap"><table><thead><tr><th>年齢</th><th>目標とするBMI</th></tr></thead><tbody>\n${Object.values(BMI_TARGETS).map((t) => `<tr><td>${t.label}</td><td>${t.text}</td></tr>`).join('\n')}\n</tbody></table></div>`,
  'bmi-weight-table': () => {
    const range = (cm, from10) => { const r = weightRange(cm, from10); return `${r.min.toFixed(1)}〜${r.max.toFixed(1)}`; };
    const rows = [];
    for (let cm = 140; cm <= 190; cm += 2) rows.push(cm);
    for (const cm of [145, 155, 165, 175, 185]) rows.push(cm);
    return `<div class="table-wrap"><table><thead><tr><th>身長</th><th>BMI 22<br>（標準体重）</th><th>普通体重<br>（18.5〜25未満）</th><th>65歳以上の目標<br>（21.5〜24.9）</th></tr></thead><tbody>\n${rows.sort((a, b) => a - b).map((cm) =>
      `<tr><th>${cm}cm</th><td>${weightForBmi(cm, 22).toFixed(1)}kg</td><td>${range(cm, 185)}kg</td><td>${range(cm, 215)}kg</td></tr>`).join('\n')}\n</tbody></table></div>`;
  },
  'taisha-eer-male': () => eerTable('male'),
  'taisha-eer-female': () => eerTable('female'),
  'taisha-bmr-table': () => `<div class="table-wrap"><table><thead><tr><th>年齢</th><th>男性<br>基準値<br><span class="small">kcal/kg/日</span></th><th>男性の<br>基礎代謝量<br><span class="small">参照体重</span></th><th>女性<br>基準値<br><span class="small">kcal/kg/日</span></th><th>女性の<br>基礎代謝量<br><span class="small">参照体重</span></th></tr></thead><tbody>\n${AGE_GROUPS.map((g) => {
    const cell = ({ ref: [a, w] }) => `<td>${a.toFixed(1)}</td><td>${(Math.round((a * w) / 10) * 10).toLocaleString('ja-JP')}<br><span class="small">${w.toFixed(1)}kg</span></td>`;
    return `<tr><th>${g.label.replace('歳', '歳<wbr>')}</th>${cell(g.male)}${cell(g.female)}</tr>`;
  }).join('\n')}\n</tbody></table></div>`,
  'hokenryokojo-table': () => `<div class="table-wrap"><table><thead><tr><th>払った額</th><th>新<br>所得税</th><th>新<br>住民税</th><th>旧<br>所得税</th><th>旧<br>住民税</th></tr></thead><tbody>\n${[12000, 20000, 30000, 40000, 50000, 60000, 70000, 80000, 100000, 120000].map((v) => {
    const a = seimeiKubun({ general: v }).general, b = seimeiKubun({ oldGeneral: v }).general;
    return `<tr><th>${v / 10000}万円</th>${[...a, ...b].map((x) => `<td>${x.toLocaleString('ja-JP')}</td>`).join('')}</tr>`;
  }).join('\n')}\n</tbody></table></div>`,
  'zasson-table': () => `<div class="table-wrap"><table><thead><tr><th>損害</th>${[200, 350, 500, 700].map((i) => `<th>所得<br>${i}万円</th>`).join('')}</tr></thead><tbody>\n${[500000, 1000000, 2000000, 3000000, 5000000].map((l) => `<tr><th>${l / 10000}万円</th>${[2000000, 3500000, 5000000, 7000000].map((income) => `<td>${zassonKojo({ loss: l, income }).kojo / 10000}万円</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`,
  'kazokukojo-list': () => `<div class="table-wrap text"><table><thead><tr><th>控除</th><th>所得税</th><th>住民税</th></tr></thead><tbody>\n${[['ひとり親控除', SINGLE.mother], ['寡婦控除', SINGLE.kafu], ['障害者控除', SHOGAI.normal], ['特別障害者', SHOGAI.special], ['特別障害者<br><span class="small">同居の家族</span>', SHOGAI.together], ['配偶者控除<br><span class="small">70歳以上</span>', [480000, 380000]], ['配偶者控除<br><span class="small">70歳未満</span>', [380000, 330000]], ['扶養 16〜18歳', FUYO.general], ['扶養 19〜22歳', FUYO.student], ['扶養 23〜69歳', FUYO.general], ['扶養 70歳以上', FUYO.elder], ['扶養 70歳以上<br><span class="small">同居の親・祖父母</span>', FUYO.elderHome]].map(([n, k]) => `<tr><th>${n}</th><td>${k[0] / 10000}万円</td><td>${k[1] / 10000}万円</td></tr>`).join('\n')}\n</tbody></table></div>`,
  'kinrogakusei-table': () => `<div class="table-wrap"><table><thead><tr><th>年収</th><th>控除あり</th><th>控除なし</th></tr></thead><tbody>\n${[119, 130, 140, 150, 163, 170].map((m) => { const r = kinrogakusei({ pay: m * 10000, age: 20 }); return `<tr><th>${m}万円</th><td>${r.ok ? `${r.with.jumin.toLocaleString('ja-JP')}円` : '使えない'}</td><td>${r.without.jumin.toLocaleString('ja-JP')}円</td></tr>`; }).join('\n')}\n</tbody></table></div>`,
  'kazokukojo-table': () => `<div class="table-wrap"><table><thead><tr><th>年収</th>${[300, 400, 600].map((i) => `<th>${i}万</th>`).join('')}</tr></thead><tbody>\n${[['ひとり親（母）', { child: 1, single: 'mother' }], ['寡婦', { single: 'kafu' }], ['本人が障害者', { self: 'normal' }], ['本人が特別障害者', { self: 'special' }], ['配偶者', { spouse: 'young' }], ['子16〜18歳', { teen: 1 }], ['子19〜22歳', { student: 1 }], ['同居の親70歳〜', { elderHome: 1 }], ['別居の親70歳〜', { elder: 1 }]].map(([n, o]) => `<tr><th>${n}</th>${[3e6, 4e6, 6e6].map((income) => `<td>${kazokukojo({ income, ...o }).saved.toLocaleString('ja-JP')}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`,
  'shisetsu-table': () => { const T = ROOM.tokuyo, R = ROOM.roken; return `<div class="table-wrap"><table><thead><tr><td></td><th>標準</th><th>2</th><th>3①</th><th>3②</th></tr></thead><tbody>\n${[['食費', FOOD.stay, FOOD.short], ['ユニット<br>個室', T.unit], ['ユニット<br>多床室', T.semi], ['個室<br>特養', T.koshitsu], ['個室<br>老健など', R.koshitsu], ['多床室<br>特養', T.tasho], ['多床室<br>老健・室料あり', R.tashoPay], ['多床室<br>老健・室料なし', R.tasho]].map(([n, v, sh]) => `<tr><th>${n.replace(/<br>(.*)/, '<br><span class="small">$1</span>')}</th>${[0, 2, 3, 4].map((i) => `<td>${v[i].toLocaleString('ja-JP')}${sh && sh[i] !== v[i] ? `<br><span class="small">(${sh[i].toLocaleString('ja-JP')})</span>` : ''}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`; },
  'shisetsu-month': () => { const T = ROOM.tokuyo, c = [T.unit, T.koshitsu, T.tasho]; return `<div class="table-wrap"><table><thead><tr><th>段階</th><th>ユニット<br>型個室</th><th>従来型<br>個室</th><th>多床室</th></tr></thead><tbody>\n${[['標準', 0], ['1', 1], ['2', 2], ['3①', 3], ['3②', 4]].map(([n, k]) => `<tr><th>${n}</th>${c.map((v) => `<td>${((v[k] + FOOD.stay[k]) * 30).toLocaleString('ja-JP')}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`; },
  'build-year': () => String(buildYear()),
  'build-fy': () => String(fiscalYear(jstNow())),
};

// 2つのファイルで名前が重なると、別のページの表が出てしまうため、ビルドを止める。
const dup = Object.keys(kurashiGenerators).filter((k) => k in mainGenerators);
if (dup.length) throw new Error(`generator の名前が重複しています: ${dup.join(', ')}`);
const sekkiDay = (t) => { const d = new Date(t); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}）`; };
/** 二十四節気の2027年の表と、あいさつ状の時期。年を進めるときは scripts/yotei.mjs を見る。 */
const sekkiTable = () => `<div class="table-wrap text"><table><thead><tr><th>節気</th><th>2027年</th><th>意味</th></tr></thead><tbody>${sekkiList(2027).map((s) => `<tr><th>${s.name}<br><span class="small">${s.yomi}</span></th><td>${sekkiDay(s.at)}</td><td>${s.note}</td></tr>`).join('')}</tbody></table></div>`;
const sekkiAisatsu = () => `<div class="table-wrap text"><table><thead><tr><th>あいさつ状</th><th>2027年の時期の目安</th></tr></thead><tbody>${greetings(2027).map((g) => `<tr><th>${g.name}</th><td>${sekkiDay(g.from)}〜${sekkiDay(g.to)}</td></tr>`).join('')}</tbody></table></div>`;

/** 2028年の初日の出と、2027年の月ごとの日の出・日の入り。年を進めるときは scripts/yotei.mjs を見る。 */
const hinodeGantan = () => `<div class="table-wrap text"><table><thead><tr><th>地点</th><th>初日の出</th><th>元日の日の入り</th></tr></thead><tbody>${PLACES.map(([pref, city, lat, lon]) => { const x = sunTimes(Date.UTC(2028, 0, 1), lat, lon); return `<tr><th>${pref}<br><span class="small">${city}</span></th><td>${hm(x.rise)}</td><td>${hm(x.set)}</td></tr>`; }).join('')}</tbody></table></div>`;
const HINODE_CITIES = ['札幌', '東京', '大阪', '那覇'];
const hinodeTsuki = () => `<div class="table-wrap"><table><thead><tr><th>2027年</th>${HINODE_CITIES.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: 12 }, (_, m) => `<tr><th>${m + 1}月1日</th>${HINODE_CITIES.map((c) => { const [, , lat, lon] = PLACES.find((v) => v[1] === c), x = sunTimes(Date.UTC(2027, m, 1), lat, lon); return `<td>${hm(x.rise)}<br>${hm(x.set)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;

/** 春分・夏至・秋分・冬至（2027年）の昼の長さと南中の高さ。 */
const hinodeKisetsu = () => {
  const cities = ['札幌', '東京', '那覇'];
  const days = sekkiList(2027).filter((s) => ['春分', '夏至', '秋分', '冬至'].includes(s.name));
  return `<div class="table-wrap"><table><thead><tr><th>2027年</th>${cities.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${days.map((d) => `<tr><th>${d.name}<br><span class="small">${new Date(d.at).getUTCMonth() + 1}/${new Date(d.at).getUTCDate()}</span></th>${cities.map((c) => { const [, , lat, lon] = PLACES.find((v) => v[1] === c), x = sunTimes(d.at, lat, lon), m = minutes(x.rise, x.set); return `<td>${Math.floor(m / 60)}時間${m % 60}分<br><span class="small">${x.noonAlt.toFixed(1)}度</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
};

/** 2027年の各月が、年の何日目にあたるか。 */
const daysYearday = () => {
  const rows = Array.from({ length: 12 }, (_, i) => {
    const a = yearDay(Date.UTC(2027, i, 1)), b = yearDay(Date.UTC(2027, i + 1, 0));
    return `<tr><th>${i + 1}月</th><td>${a.n}日目</td><td>${b.n}日目</td><td>${b.left}日</td></tr>`;
  });
  return `<div class="table-wrap"><table><thead><tr><th>2027年</th><th>1日は</th><th>末日は</th><th>末日の後の残り</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
};

// 児童手当の2027年の振込日。日にちは市区町村で違うので、10日・12日・15日を並べる（休みの日は直前の営業日）。
const jido2027 = () => {
  const md = (t) => `${new Date(t).getUTCMonth() + 1}月${new Date(t).getUTCDate()}日（${weekday(t)}）`;
  const rows = [2, 4, 6, 8, 10, 12].map((m) => `<tr><th>${m}月<br><span class="small">${m === 2 ? '12・1' : `${m - 2}・${m - 1}`}月分</span></th>${[10, 12, 15].map((d) => `<td>${md(payday(2027, m, d).date)}</td>`).join('')}</tr>`);
  return `<div class="table-wrap text"><table><thead><tr><th>振込の月</th><th>10日の市区町村</th><th>12日の市区町村</th><th>15日の市区町村</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
};

// 児童扶養手当（奇数月）と特別児童扶養手当（4・8・11月）の2027年の振込日。休みの日は直前の営業日。
const teate2027 = (months, days) => () => {
  const md = (t) => `${new Date(t).getUTCMonth() + 1}月${new Date(t).getUTCDate()}日（${weekday(t)}）`;
  const rows = months.map(([m, span]) => `<tr><th>${m}月<br><span class="small">${span}分</span></th>${days.map(([d]) => `<td>${md(payday(2027, m, d).date)}</td>`).join('')}</tr>`);
  return `<div class="table-wrap text"><table><thead><tr><th>振込の月</th>${days.map(([, name]) => `<th>${name}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
};
const jifu2027 = teate2027([[1, '11・12月'], [3, '1・2月'], [5, '3・4月'], [7, '5・6月'], [9, '7・8月'], [11, '9・10月']], [[11, '11日（西宮市など）'], [10, '10日（中野区）']]);
const tokuji2027 = teate2027([[4, '12〜3月'], [8, '4〜7月'], [11, '8〜11月']], [[11, '振込日']]);

// 年金生活者支援給付金の2027年の振込日。年金と同じ偶数月の15日（休みの日は直前の営業日）。
const shien2027 = () => {
  const rows = NENKIN_MONTHS.map((m) => {
    const p = nenkinPayment(2027, m), d = new Date(p.date);
    return `<tr><th>${m}月<br><span class="small">${p.covers.join('・')}月分</span></th><td>${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${weekday(p.date)}）</td></tr>`;
  });
  return `<div class="table-wrap text"><table><thead><tr><th>振込の月</th><th>振込日</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
};

export const generators = {
  'shien-2027': shien2027,
  'jifu-2027': jifu2027,
  'tokuji-2027': tokuji2027,
  'jido-2027': jido2027,
  'days-yearday': daysYearday,
  'hinode-kisetsu': hinodeKisetsu,
  'hinode-gantan': hinodeGantan,
  'hinode-tsuki': hinodeTsuki,
  'sekki-table': sekkiTable,
  'sekki-aisatsu': sekkiAisatsu, ...mainGenerators, ...kurashiGenerators };
