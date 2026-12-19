// SNSでシェアされたときに出る画像（OGP画像、1200×630）のSVGを作る。DOMに触らない純粋関数だけ。
// PNGへの変換は scripts/ogp.mjs（ブラウザが必要なので手元で実行し、assets/ogp/ に保存してコミットする）。
import { createHash } from 'node:crypto';

export const OGP_W = 1200;
export const OGP_H = 630;
const ACCENT = '#1f6f5c', SOFT = '#e6f2ee', INK = '#1d2321', MUTED = '#5d6764';
const FONT = `'IPAGothic','IPAexGothic','Noto Sans CJK JP','Noto Sans JP',sans-serif`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** 文字の幅（全角を1とする）。半角英数字・記号は約0.55。 */
export function charWidth(ch) {
  return /[\u0020-\u007e\uff61-\uff9f]/.test(ch) ? 0.55 : 1;
}
export const textWidth = (s) => [...s].reduce((w, c) => w + charWidth(c), 0);

/**
 * タイトルを1行あたり maxWidth（全角何文字分か）以内の行に分ける。
 * 「・」「、」「⇔」や空白の後ろで優先して区切り、語の途中では切らない（1語が長すぎるときだけ文字で切る）。
 */
export function wrapTitle(text, maxWidth) {
  const tokens = String(text).match(/[^・、⇔\s]*(?:[・、⇔]|\s+|$)/g).filter(Boolean);
  const lines = [];
  let cur = '';
  const push = () => { if (cur.trim()) lines.push(cur.trim()); cur = ''; };
  for (const tok of tokens) {
    if (textWidth((cur + tok).trimEnd()) <= maxWidth) { cur += tok; continue; }
    push();
    let t = tok.trimStart();
    while (textWidth(t.trimEnd()) > maxWidth) {
      let n = 0, w = 0;
      const chars = [...t];
      while (n < chars.length && w + charWidth(chars[n]) <= maxWidth) w += charWidth(chars[n++]);
      lines.push(chars.slice(0, n).join(''));
      t = chars.slice(n).join('');
    }
    cur = t;
  }
  push();
  return lines;
}

const INNER = 1000; // タイトルを置ける幅（px）

/** 文字の大きさを、2行以内に収まる最大のものから選ぶ（どうしても無理なら最小で3行まで）。 */
export function fitTitle(text) {
  const sizes = [88, 80, 72, 64, 56];
  for (const size of sizes) {
    const lines = wrapTitle(text, Math.floor(INNER / size));
    if (lines.length <= 2) return { size, lines };
  }
  const size = sizes.at(-1);
  return { size, lines: wrapTitle(text, Math.floor(INNER / size)).slice(0, 3) };
}

/**
 * OGP画像のSVG。
 * @param {{title: string, label?: string, siteName: string, tagline: string, host: string}} o
 */
export function ogpSvg({ title, label, siteName, tagline, host }) {
  const { size, lines } = fitTitle(title);
  const lh = Math.round(size * 1.3);
  // タイトルのかたまりをカードの上下中央（ラベルとフッターの間）に置く。
  const top = 190, bottom = 450;
  const firstBase = Math.round((top + bottom) / 2 - ((lines.length - 1) * lh) / 2 + size * 0.36);
  const titleTspans = lines.map((l, i) =>
    `<tspan x="100" y="${firstBase + i * lh}">${esc(l)}</tspan>`).join('');
  const labelW = label ? Math.round(textWidth(label) * 30 + 48) : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OGP_W}" height="${OGP_H}" viewBox="0 0 ${OGP_W} ${OGP_H}">
<rect width="${OGP_W}" height="${OGP_H}" fill="${ACCENT}"/>
<rect x="40" y="40" width="${OGP_W - 80}" height="${OGP_H - 80}" rx="28" fill="#fff"/>
${label ? `<rect x="100" y="100" width="${labelW}" height="52" rx="26" fill="${SOFT}"/>
<text x="${100 + labelW / 2}" y="136" font-family="${FONT}" font-size="30" font-weight="700" fill="${ACCENT}" text-anchor="middle">${esc(label)}</text>` : ''}
<text font-family="${FONT}" font-size="${size}" font-weight="700" fill="${INK}">${titleTspans}</text>
<line x1="100" y1="478" x2="${OGP_W - 100}" y2="478" stroke="${SOFT}" stroke-width="4"/>
<rect x="100" y="502" width="64" height="64" rx="14" fill="${ACCENT}"/>
<text x="132" y="546" font-family="${FONT}" font-size="36" font-weight="700" fill="#fff" text-anchor="middle">計</text>
<text x="184" y="532" font-family="${FONT}" font-size="34" font-weight="700" fill="${INK}">${esc(siteName)}</text>
<text x="184" y="564" font-family="${FONT}" font-size="22" fill="${MUTED}">${esc(tagline)}</text>
<text x="${OGP_W - 100}" y="564" font-family="${FONT}" font-size="22" fill="${MUTED}" text-anchor="end">${esc(host)}</text>
</svg>
`;
}

/** site.config.mjs から、ページごとのOGP画像の一覧（ファイル名とSVG）を作る。 */
export function ogpImages({ site, categories, tools }) {
  const host = new URL(site.baseUrl).host;
  const common = { siteName: site.name, tagline: '無料・登録不要・入力はブラウザの中だけで計算', host };
  return [
    { name: 'top', svg: ogpSvg({ ...common, title: site.name, label: '無料の計算ツール集' }) },
    ...tools.map((t) => ({
      name: t.slug,
      svg: ogpSvg({ ...common, title: t.title, label: categories.find((c) => c.id === t.category)?.name }),
    })),
  ];
}

export const svgHash = (svg) => createHash('sha256').update(svg).digest('hex').slice(0, 16);
