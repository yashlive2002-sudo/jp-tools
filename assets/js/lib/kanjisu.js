// 数字 ⇔ 漢数字・大字（だいじ）。DOM に触らない純粋関数。0〜999兆9999億9999万9999。
const BIG = ['', '万', '億', '兆'];
export const MAX = 999_999_999_999_999;
/** digits は 0〜9、units は 十・百・千、man は「万」、one は十・百・千の前に「一」を付けるか。 */
export const STYLES = {
  kanji: { name: 'ふつうの漢数字', digits: '〇一二三四五六七八九', units: '十百千', man: '万', one: false },
  daiji: { name: '大字（壱・弐・参・拾）', digits: '零壱弐参四五六七八九', units: '拾百千', man: '万', one: true },
  old: { name: '大字（全部の数字）', digits: '零壱弐参肆伍陸漆捌玖', units: '拾佰仟', man: '萬', one: true },
  shugi: { name: '祝儀袋・香典袋', digits: '零壱弐参四伍六七八九', units: '拾百仟', man: '萬', one: true },
};
function check(n) {
  if (!Number.isInteger(n) || n < 0) throw new Error('0以上の整数で入れてください');
  if (n > MAX) throw new Error('999兆までの数で入れてください');
}
/** 4けたごとに分けて、大きいほうから [値, 位(0=なし,1=万,2=億,3=兆)]。0の組は除く。 */
function groups(n) {
  const out = [];
  for (let k = 3; k >= 0; k--) { const v = Math.floor(n / 10 ** (4 * k)) % 10000; if (v) out.push([v, k]); }
  return out;
}
export function toKanji(n, style = 'kanji') {
  check(n);
  const s = STYLES[style];
  if (n === 0) return s.digits[0];
  return groups(n).map(([v, k]) => {
    let t = '';
    for (let p = 3; p >= 0; p--) {
      const d = Math.floor(v / 10 ** p) % 10;
      if (!d) continue;
      // ふつうの漢数字でも、万・億・兆の前の千は「一千万」と書く
      const omit = p > 0 && d === 1 && !s.one && !(p === 3 && k > 0);
      t += (omit ? '' : s.digits[d]) + (p ? s.units[p - 1] : '');
    }
    return t + (k === 1 ? s.man : BIG[k]);
  }).join('');
}
/** 一二三四〇 のように、位の字を使わずに並べる書き方。 */
export function positional(n) { check(n); return [...String(n)].map((c) => STYLES.kanji.digits[c]).join(''); }
/** 1億2,345万6,789 のような、数字と漢字を混ぜた書き方。 */
export function mixed(n) { check(n); return n === 0 ? '0' : groups(n).map(([v, k]) => v.toLocaleString('ja-JP') + BIG[k]).join(''); }

const YOMI = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
const SEN = { 1: 'せん', 3: 'さんぜん', 8: 'はっせん' }, HYAKU = { 1: 'ひゃく', 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' };
export function yomi(n) {
  check(n);
  if (n === 0) return 'ゼロ';
  return groups(n).map(([v, k]) => {
    const [a, b, c, d] = [1000, 100, 10, 1].map((x) => Math.floor(v / x) % 10);
    let t = a ? (a === 1 && k > 0 ? 'いっせん' : SEN[a] ?? `${YOMI[a]}せん`) : '';
    if (b) t += HYAKU[b] ?? `${YOMI[b]}ひゃく`;
    if (c) t += (c === 1 ? '' : YOMI[c]) + (k === 3 && !d ? 'じゅっ' : 'じゅう');
    if (d) t += k === 3 && (d === 1 || d === 8) ? { 1: 'いっ', 8: 'はっ' }[d] : YOMI[d];
    return t + ['', 'まん', 'おく', 'ちょう'][k];
  }).join(' ');
}

const D = {}, U = {}, B = {};
['〇零', '一壱壹弌', '二弐貳貮弍', '三参參弎', '四肆', '五伍', '六陸', '七漆', '八捌', '九玖'].forEach((s, i) => { for (const c of s) D[c] = i; });
['十拾', '百佰陌', '千仟阡'].forEach((s, i) => { for (const c of s) U[c] = 10 ** (i + 1); });
['万萬', '億', '兆'].forEach((s, i) => { for (const c of s) B[c] = 10 ** (4 * (i + 1)); });
/** 「金壱百弐拾参万円也」「3万5千」「一二三」を数にする。決まりに合わない並びはエラー。 */
export function fromKanji(text) {
  const s = String(text).normalize('NFKC').replace(/\s/g, '')
    // 桁区切りのカンマだけを外す。「1,2万」のように、そうでないカンマが残れば下で止まる
    .replace(/[\d〇一二三四五六七八九]{1,3}(?:[,、][\d〇一二三四五六七八九]{3})+(?![\d〇一二三四五六七八九])/g, (m) => m.replace(/[,、]/g, '')).replace(/。$/, '').replace(/\((税込み?|税抜き?|内税|外税)\)$/, '').replace(/^金?[¥\\]?/, '')
    // 金額の終わりに付ける「-」「ー」「.-」や「也」「整」を外す
    .replace(/(也|整|\.?[-‐‑‒–—―−ー])$/, '').replace(/[円圓]$/, '').replace(/[円圓](?=也|整)/, '');
  const bad = () => new Error('読み取れませんでした。「1234567」「百二十三万」「金壱万円也」のように入れてください');
  if (!s) throw new Error('数字か漢数字を入れてください');
  let total = 0, group = 0, digits = '', lastBig = Infinity, lastUnit = Infinity;
  for (const c of s) {
    if (/\d/.test(c) || c in D) { digits += /\d/.test(c) ? c : D[c]; continue; }
    if (c in U) {
      if (U[c] >= lastUnit || digits.length > 1 || digits === '0') throw bad();
      group += (digits ? Number(digits) : 1) * U[c]; lastUnit = U[c]; digits = '';
    } else if (c in B) {
      if (B[c] >= lastBig || digits.length > 4 || (group && digits.length > 1)) throw bad();
      const v = group + Number(digits || 0); if (!v) throw bad();
      total += v * B[c]; lastBig = B[c]; group = 0; digits = ''; lastUnit = Infinity;
    } else throw bad();
  }
  if (/^\d{16,}$/.test(s)) throw new Error('999兆までの数で入れてください');
  if (digits.length > 15 || (group && digits.length > 1) || (lastBig < Infinity && digits.length > 4)) throw bad();
  const n = total + group + Number(digits || 0);
  if (n > MAX) throw new Error('999兆までの数で入れてください');
  return n;
}
