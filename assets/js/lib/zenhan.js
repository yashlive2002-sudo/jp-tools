// 全角⇔半角の変換（英字・数字・記号・スペース・カタカナ・句読点）と、ひらがな⇔カタカナ。DOM に触らない純粋関数。
// 文章全体に NFKC 正規化はかけない（丸数字や㈱などの文字まで変わってしまうため）。

/** 変える対象。値は 'han'（半角に）・'zen'（全角に）・''（そのまま）。 */
export const TARGETS = {
  alpha: '英字（A〜Z）',
  digit: '数字（0〜9）',
  symbol: '記号（!?@ など）',
  space: 'スペース',
  kana: 'カタカナ',
  punct: '句読点・かぎかっこ（。、「」・）',
};

export const PRESETS = {
  standard: { label: '英数字・記号は半角、カタカナは全角', opts: { alpha: 'han', digit: 'han', symbol: 'han', space: '', kana: 'zen', punct: 'zen' } },
  han: { label: 'すべて半角', opts: { alpha: 'han', digit: 'han', symbol: 'han', space: 'han', kana: 'han', punct: 'han' } },
  zen: { label: 'すべて全角', opts: { alpha: 'zen', digit: 'zen', symbol: 'zen', space: 'zen', kana: 'zen', punct: 'zen' } },
};

// 半角カタカナのブロック（U+FF61〜U+FF9F）と同じ順の全角
const FULL_PUNCT = '。「」、・';
const FULL_KANA = 'ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン゛゜';
const HALF_START = 0xff61;
const halfToFull = new Map([...FULL_PUNCT + FULL_KANA].map((c, i) => [String.fromCharCode(HALF_START + i), c]));
const fullToHalf = new Map([...halfToFull].map(([h, f]) => [f, h]));
const isHalfKana = (c) => c >= '\uff66' && c <= '\uff9f';

/** ASCII の文字の種類 */
const kindOf = (code) => ((code >= 0x30 && code <= 0x39) ? 'digit' : /[A-Za-z]/.test(String.fromCharCode(code)) ? 'alpha' : 'symbol');

const isDigit = (c) => /^[0-9０-９]$/.test(c ?? '');

/** カタカナ1文字（濁点・半濁点つきを含む）を半角にする。半角にない字（ヰ・ヱ・ヮ など）は null。 */
function kanaToHalf(c) {
  if (c === '\u3099') return 'ﾞ';
  if (c === '\u309a') return 'ﾟ';
  const [base, mark] = [...c.normalize('NFD')];
  const h = fullToHalf.get(base);
  if (!h) return null;
  return mark ? h + (mark === '\u3099' ? 'ﾞ' : 'ﾟ') : h;
}

/** ひらがな→カタカナ（'kata'）、カタカナ→ひらがな（'hira'）。全角のかなだけを変える。 */
export function swapKana(text, to) {
  if (to === 'kata') return text.replace(/[\u3041-\u3096\u309d\u309e]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  if (to === 'hira') return text.replace(/[\u30a1-\u30f6\u30fd\u30fe]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return text;
}

/**
 * @param {string} text
 * @param {object} o TARGETS のキーごとに 'han'|'zen'|''。kanaType は 'kata'|'hira'|''。
 *   'kata' は幅より先に、'hira' は幅より後にかける（半角カナ→ひらがな、ひらがな→半角カナの両方ができる）。
 * @returns {{text:string, changed:number}} changed は変えた文字の数
 */
export function convert(text, o = {}) {
  let src = String(text);
  let changed = 0;
  // Mac などの「カ＋濁点」に分かれたかなは、1文字にまとめてから変える
  if (o.kanaType || o.kana === 'han') src = src.replace(/[\u3041-\u30ff][\u3099\u309a]/g, (s) => s.normalize('NFC'));

  const chars = [...src];
  const out = [];
  let halfRun = false; // 直前が半角カタカナになったか（ひらがなの「ー」を半角にしないため）
  for (let i = 0; i < chars.length; i += 1) {
    const original = chars[i];
    const c = o.kanaType === 'kata' ? swapKana(original, 'kata') : original, code = c.codePointAt(0);
    let r = c;
    if (code >= 0x21 && code <= 0x7e) {
      if (o[kindOf(code)] === 'zen') r = String.fromCharCode(code + 0xfee0);
    } else if (code >= 0xff01 && code <= 0xff5e) {
      if (o[kindOf(code - 0xfee0)] === 'han') r = String.fromCharCode(code - 0xfee0);
    } else if ('\u2212\u2010\u2011'.includes(c)) {
      // 電話番号や番地の数字の間に入る「−」「‐」は、半角にするときだけ「-」にする
      if (o.symbol === 'han' && isDigit(chars[i - 1]) && isDigit(chars[i + 1])) r = '-';
    } else if (c === '¥') { if (o.symbol === 'zen') r = '￥'; }
    else if (c === '￥') { if (o.symbol === 'han') r = '¥'; }
    else if (c === ' ') { if (o.space === 'zen') r = '\u3000'; }
    else if (c === '\u3000') { if (o.space === 'han') r = ' '; }
    else if (isHalfKana(c)) {
      if (o.kana === 'zen') {
        r = halfToFull.get(c);
        const next = chars[i + 1];
        if (next === 'ﾞ' || next === 'ﾟ') {
          const joined = (r + (next === 'ﾞ' ? '\u3099' : '\u309a')).normalize('NFC');
          if (joined.length === 1) { r = joined; i += 1; changed += 1; }
        }
      }
    } else if (code >= HALF_START && code < 0xff66) {
      if (o.punct === 'zen') r = halfToFull.get(c);
    } else if (FULL_PUNCT.includes(c)) {
      if (o.punct === 'han') r = fullToHalf.get(c);
    } else if (o.kana === 'han' && ((c >= '\u30a1' && c <= '\u30fc') || (c >= '\u3099' && c <= '\u309c'))) {
      // 「ー」と濁点の記号は、ひらがなの後ろでは変えない
      if (!'ー゛゜'.includes(c) || halfRun) r = kanaToHalf(c) ?? c;
    }
    halfRun = isHalfKana(r[0]);
    if (o.kanaType === 'hira') r = swapKana(r, 'hira');
    if (r !== original) changed += 1;
    out.push(r);
  }
  return { text: out.join(''), changed };
}
