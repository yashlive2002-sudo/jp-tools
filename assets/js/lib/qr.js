// QRコード（モデル2、JIS X 0510 / ISO/IEC 18004）を作る。DOM に触らない純粋関数。依存なし。
// 文字は UTF-8 のバイトモードで入れる。型番は1〜20、誤り訂正は L・M・Q・H。

/** 型番1〜20の [ブロックあたりの誤り訂正コード数, ブロック数]。 */
const ECC = {
  L: [[7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8]],
  M: [[10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16]],
  Q: [[13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30], [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20]],
  H: [[17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28], [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25]],
};
const FORMAT = { L: 1, M: 0, Q: 3, H: 2 };
export const MAX_VERSION = 20;

const align = (v) => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, last = v * 4 + 10, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2; return [6, ...Array.from({ length: n - 1 }, (_, i) => last - step * (n - 2 - i))]; };
/** データと誤り訂正に使えるモジュール数。 */
function rawModules(v) {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
  return r;
}
const dataBytes = (v, ec) => Math.floor(rawModules(v) / 8) - ECC[ec][0][v - 1] * ECC[ec][1][v - 1];
export const capacity = (v, ec) => dataBytes(v, ec) - (v < 10 ? 2 : 3);

// ガロア体 GF(256)、原始多項式 0x11D
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function remainder(data, degree) {
  let gen = [1];
  for (let i = 0; i < degree; i++) { const g = [...gen, 0]; gen.forEach((c, j) => { g[j + 1] ^= mul(c, EXP[i]); }); gen = g; }
  const r = new Array(degree).fill(0);
  for (const b of data) { const f = b ^ r.shift(); r.push(0); if (f) for (let j = 0; j < degree; j++) r[j] ^= mul(gen[j + 1], f); }
  return r;
}
const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2,
  (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];

function codewords(bytes, v, ec) {
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
  const cap = dataBytes(v, ec) * 8;
  put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
  for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) put(p, 8);
  const data = Array.from({ length: cap / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((a, b) => a * 2 + b, 0));
  // ブロックに分けて、誤り訂正を付け、1つずつ交互に並べる
  const n = ECC[ec][1][v - 1], e = ECC[ec][0][v - 1], short = Math.floor(data.length / n), longs = data.length % n, blocks = [];
  for (let i = 0, k = 0; i < n; i++) { const len = short + (i >= n - longs ? 1 : 0), d = data.slice(k, k + len); k += len; blocks.push([d, remainder(d, e)]); }
  const out = [];
  for (let i = 0; i <= short; i++) for (const [d] of blocks) if (i < d.length) out.push(d[i]);
  for (let i = 0; i < e; i++) for (const [, r] of blocks) out.push(r[i]);
  return out;
}

