// 退職金（退職手当）にかかる所得税・住民税と手取り。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）:
// - 国税庁 No.1420「退職金を受け取ったとき」、No.2732「退職手当等に対する源泉徴収」（令和8年4月1日現在法令等）
// - 国税庁 No.2737（特定役員退職手当等）、No.2740（短期退職手当等）、No.2260（所得税の税率）
// - 住民税: 市町村民税6%・道府県民税4%、それぞれ100円未満切り捨て（総務省・自治体の案内を検索で確認）
// 同じ年の2か所は合算して計算する（No.2735）。勤続5年以下の退職金が混じる場合は No.2741。控除が余ったときの移し替えは、
// 国税庁「令和8年版 源泉徴収のあらまし」退職所得の章（所令71の2）で確認。
// 前の年までに受けた退職金・一時金は、2回分まで控除の調整を計算する
//（No.2732「退職所得控除額の計算」の重複期間の定め。2回分の重なりは、同じ時期を二重に数えずに通して数える）。

export const MAX_AMOUNT = 300000000;

/** 勤続年数。1年に満たない端数は1年に切り上げる。 */
export function serviceYears(years, months = 0) {
  if (!Number.isInteger(years) || years < 0 || years > 60) throw new Error('勤続年数は0〜60年の整数で入れてください');
  if (!Number.isInteger(months) || months < 0 || months > 11) throw new Error('勤続の月数は0〜11か月で入れてください');
  if (years === 0 && months === 0) throw new Error('勤続期間を入れてください');
  return years + (months > 0 ? 1 : 0);
}

/** 退職所得控除額。n は切り上げ後の勤続年数。disability は障害者になったことが直接の原因の退職。 */
export function taishokuKojo(n, disability = false) {
  const base = n <= 20 ? Math.max(400000 * n, 800000) : 8000000 + 700000 * (n - 20);
  return base + (disability ? 1000000 : 0);
}

// ---- 前に受け取った退職金との重複（控除の調整） ----

const DAY = 86400000;

/** 'YYYY-MM-DD' を UTC のミリ秒にする。ない日付は null。 */
function parseDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ''));
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t : null;
}

/** 開始日から数えて n 年の期間の最後の日（応当日の前日。2月29日始まりで応当日がない年は2月28日）。 */
function periodEnd(start, n) {
  const d = new Date(start);
  return Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate()) - DAY;
}

/** 開始日から終了日まで（両方を含む）の、まるまる数えられる年数。 */
function fullYears(start, end) {
  let n = 0;
  while (periodEnd(start, n + 1) <= end) n++;
  return n;
}

function period(start, end, label) {
  const s = parseDay(start), e = parseDay(end);
  if (s === null || e === null) throw new Error(`${label}の開始日と終了日を入れてください`);
  if (s < Date.UTC(1950, 0, 1) || e > Date.UTC(2100, 11, 31)) throw new Error(`${label}の日付は1950〜2100年で入れてください`);
  if (e < s) throw new Error(`${label}の終了日が開始日より前になっています`);
  return { s, e };
}

/** 期間から勤続年数を出す（1年未満の端数は1年に切り上げる）。 */
export function yearsOfPeriod(start, end, label = '勤続期間') {
  const { s, e } = period(start, end, label);
  const full = fullYears(s, e);
  const n = periodEnd(s, full) === e ? full : full + 1;
  if (n > 60) throw new Error(`${label}が60年を超えています。日付を確認してください`);
  return n;
}

/** 何年前まで調整の対象になるか。kind は今回、prevKind は前回（'company' 会社の退職金、'dc' 確定拠出年金の一時金）。 */
export function lookbackYears(kind, prevKind, prevYear) {
  if (kind === 'dc') return 19;
  return prevKind === 'dc' && prevYear >= 2026 ? 9 : 4;
}

/** 勤続年数分の控除額（80万円の下限を当てる前）。重複期間の分を引くのに使う。 */
const kojoByYears = (n) => (n <= 20 ? 400000 * n : 8000000 + 700000 * (n - 20));

