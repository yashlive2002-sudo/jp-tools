// 数字の欄に貼り付けた文字を、数に直す。DOM に触らない純粋関数。
// ブラウザは数字以外の文字を捨てるだけなので、「5万」が5に、「1時間30分」が130になってしまう。それを防ぐ。

const UNITS = { 億: 1e8, 万: 1e4, 千: 1e3 };
const N = '(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?|\\.\\d+';

/**
 * text を数にする。読めなければ null（数字が2つ以上ある、日付、分数など）。
 * man: 欄の単位が「万円」のとき true。「500万円」は500、「5,000,000円」も500になる。単位のない数はそのまま。
 */
export function readNumber(text, { man = false } = {}) {
  let s = String(text).replace(/㎡/g, '平米').replace(/㎥/g, '立方').normalize('NFKC').replace(/(km|cm|mm|m)[23]$/, '$1').replace(/\s/g, '').replace(/[−‐‑–—―ー▲△](?=[\d.¥])/g, '-').replace(/、/g, ',').replace(/(\d)ー$/, '$1').replace(/[-ー‐−]+$/, '');
  s = s.replace(/^約/, '').replace(/^\((.*)\)$/, '-$1').replace(/^([-+]?)[¥\\]([-+]?)/, '$1$2').replace(/^金/, '');
  const sign = /^-/.test(s) ? -1 : 1;
  s = s.replace(/^[-+]/, '');
  const m = s.match(new RegExp(`^((?:(?:${N})[億万千])*)(${N})?([^\\d.,/:-]*)$`));
  if (!m || (!m[1] && m[2] === undefined)) return null;
  let v = 0, last = Infinity;
  for (const [, n, u] of m[1].matchAll(new RegExp(`(${N})([億万千])`, 'g'))) {
    // 「3千万」のような書き方や、大きい単位が後に来る書き方は読まない
    if (UNITS[u] >= last) return null;
    last = UNITS[u]; v += Number(n.replace(/,/g, '')) * UNITS[u];
  }
  if (/[億万千百十兆]/.test(m[3])) return null;
  if (m[2] !== undefined) v += Number(m[2].replace(/,/g, ''));
  if (man && (m[1] || /^円/.test(m[3]))) v /= 1e4;
  return sign * Number(v.toFixed(8));
}

/** 「2027年1月」「2027/1」「2027.01」などを '2027-01' にする。読めなければ null。 */
export function readMonth(text) {
  const m = /^(\d{4})(?:年|[-/.])(\d{1,2})月?$/.exec(String(text).normalize('NFKC').replace(/\s/g, ''));
  return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `${m[1]}-${m[2].padStart(2, '0')}` : null;
}

/** 円の額を「3億5,000万円」「30円」のように書く。 */
export function yenText(n) {
  const v = Math.round(n), oku = Math.floor(v / 1e8), man = Math.floor((v % 1e8) / 1e4), rest = v % 1e4, y = (x) => x.toLocaleString('ja-JP');
  return `${oku ? `${y(oku)}億` : ''}${man ? `${y(man)}万` : ''}${rest || !v ? y(rest) : ''}円`;
}
/**
 * 円と万円の入れまちがいらしい数か。unit は欄の単位（'円' か '万円'）、usual は欄に最初から入っている数。
 * まちがいらしければ、今の額 now と、直した数 fix・その額 to を返す。
 * 万円の欄に10万（＝10億円）以上、ふつう20万円以上の円の欄に1,000円未満を入れたときだけ知らせる。
 */
export function unitSlip({ value, unit, usual = 0 }) {
  if (!Number.isFinite(value) || value <= 0) return null;
  if (unit === '万円' && value >= 1e5) return { now: yenText(value * 1e4), fix: value / 1e4, to: yenText(value) };
  if (unit === '円' && usual >= 2e5 && value < 1000) return { now: yenText(value), fix: value * 1e4, to: yenText(value * 1e4) };
  return null;
}