function penalty(m) {
  const n = m.length;
  let p = 0, dark = 0;
  const line = (get) => {
    for (let i = 0; i < n; i++) {
      let run = 1, s = '';
      for (let j = 0; j < n; j++) {
        s += get(i, j);
        if (j && get(i, j) === get(i, j - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
      }
      for (const pat of ['10111010000', '00001011101']) for (let k = s.indexOf(pat); k >= 0; k = s.indexOf(pat, k + 1)) p += 40;
    }
  };
  line((i, j) => m[i][j]); line((i, j) => m[j][i]);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; }
  return p + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
}

/** 文字列 → { version, mask, size, modules: 0/1 の二次元配列 }。mask を渡すと、その模様に固定する。 */
export function encode(text, ec = 'M', fixedMask) {
  if (!(ec in ECC)) throw new Error('誤り訂正レベルを選んでください');
  const bytes = [...new TextEncoder().encode(text)];
  if (!bytes.length) throw new Error('文字を入れてください');
  let v = 1;
  while (v <= MAX_VERSION && capacity(v, ec) < bytes.length) v++;
  if (v > MAX_VERSION) throw new Error(`文字が多すぎます（この設定では${capacity(MAX_VERSION, ec)}バイト、日本語で約${Math.floor(capacity(MAX_VERSION, ec) / 3)}文字まで）`);
  const n = v * 4 + 17, m = Array.from({ length: n }, () => new Array(n).fill(0)), fn = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (r, c, x) => { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = x ? 1 : 0; fn[r][c] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(r + y, c + x, d !== 2 && d !== 4); }
  const pos = align(v), end = pos.length - 1;
  pos.forEach((r, i) => pos.forEach((c, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === end) || (i === end && j === 0)) return;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(r + y, c + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  }));
  const format = (mask) => {
    const d = FORMAT[ec] * 8 + mask;
    let rem = d; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const b = ((d << 10) | rem) ^ 0x5412, bit = (i) => (b >> i) & 1;
    for (let i = 0; i <= 5; i++) set(i, 8, bit(i));
    set(7, 8, bit(6)); set(8, 8, bit(7)); set(8, 7, bit(8));
    for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i));
    for (let i = 0; i < 8; i++) set(8, n - 1 - i, bit(i));
    for (let i = 8; i < 15; i++) set(n - 15 + i, 8, bit(i));
    set(n - 8, 8, 1);
  };
  format(0);
  if (v >= 7) {
    let rem = v; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
    const b = (v << 12) | rem;
    for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), k = Math.floor(i / 3); set(k, a, (b >> i) & 1); set(a, k, (b >> i) & 1); }
  }
  const cw = codewords(bytes, v, ec);
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
      const c = right - j, r = ((right + 1) & 2) === 0 ? n - 1 - k : k;
      if (!fn[r][c]) { m[r][c] = i < cw.length * 8 ? (cw[i >> 3] >> (7 - (i & 7))) & 1 : 0; i++; }
    }
  }
  const apply = (mask) => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!fn[r][c] && MASKS[mask](r, c) === 0) m[r][c] ^= 1; };
  let best = fixedMask ?? 0;
  if (fixedMask === undefined) {
    let min = Infinity;
    for (let k = 0; k < 8; k++) { apply(k); format(k); const p = penalty(m); if (p < min) { min = p; best = k; } apply(k); }
  }
  apply(best); format(best);
  return { version: v, mask: best, size: n, modules: m };
}
/** 余白（4モジュール）つきの SVG。 */
export function svg({ size, modules }, color = '#000', margin = 4) {
  const s = size + margin * 2;
  const d = modules.map((row, r) => row.map((x, c) => (x ? `M${c + margin} ${r + margin}h1v1h-1z` : '')).join('')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${s}v${s}H0z"/><path fill="${color}" d="${d}"/></svg>`;
}
const esc = (s) => s.replace(/([\\;,:"])/g, '\\$1');
/** コードは作れるが、つながらないかもしれない入力への注意（なければ空の配列）。 */
export function wifiNotes({ ssid, pass, type = 'WPA' }) {
  const notes = [], secret = type === 'nopass' ? '' : pass;
  const edge = (s) => s !== s.trim();
  if (edge(ssid)) notes.push('ネットワーク名の前か後ろに空白があります。ルーターの表示どおりか確かめてください。');
  if (edge(secret)) notes.push('パスワードの前か後ろに空白があります。コピーしたときに混じっていないか確かめてください。');
  if (secret && /[^\x20-\x7e]/.test(secret.trim())) notes.push('パスワードに全角の文字などが混じっています。ふつうは半角の英数字と記号です。');
  else if (type === 'WPA' && secret && !/^[0-9a-fA-F]{64}$/.test(secret) && (secret.length < 8 || secret.length > 63)) notes.push(`WPAのパスワードは8〜63文字です（今は${secret.length}文字）。`);
  return notes;
}
/** Wi-Fi に接続するための文字列。 */
export function wifi({ ssid, pass, type = 'WPA', hidden = false }) {
  if (!ssid) throw new Error('ネットワーク名（SSID）を入れてください');
  if (type !== 'nopass' && !pass) throw new Error('パスワードを入れてください');
  return `WIFI:T:${type};S:${esc(ssid)};${type === 'nopass' ? '' : `P:${esc(pass)};`}${hidden ? 'H:true;' : ''};`;
}
