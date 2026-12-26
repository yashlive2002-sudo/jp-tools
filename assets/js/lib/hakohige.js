// 四分位数・箱ひげ図・度数分布表。DOM に触らない純粋関数。
// 四分位数は、学校で習う方法（真ん中の値で2つに分け、個数が奇数なら真ん中の値はどちらにも入れない）で出す。
export const fmt = (v) => (Math.round(v * 1e6) / 1e6).toLocaleString('ja-JP', { maximumFractionDigits: 6 }).replace('-', '−');
const mid = (s) => { const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
export function quartiles(xs) {
  if (xs.length < 4) throw new Error('数字を4個以上入れてください');
  if (xs.some((x) => Math.abs(x) > 1e9)) throw new Error('数字は、−10億〜10億で入れてください');
  const s = [...xs].sort((a, b) => a - b), h = Math.floor(s.length / 2), low = s.slice(0, h), high = s.slice(s.length - h), q1 = mid(low), q3 = mid(high), iqr = q3 - q1;
  return { n: s.length, min: s[0], q1, q2: mid(s), q3, max: s.at(-1), iqr, range: s.at(-1) - s[0], low, high, center: s.length % 2 ? s[h] : null, out: s.filter((x) => x < q1 - 1.5 * iqr - 1e-9 || x > q3 + 1.5 * iqr + 1e-9), sorted: s };
}
/** 目盛りに使いやすい幅（1・2・5 × 10のべき）。span を count 個くらいに分ける。 */
export function niceStep(span, count = 6) {
  if (!(span > 0)) return 1;
  const raw = span / count, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m <= 1.0001 ? 1 : m <= 2.0001 ? 2 : m <= 5.0001 ? 5 : 10) * p;
}
/** 度数分布表。width が null なら自動。各階級は「from 以上 to 未満」。 */
export function classes(xs, width = null) {
  const min = Math.min(...xs), max = Math.max(...xs), w = width ?? niceStep(max - min, 6);
  if (!Number.isFinite(w) || w <= 0) throw new Error('階級の幅は、0より大きい数で入れてください');
  const start = Math.floor(min / w + 1e-9) * w, at = (x) => Math.floor((x - start) / w + 1e-9), k = at(max) + 1;
  if (!(k >= 1 && k <= 40)) throw new Error('階級が40個を超えます。階級の幅を大きくしてください');
  const rows = Array.from({ length: k }, (_, i) => ({ from: start + i * w, to: start + (i + 1) * w, count: 0 }));
  for (const x of xs) rows[at(x)].count += 1;
  let sum = 0; for (const r of rows) { sum += r.count; r.rel = r.count / xs.length; r.cum = sum / xs.length; }
  const top = Math.max(...rows.map((r) => r.count));
  return { width: w, rows, top, modes: rows.filter((r) => r.count === top).map((r) => (r.from + r.to) / 2) };
}
/** 目盛りの文字が重ならないように、何個おきに書くか。gap は目盛りの間隔。 */
const every = (vals, gap) => Math.max(1, Math.ceil((Math.max(...vals.map((v) => fmt(v).length)) * 6 + 6) / gap));
const G = '#1f6f5c', f = (n) => Math.round(n * 10) / 10;
/** 箱ひげ図。list は [名前, quartiles の結果] の並び（1つか2つ）。 */
export function boxPlot(list) {
  let lo = Math.min(...list.map(([, q]) => q.min)), hi = Math.max(...list.map(([, q]) => q.max)); if (lo === hi) { lo -= 1; hi += 1; }
  const st = niceStep(hi - lo, 5), a = Math.floor(lo / st + 1e-9) * st, b = Math.ceil(hi / st - 1e-9) * st, x = (v) => f(28 + ((v - a) / (b - a)) * 250), H = 20 + list.length * 46, out = [], n = Math.round((b - a) / st), sk = every([a, b], 250 / n);
  for (let i = 0, v = a; v <= b + st / 2 && i < 12; i += 1, v = a + i * st) out.push(`<path d="M${x(v)} 10V${H}" stroke="#ddd"/>${i % sk ? '' : `<text x="${x(v)}" y="${H + 15}" text-anchor="middle" font-size="11">${fmt(v)}</text>`}`);
  list.forEach(([name, q], i) => { const y = 38 + i * 46; out.push(`<path d="M${x(q.min)} ${y}H${x(q.q1)}M${x(q.q3)} ${y}H${x(q.max)}M${x(q.min)} ${y - 7}V${y + 7}M${x(q.max)} ${y - 7}V${y + 7}" stroke="${G}" stroke-width="1.5"/><rect x="${x(q.q1)}" y="${y - 13}" width="${f(Math.max(0, x(q.q3) - x(q.q1)))}" height="26" fill="#e6f2ee" stroke="${G}" stroke-width="1.5"/><path d="M${x(q.q2)} ${y - 13}V${y + 13}" stroke="#c0392b" stroke-width="2"/>${name ? `<text x="4" y="${y + 4}">${name}</text>` : ''}`); });
  return `<svg viewBox="0 0 300 ${H + 22}" role="img" aria-label="箱ひげ図" style="display:block;width:100%;max-width:420px;margin:8px auto;background:#fff" font-size="13" fill="#333">${out.join('')}</svg>`;
}
export function histogram({ rows, top }) {
  const w = 256 / rows.length, H = 110, skip = every([rows[0].from, rows.at(-1).to], w), y = (c) => f((c / top) * 90);
  const tick = (v, i) => (i % skip ? '' : `<text x="${f(30 + i * w)}" y="${H + 14}" text-anchor="middle" font-size="11">${fmt(v)}</text>`);
  return `<svg viewBox="0 0 300 ${H + 22}" role="img" aria-label="ヒストグラム" style="display:block;width:100%;max-width:420px;margin:8px auto;background:#fff" font-size="12" fill="#333">${rows.map((r, i) => `<rect x="${f(30 + i * w)}" y="${f(H - y(r.count))}" width="${f(w)}" height="${y(r.count)}" fill="#e6f2ee" stroke="${G}"/>${r.count && w > 11 ? `<text x="${f(30 + (i + 0.5) * w)}" y="${f(H - y(r.count) - 3)}" text-anchor="middle" font-size="11">${r.count}</text>` : ''}${tick(r.from, i)}`).join('')}${tick(rows.at(-1).to, rows.length)}<path d="M24 ${H}H292" stroke="#666"/></svg>`;
}
