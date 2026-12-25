// 方眼紙・罫線・ドット・漢字練習・原稿用紙を、mm の単位の SVG にする。DOM に触らない純粋関数。
export const PAPERS = { A4: [210, 297], A5: [148, 210], B5: [182, 257], A3: [297, 420], はがき: [100, 148] };
export const KINDS = { hogan: '方眼紙', dot: 'ドット方眼', yoko: '横の罫線', tate: '縦の罫線', kanji: '漢字練習（十字つき）', masu: 'マス目（十字なし）', genko: '原稿用紙（400字）' };
export const COLORS = { blue: '#7fa8d1', gray: '#9a9a9a', green: '#86b38f', red: '#d99a9a', black: '#333333' };
const r2 = (x) => Math.round(x * 100) / 100;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 余白（各辺 margin mm 以上）の中に、1マス size mm が何個入るか。まん中に置く。 */
export function layout({ paper = 'A4', landscape = false, size, margin = 10 }) {
  const p = PAPERS[paper]; if (!p) throw new Error('紙の大きさを選んでください');
  if (!Number.isFinite(size) || size < 2 || size > 50) throw new Error('間隔は2〜50mmで入れてください');
  if (!Number.isFinite(margin) || margin < 3 || margin > 40) throw new Error('余白は3〜40mmで入れてください');
  const [w, h] = landscape ? [p[1], p[0]] : p;
  const cols = Math.floor((w - 2 * margin) / size + 1e-9), rows = Math.floor((h - 2 * margin) / size + 1e-9);
  if (cols < 1 || rows < 1) throw new Error('間隔が大きすぎて、紙に入りません');
  return { w, h, cols, rows, x: r2((w - cols * size) / 2), y: r2((h - rows * size) / 2) };
}
/** 戻り値は { svg, w, h, cols, rows }。sample はお手本の文字（漢字練習とマス目。右の列から1字ずつ）。 */
export function sheet({ kind, paper, landscape, size, margin, color = 'gray', sample = '' }) {
  if (!(kind in KINDS)) throw new Error('用紙の種類を選んでください');
  const c = COLORS[color] ?? COLORS.gray, out = [];
  const line = (x1, y1, x2, y2, w = 0.15, extra = '') => out.push(`<path d="M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}" stroke-width="${w}"${extra}/>`);
  let L;
  if (kind === 'genko') {
    // 20字×20行。行の間にふりがなの分をあける。横向きの紙のまん中に折り目の分の余白。
    const p = PAPERS[paper]; if (!p) throw new Error('紙の大きさを選んでください');
    const [h, w] = p, m = 8, gap = 0.45, mid = 1.6; // 字の大きさに対する、行間と、まん中の余白
    const s = Math.floor(Math.min((h - 2 * m) / 20, (w - 2 * m) / (20 + 18 * gap + mid)) * 10) / 10;
    const W = s * (20 + 18 * gap + mid), H = s * 20, x0 = (w - W) / 2, y0 = (h - H) / 2;
    for (let k = 0; k < 20; k++) {
      const x = x0 + W - s - k * s * (1 + gap) - (k >= 10 ? (mid - gap) * s : 0);
      line(x, y0, x, y0 + H); line(x + s, y0, x + s, y0 + H);
      for (let j = 0; j <= 20; j++) line(x, y0 + j * s, x + s, y0 + j * s);
    }
    L = { w, h, cols: 20, rows: 20, size: s };
  } else {
    L = layout({ paper, landscape, size, margin });
    const { x, y, cols, rows } = L, X = x + cols * size, Y = y + rows * size;
    if (kind === 'dot') for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) out.push(`<circle cx="${r2(x + i * size)}" cy="${r2(y + j * size)}" r=".25" fill="${c}" stroke="none"/>`);
    if (kind !== 'dot' && kind !== 'tate') for (let j = 0; j <= rows; j++) line(x, y + j * size, X, y + j * size, kind === 'hogan' && size <= 5 && j % 10 === 0 ? 0.3 : 0.15);
    if (kind !== 'dot' && kind !== 'yoko') for (let i = 0; i <= cols; i++) line(x + i * size, y, x + i * size, Y, kind === 'hogan' && size <= 5 && i % 10 === 0 ? 0.3 : 0.15);
    if (kind === 'kanji') {
      for (let j = 0; j < rows; j++) line(x, y + (j + 0.5) * size, X, y + (j + 0.5) * size, 0.1, ' stroke-dasharray="1 1" opacity=".7"');
      for (let i = 0; i < cols; i++) line(x + (i + 0.5) * size, y, x + (i + 0.5) * size, Y, 0.1, ' stroke-dasharray="1 1" opacity=".7"');
    }
    if (kind === 'kanji' || kind === 'masu') [...sample.replace(/\s/g, '')].slice(0, cols).forEach((ch, k) => {
      const cx = r2(X - (k + 0.5) * size);
      for (let j = 0; j < Math.min(3, rows); j++) out.push(`<text x="${cx}" y="${r2(y + (j + 0.5) * size)}" font-size="${r2(size * 0.78)}" text-anchor="middle" dominant-baseline="central" stroke="none" fill="${j ? '#c4c4c4' : '#222'}">${esc(ch)}</text>`);
    });
  }
  return { ...L, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${L.w}mm" height="${L.h}mm" viewBox="0 0 ${L.w} ${L.h}" role="img" aria-label="${KINDS[kind]}"><g fill="none" stroke="${c}" font-family="'UD Digi Kyokasho N-R','YuKyokasho','Klee','BIZ UDMincho','Yu Mincho',serif">${out.join('')}</g></svg>` };
}