/**
 * 控除の調整。
 * @param {object} p
 * @param {'company'|'dc'} p.kind 今回受け取るもの
 * @param {number} p.year 今回受け取る年
 * @param {string} p.start 今回の勤続（加入）期間の開始日 'YYYY-MM-DD'
 * @param {string} p.end 同じく終了日
 * @param {{kind:'company'|'dc', year:number, start:string, end:string, amount:number}} p.prev 前に受け取ったもの
 * @param {object} [p.prev2] 前に受け取ったものがもう1つあるとき（prev と同じ形）
 * @returns prev2 があるときは、items（1つずつの within・applies・deemed）と near も返す。
 */
export function choufuku({ kind, year, start, end, prev, prev2 }) {
  const list = prev2 ? [prev, prev2] : [prev];
  for (const k of [kind, ...list.map((p) => p?.kind)]) if (k !== 'company' && k !== 'dc') throw new Error('受け取るものの種類を選んでください');
  const checkYear = (y, name) => { if (!(Number.isInteger(y) && y >= 1970 && y <= 2100)) throw new Error(`${name}を西暦4桁で入れてください`); };
  checkYear(year, '今回受け取る年');
  const head = (i) => (i ? '2つ目の' : '');
  list.forEach((p, i) => {
    checkYear(p.year, `${head(i)}前に受け取った年`);
    if (p.year > year) throw new Error(`${head(i)}前に受け取った年が、今回より後になっています`);
    if (p.year === year) throw new Error('同じ年に受け取る分は合算して計算するため、このツールでは計算できません');
    if (!(Number.isInteger(p.amount) && p.amount > 0 && p.amount <= MAX_AMOUNT)) throw new Error(`${head(i)}前に受け取った額を入れてください（3億円まで）`);
  });
  const now = period(start, end, '今回の期間');
  const olds = list.map((p, i) => period(p.start, p.end, `${head(i)}前の期間`));
  // 2026年以後に受けた一時金が前年以前9年内にあると、2026年以後に受けたほかの退職金も9年内が対象になる（No.2732 ロ）。
  const recentDc = list.some((p) => p.kind === 'dc' && p.year >= 2026 && year - p.year <= 9);
  const items = list.map((p, i) => {
    const within = kind === 'dc' ? 19 : recentDc && p.year >= 2026 ? 9 : lookbackYears(kind, p.kind, p.year);
    return { within, applies: year - p.year <= within, deemed: null, old: olds[i], p };
  });
  const used = items.filter((t) => t.applies);
  if (used.length === 2 && list[0].year === list[1].year) throw new Error('前の2つを同じ年に受け取っている場合は、合算して考える必要があるため、このツールでは計算できません');
  const overlaps = [];
  for (const t of used) {
    const { p, old } = t;
    // 前の退職金が、その勤続年数の控除額より少なかったときは、金額に見合う年数だけ使ったものとみなす。
    let oldEnd = old.e;
    if (p.amount < kojoByYears(yearsOfPeriod(p.start, p.end, '前の期間'))) {
      t.deemed = p.amount <= 8000000 ? Math.floor(p.amount / 400000) : Math.floor((p.amount - 8000000) / 700000) + 20;
      oldEnd = Math.min(oldEnd, periodEnd(old.s, t.deemed));
    }
    const s = Math.max(now.s, old.s), e = Math.min(now.e, oldEnd);
    if (e >= s) overlaps.push({ s, e });
  }
  // 2回分の重なりは、同じ時期を二重に数えない
  const merged = mergePeriods(overlaps);
  let years = 0, near = false;
  if (merged.length === 1) years = fullYears(merged[0].s, merged[0].e);
  else if (merged.length > 1) {
    const { months, days } = monthsAndDays(merged);
    const count = (perMonth) => Math.floor((months + Math.floor(days / perMonth)) / 12);
    years = count(31);
    near = count(28) !== years;
  }
  const first = items[0];
  const result = { within: first.within, applies: used.length > 0, years, deduct: kojoByYears(years), deemed: first.deemed };
  if (!prev2) return result;
  return { ...result, near, items: items.map(({ within, applies, deemed }) => ({ within, applies, deemed })) };
}

