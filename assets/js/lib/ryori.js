// レシピの分量の換算と、計量スプーン・カップの換算。DOM に触らない純粋関数。
/** ml。大さじ15・小さじ5・カップ200・米の1合180。 */
export const ML = { ml: 1, 小さじ: 5, 大さじ: 15, 合: 180, カップ: 200 };
export const convert = (v, from) => {
  if (!Number.isFinite(v) || v < 0 || v > 1e5) throw new Error('量は0〜100,000で入れてください');
  if (!(from in ML)) throw new Error('単位を選んでください');
  return Object.fromEntries(Object.entries(ML).map(([k, m]) => [k, v * ML[from] / m]));
};
const FRAC = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4' };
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
const value = (s) => { const [a, b] = s.includes('と') ? s.split('と') : ['0', s]; const [n, d] = b.split('/'); if (d !== undefined && Number(d) === 0) throw new Error('分母が0の分数があります'); return Number(a) + Number(n) / Number(d ?? 1); };
/**
 * 1行の分量を k 倍にする。「2〜3個」は両方。かっこの中（1個200g など）や、温度・時間・長さ・電力は変えない。
 * 戻り値は { text, changed }。
 */
export function scaleLine(line, k) {
  const s = line.replace(/[½⅓⅔¼¾]/g, (c, i) => (/[0-9０-９]/.test(line[i - 1] ?? '') ? 'と' : '') + FRAC[c]).normalize('NFKC').replaceAll('⁄', '/').replaceAll('°C', '℃');
  let changed = false;
  const text = s.split(/(\([^)]*\))/).map((part, i) => (i % 2 ? part : part.replace(new RegExp(`(${NUM})(\\s*(?:[~〜∼～-]\\s*(?:${NUM}))?)(\\s*)(kg|mg|g|ml|mL|cc|L|l|グラム|リットル|cm|mm|℃|度|分間|分(?!の)|秒|時間|W|%)?`, 'g'), (m, a, rest, sp, unit = '') => {
    if (/^(cm|mm|℃|度|分間|分|秒|時間|W|%)$/.test(unit)) return m;
    changed = true;
    const f = (x) => { const v = value(x) * k; return !unit ? toFraction(v) : /^(kg|L|l|リットル)$/.test(unit) ? String(Math.round(v * 100) / 100) : toFine(v); };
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
