// レシピの分量の換算と、計量スプーン・カップの換算。DOM に触らない純粋関数。
/** ml。大さじ15・小さじ5・カップ200・米の1合180。 */
export const ML = { ml: 1, 小さじ: 5, 大さじ: 15, 合: 180, カップ: 200 };
export const convert = (v, from) => {
  if (!Number.isFinite(v) || v < 0 || v > 1e5) throw new Error('量は0〜100,000で入れてください');
  if (!(from in ML)) throw new Error('単位を選んでください');
  return Object.fromEntries(Object.entries(ML).map(([k, m]) => [k, v * ML[from] / m]));
};
const FRAC = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅛': '1/8' };
const DEN = [[1, 4], [1, 3], [1, 2], [2, 3], [3, 4]];
/** 大さじ・個などに使う、1/4・1/3・1/2・2/3・3/4 を使った書き方。差が 0.04 をこえるときは小数1けた。 */
export function toFraction(x) {
  if (x < 1e-9) return '0';
  if (x < 0.09) return '少々';
  const i = Math.floor(x + 1e-9), r = x - i;
  if (i > 0 && r < 0.04) return String(i);
  if (r > 0.96) return String(i + 1);
  const best = DEN.reduce((a, b) => (Math.abs(b[0] / b[1] - r) < Math.abs(a[0] / a[1] - r) ? b : a));
  if (Math.abs(best[0] / best[1] - r) > 0.04) return String(Math.round(x * 10) / 10);
  return `${i ? `${i}と` : ''}${best[0]}/${best[1]}`;
}
/** g・ml など細かい単位。10以上は整数、10未満は小数1けた。 */
export const toFine = (x) => String(x >= 10 ? Math.round(x) : Math.round(x * 10) / 10);
const NUM = String.raw`\d+と\d+/\d+|\d+/\d+|\d+(?:\.\d+)?`;
const value = (s) => { const [a, b] = s.includes('と') ? s.split('と') : ['0', s]; const [n, d] = b.split('/'); return Number(a) + Number(n) / Number(d ?? 1); };
/** 量ではない数（後ろに付く言葉）。温度・時間・長さ・電力・種類・人数・「3倍濃縮」「6枚切り」「10個入り」など。 */
const NOT_AMOUNT = /^\s*(?:cm|mm|℃|度|分間|分(?!の)|秒|時間|W|%|種|人分|人前|人用|等分|つ割|つに|倍|号|番|回|日|年|層|段|枚に?(?:おろ|下ろ|卸)|[^\s\d(、,]{0,3}(?:入り|切り(?!身|落|干)))/;
/** 「250g×2枚」のような掛け算。両方を変えると2回かけたことになるので、片方だけ変える（重さ・量があるほうは1つ分として残す）。 */
const TIMES_NEXT = /^\s*[×✕xX*]\s*\d/;
const TIMES_PREV = /\d\s*(kg|mg|g|ml|mL|cc|L|l|グラム|リットル)?[^\s\d×✕xX*]{0,5}\s*[×✕xX*]\s*$/;
/** 「10×20cm」のような大きさは変えない。 */
const SIZE = /^(?:\s*[×✕xX*]\s*\d+(?:\.\d+)?)+\s*(?:cm|mm)/;
/** 「100g×2人分」の2。1人分の量は残して、人数を変える。 */
const timesPeople = (before, after) => Boolean(TIMES_PREV.exec(before)?.[1]) && /^\s*(?:人分|人前)/.test(after);
const fixed = (before, unit, after) => {
  if (SIZE.test(after)) return true;
  if (unit && TIMES_NEXT.test(after)) return true;
  // 「直径15cm×3枚」は枚数を、「100g×2人分」は人数を変える
  if (/\d\s*(?:cm|mm)\s*[×✕xX*]\s*$/.test(before) && /^\s*(?:枚|個|本|台|切れ)/.test(after)) return false;
  if (timesPeople(before, after)) return false;
  const prev = TIMES_PREV.exec(before);
  return Boolean(prev) && !prev[1];
};
/** 全角の英数字・記号、分数の文字、桁区切り、「1 1/2」「1・1/2」「1カップ半」を、読み取れる形にそろえる。①などの番号は変えない。 */
function tidy(line) {
  return line.replace(/[½⅓⅔¼¾⅛]/g, (c, i) => (/[0-9０-９]/.test(line[i - 1] ?? '') ? 'と' : '') + FRAC[c])
    .replace(/[！-］ａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[\u3380-\u33ff]/g, (c) => c.normalize('NFKC'))
    .replaceAll('⁄', '/').replaceAll('°C', '℃')
    .replace(/\d{1,3}(?:,\d{3})+(?!\d)/g, (m) => m.replaceAll(',', ''))
    .replace(/(^|[^\d/.])(\d+)(?:\s+|\s*[・+&]\s*)(?=\d+\/\d)/g, '$1$2と')
    .replace(/(^|[^\d/.])(\d+)(カップ|個|本|缶|枚|袋|玉|束|合|杯|片|丁|株|房)半(?!分)/g, '$1$2と1/2$3')
    .replace(/([大小]さじ\s*)(\d+)半(?!分)/g, '$1$2と1/2')
    .replace(/(^|[\s　)）])半(個|本|丁|枚|束|玉|株|袋|缶|房|片|カップ|合)/g, '$11/2$2');
}
/**
 * 1行の分量を k 倍にする。「2〜3個」は両方。かっこの中（1個200g など）と、量ではない数は変えない。
 * 戻り値は { text, changed }。
 */
export function scaleLine(line, k) {
  let changed = false;
  const re = new RegExp(`(${NUM})(\\s*(?:[~〜∼～-]\\s*(?:${NUM}))?)(\\s*)(kg|mg|g|ml|mL|cc|L|l|グラム|リットル)?`, 'g');
  const tidied = tidy(line);
  const head = /^\s*\d{1,2}\s*[.)、](?!\s*\d)/.exec(tidied)?.[0] ?? ''; // 「1. 卵」の行の番号は変えない
  const parts = tidied.slice(head.length).split(/(\([^)]*\))/);
  const outside = (list) => list.filter((p) => !p.startsWith('(')).join(''); // 「1パック(150g)×2」は、かっこを飛ばして掛け算を見る
  const text = head + parts.map((part, i) => (i % 2 ? part : part.replace(re, (m, a, rest, sp, unit = '', at) => {
    if (/(?:[A-Za-z]\d*|\d[./]?)$/.test(part.slice(0, at))) return m; // 「B1」や「1.2.3」の途中
    const before = outside(parts.slice(0, i)) + part.slice(0, at), after = part.slice(at + m.length) + outside(parts.slice(i + 1));
    if (fixed(before, unit, after)) return m;
    if ((NOT_AMOUNT.test(part.slice(at + m.length - sp.length - unit.length)) && !timesPeople(before, after)) || /\/0+(?!\d)/.test(m)) return m;
    changed = true;
    const f = (x) => { const v = value(x) * k; return !unit ? toFraction(v) : /^(kg|L|l|リットル)$/.test(unit) ? (Math.round(v * 100) / 100).toLocaleString('ja-JP') : Number(toFine(v)).toLocaleString('ja-JP'); };
    return f(a) + rest.replace(new RegExp(NUM, 'g'), f) + sp + unit;
  }))).join('');
  return { text: text.replace(/([大小]さじ)少々/g, '少々'), changed };
}
export function scale(text, from, to) {
  for (const [v, n] of [[from, '元の人数'], [to, '作る人数']]) if (!Number.isFinite(v) || v < 0.5 || v > 1000) throw new Error(`${n}は0.5〜1000で入れてください`);
  const lines = String(text).split('\n').filter((l) => l.trim());
  if (!lines.length) throw new Error('材料を1行に1つずつ入れてください');
  if (lines.length > 100) throw new Error('100行までにしてください');
  return lines.map((l) => scaleLine(l, to / from));
}