/** 重なる期間・続いている期間をまとめる。 */
function mergePeriods(periods) {
  const merged = [];
  for (const { s, e } of [...periods].sort((a, b) => a.s - b.s)) {
    const last = merged.at(-1);
    if (last && s <= last.e + DAY) last.e = Math.max(last.e, e);
    else merged.push({ s, e });
  }
  return merged;
}

/** 離れた期間の長さを、まるまるの月数と残りの日数に分けて足す。 */
function monthsAndDays(merged) {
  let months = 0, days = 0;
  for (const { s, e } of merged) {
    const d = new Date(s);
    const after = (m) => {
      const y = d.getUTCFullYear(), mo = d.getUTCMonth() + m;
      // 応当日がない月は、その月の末日の翌日を区切りにする
      return Math.min(Date.UTC(y, mo, d.getUTCDate()), Date.UTC(y, mo + 1, 1));
    };
    let m = 0;
    while (after(m + 1) - DAY <= e) m++;
    months += m; days += Math.round((e - after(m)) / DAY) + 1;
  }
  return { months, days };
}

// ---- 同じ年に2か所から受け取る場合（No.2735） ----

/**
 * 期間の重なりをならした勤続年数（1年未満は切り上げ）。重ならない期間は足し合わせる。
 * 期間が離れているときの日数の端数は31日を1か月として数え、結果が数え方で変わる場合は near を true にする。
 */
export function combinedYears(periods) {
  const { months, days } = monthsAndDays(mergePeriods(periods.map((p, i) => period(p.start, p.end, `${i + 1}か所目の期間`))));
  const years = (perMonth) => Math.ceil((months + Math.ceil(days / perMonth)) / 12);
  const n = years(31);
  if (n > 60) throw new Error('勤続期間が60年を超えています。日付を確認してください');
  return { n, near: years(28) !== n };
}

const floor1000 = (x) => Math.floor(x / 1000) * 1000;

/** 課税退職所得金額（1,000円未満切り捨て）と区分。 */
export function kazeiTaishoku(amount, n, kojo, officer = false) {
  const rest = Math.max(0, amount - kojo);
  if (n <= 5 && officer) return { type: 'officer', kazei: floor1000(rest) };
  if (n <= 5 && rest > 3000000) return { type: 'short', kazei: floor1000(1500000 + (rest - 3000000)) };
  return { type: n <= 5 ? 'short' : 'general', kazei: floor1000(rest / 2) };
}

/** 所得税と復興特別所得税（令和9年分からは防衛特別所得税を含む。合計の率は同じ102.1%）。1円未満切り捨て。 */
export function shotokuzeiTaishoku(kazei) {
  const [rate, sub] = kazei < 1950000 ? [5, 0] : kazei < 3300000 ? [10, 97500] : kazei < 6950000 ? [20, 427500]
    : kazei < 9000000 ? [23, 636000] : kazei < 18000000 ? [33, 1536000] : kazei < 40000000 ? [40, 2796000] : [45, 4796000];
  return Math.floor((((kazei * rate) / 100 - sub) * 1021) / 1000);
}

/** 住民税。市町村民税6%と道府県民税4%を、それぞれ100円未満切り捨て。 */
export function juminzeiTaishoku(kazei) {
  const part = (rate) => Math.floor((kazei * rate) / 10000) * 100;
  const shi = part(6), ken = part(4);
  return { shi, ken, total: shi + ken };
}

// ---- 同じ年の2か所に、勤続5年以下の退職金が混じる場合（No.2741） ----

/**
 * 区分の違う2か所の控除額と、課税退職所得金額。
 * @param {{amount:number, type:'general'|'short'|'officer', years:number, start:string, end:string}[]} places
 * @param {number} total 2か所を合わせた退職所得控除額
 */
