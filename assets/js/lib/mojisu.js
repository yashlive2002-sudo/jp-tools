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
    // 原稿用紙（20×20）の枚数の目安。改行による空きマスも数える。
    genkoPages: genkoPages(s),
  };
}

/** 20字×20行の原稿用紙で何枚になるかの目安（禁則処理は考えない）。 */
export function genkoPages(text, cols = 20, rows = 20) {
  const s = String(text ?? '').replace(/\r\n?/g, '\n');
  if (s.trim() === '') return 0;
  let usedLines = 0;
  for (const line of s.split('\n')) {
    const n = graphemes(line).length;
    usedLines += Math.max(1, Math.ceil(n / cols));
  }
  return Math.ceil(usedLines / rows);
}
