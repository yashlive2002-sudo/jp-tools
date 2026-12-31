// 文章・リストの整理（改行・空白・重複行・並べ替え）。DOM に触らない純粋関数。
const collator = new Intl.Collator('ja', { numeric: true });
/** opts: trim, blank（空行を消す）, space（連続した空白を1つに）, dedupe, sort（''|'asc'|'desc'|'reverse'）, join（改行をこの文字に置き換え。undefined なら残す）, number, prefix, suffix */
export function tidy(text, o = {}) {
  // 表計算ソフトなどからの貼り付けは最後に改行が付くので、1つだけ外す（空の行として数えたり番号を付けたりしない）
  const src = String(text).replace(/\r\n?/g, '\n').replace(/\n$/, '');
  let lines = src === '' ? [] : src.split('\n');
  const before = lines.length;
  if (o.space) lines = lines.map((l) => l.replace(/[ \t\u3000]+/g, (s) => (s.includes('\u3000') ? '\u3000' : ' ')));
  if (o.trim) lines = lines.map((l) => l.trim());
  if (o.blank) lines = lines.filter((l) => l.trim() !== '');
  let removed = 0;
  if (o.dedupe) { const seen = new Set(), n = lines.length; lines = lines.filter((l) => l.trim() === '' || (!seen.has(l) && seen.add(l))); removed = n - lines.length; }
  if (o.sort === 'asc') lines = [...lines].sort(collator.compare);
  else if (o.sort === 'desc') lines = [...lines].sort((a, b) => collator.compare(b, a));
  else if (o.sort === 'reverse') lines = [...lines].reverse();
  lines = lines.map((l, i) => `${o.number ? `${i + 1}. ` : ''}${o.prefix ?? ''}${l}${o.suffix ?? ''}`);
  return { text: lines.join(o.join ?? '\n'), before, after: lines.length, removed };
}