function mixedKazei(places, total) {
  const [a, b] = places;
  const from = a.start > b.start ? a.start : b.start, to = a.end < b.end ? a.end : b.end;
  const dup = from <= to ? yearsOfPeriod(from, to, '重なる期間') : 0;
  // 役員の分があれば役員の控除額、なければ短期の控除額を先に決め、残りをもう一方に回す。
  const firstType = places.some((p) => p.type === 'officer') ? 'officer' : 'short';
  const first = places.findIndex((p) => p.type === firstType), own = 400000 * (places[first].years - dup) + 200000 * dup;
  const parts = places.map((p, i) => ({ type: p.type, amount: p.amount, years: p.years, kojo: i === first ? own : total - own }));
  // 控除が収入より多いほうは、余った分をもう一方の残りから引く。
  const rest = parts.map((p) => p.amount - p.kojo);
  const used = rest.map((r, i) => Math.max(0, r + Math.min(0, rest[1 - i])));
  const taxed = used.map((r, i) => (parts[i].type === 'officer' ? r : parts[i].type === 'short' && r > 3000000 ? 1500000 + (r - 3000000) : r / 2));
  return { type: 'mixed', kazei: floor1000(taxed[0] + taxed[1]), mixed: { dup, parts: parts.map((p, i) => ({ ...p, rest: used[i] })) } };
}

/**
 * @param {object} p
 * @param {number} p.amount 退職金（税引き前、円）
 * @param {number} p.years 勤続の年
 * @param {number} [p.months] 勤続の端数の月
 * @param {boolean} [p.officer] 役員等としての退職金（役員等勤続年数5年以下なら2分の1がない）
 * @param {boolean} [p.disability] 障害による退職
 * @param {object} [p.past] 前に受け取った退職金があるときの { kind, year, start, end, prev }（choufuku を参照）。
 *   指定すると、勤続年数は years・months ではなく start〜end から数える。
 * @param {object} [p.same] 同じ年にもう1か所から受け取るときの { start, end, other: { amount, start, end, officer } }。
 *   amount はこの1か所目の額。返す amount は2か所の合計で、税金も合計に対する額。
 */
export function taishokuPlan({ amount, years, months = 0, officer = false, disability = false, past, same }) {
  if (!(Number.isInteger(amount) && amount > 0 && amount <= MAX_AMOUNT)) throw new Error('退職金の額を入れてください（3億円まで）');
  let near = false, n, places;
  if (same) {
    if (past) throw new Error('「前の年までの受け取り」と「同じ年にもう1か所」の両方がある場合は、このツールでは計算できません');
    const other = same.other ?? {};
    if (!(Number.isInteger(other.amount) && other.amount > 0 && other.amount <= MAX_AMOUNT)) throw new Error('もう1か所の額を入れてください（3億円まで）');
    const each = [yearsOfPeriod(same.start, same.end, '1か所目の期間'), yearsOfPeriod(other.start, other.end, '2か所目の期間')];
    ({ n, near } = combinedYears([same, other]));
    places = [{ ...same, amount, officer }, other].map((p, i) => ({
      amount: p.amount, start: p.start, end: p.end, years: each[i], type: each[i] > 5 ? 'general' : p.officer ? 'officer' : 'short',
    }));
    if (places[0].type === places[1].type && places[0].type !== 'general' && n > 5) {
      throw new Error('勤続5年以下の同じ区分の退職金が2つあり、期間を合わせると5年を超える場合は、このツールでは計算できません。税務署で確認してください');
    }
    amount += other.amount;
  } else n = past ? yearsOfPeriod(past.start, past.end, '今回の期間') : serviceYears(years, months);
  const adjust = past ? choufuku(past) : null;
  // 重複期間の分を引いた後に、80万円の下限と障害の100万円を当てる（No.2732 の注）。
  const kojo = adjust?.deduct
    ? Math.max(kojoByYears(n) - adjust.deduct, 800000) + (disability ? 1000000 : 0)
    : taishokuKojo(n, disability);
  const { type, kazei, mixed } = places && places[0].type !== places[1].type ? mixedKazei(places, kojo)
    : kazeiTaishoku(amount, n, kojo, places ? places[0].type === 'officer' : officer);
  const shotokuzei = shotokuzeiTaishoku(kazei);
  const jumin = juminzeiTaishoku(kazei);
  const tax = shotokuzei + jumin.total;
  // 「退職所得の受給に関する申告書」を出さない場合の所得税の源泉徴収（20.42%）。確定申告で精算できる。
  const noForm = Math.floor((amount * 2042) / 10000);
  return { amount, n, near, kojo, adjust, type, mixed, kazei, shotokuzei, jumin, tax, tedori: amount - tax, noForm };
}
