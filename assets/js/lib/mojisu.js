// 文字数カウント。絵文字や結合文字も見た目の1文字として数える。
function graphemes(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    return [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  }
  return [...text];
}

export function countText(text) {
  const s = String(text ?? '').replace(/\r\n?/g, '\n');
  const chars = graphemes(s);
  const noNewline = chars.filter((c) => c !== '\n');
  const noSpace = noNewline.filter((c) => !/^\s$/u.test(c));
  const lines = s === '' ? 0 : s.split('\n').length;
  const paragraphs = s.split(/\n\s*\n/).filter((p) => p.trim() !== '').length;
  const bytes = new TextEncoder().encode(s).length;
  return {
    total: chars.length,
    withoutNewlines: noNewline.length,
    withoutSpaces: noSpace.length,
    lines,
    paragraphs,
    utf8Bytes: bytes,
    half: halfWidth(s),
    x: xLength(s),
    // 原稿用紙（20×20）の枚数の目安。改行による空きマスも数える。
    genkoPages: genkoPages(s),
  };
}

/** 20字×20行の原稿用紙で何枚になるかの目安（禁則処理は考えない）。 */
export function genkoPages(text, cols = 20, rows = 20) {
  // 貼り付けた文章の最後の改行や空行は、枚数に入れない
  const s = String(text ?? '').replace(/\r\n?/g, '\n').replace(/\n\s*$/, '');
  if (s.trim() === '') return 0;
  let usedLines = 0;
  for (const line of s.split('\n')) {
    const n = graphemes(line).length;
    usedLines += Math.max(1, Math.ceil(n / cols));
  }
  return Math.ceil(usedLines / rows);
}

/** 半角を1、全角を2として数えた長さ（改行は数えない）。半角カナは1。 */
export function halfWidth(text) {
  return graphemes(String(text ?? '').replace(/[\r\n]/g, '')).reduce((n, c) => n + (/^[\u0020-\u007e\u00a5\uff61-\uff9f]+$/.test(c) ? [...c].length : 2), 0);
}

export const X_MAX = 280;
/**
 * X（旧Twitter）の投稿の長さ。公開されている数え方（twitter-text 3.1.0 の設定 version3）に合わせる。
 * 英数字などは1、かな・漢字は2、絵文字は1個で2、http(s) から始まるURLは長さに関係なく23。
 */
export function xLength(text) {
  const light = (c) => c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247);
  const count = (s) => graphemes(s).reduce((n, g) => n + (/\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|\u20e3/u.test(g) && !/^[\u0000-\u00ff]$/.test(g) ? 2 : [...g].reduce((a, c) => a + (light(c.codePointAt(0)) ? 1 : 2), 0)), 0);
  const s = String(text ?? '').replace(/\r\n?/g, '\n').normalize('NFC');
  const urls = s.match(/https?:\/\/[A-Za-z0-9][-A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%]*/g) ?? [];
  let rest = s; for (const u of urls) rest = rest.replace(u, '\n');
  return count(rest) + urls.length * 22;
}
