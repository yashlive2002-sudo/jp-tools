// 2つの文章の違い（行ごとの差分と、変わった行の中の文字の差分）。DOM に触らない純粋関数。
/** 配列どうしの差分。[種類, 値] の配列。種類は '='・'-'（前だけ）・'+'（後だけ）。 */
export function diff(a, b) {
  let s = 0, e = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s++;
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const x = a.slice(s, a.length - e), y = b.slice(s, b.length - e), n = x.length, m = y.length, out = a.slice(0, s).map((v) => ['=', v]);
  if (n * m > 9e6) out.push(...x.map((v) => ['-', v]), ...y.map((v) => ['+', v])); // 大きすぎるときは、まとめて入れ替えとして扱う
  else {
    const w = m + 1, t = new Uint16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * w + j] = x[i] === y[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && x[i] === y[j]) { out.push(['=', x[i]]); i++; j++; } else if (j >= m || (i < n && t[(i + 1) * w + j] >= t[i * w + j + 1])) out.push(['-', x[i++]]); else out.push(['+', y[j++]]);
    }
  }
  return out.concat(a.slice(a.length - e).map((v) => ['=', v]));
}
const merge = (parts) => parts.reduce((o, [k, v]) => { if (o.at(-1)?.[0] === k) o.at(-1)[1] += v; else o.push([k, v]); return o; }, []);
/** 行の差分。消えた行と増えた行が並ぶところは、組にして文字の差分も付ける。{ type: '='|'-'|'+', parts: [[種類, 文字列]] } */
export function compare(before, after, { ignoreSpace = false } = {}) {
  const lines = (s) => String(s).replace(/\r\n?/g, '\n').split('\n').map((l) => (ignoreSpace ? l.trim().replace(/[ \t\u3000]+/g, ' ') : l));
  const d = diff(lines(before), lines(after)), rows = [];
  for (let i = 0; i < d.length;) {
    if (d[i][0] === '=') { rows.push({ type: '=', parts: [['=', d[i][1]]] }); i++; continue; }
    const del = [], add = [];
    while (i < d.length && d[i][0] !== '=') { (d[i][0] === '-' ? del : add).push(d[i][1]); i++; }
    const dr = [], ar = [];
    for (let k = 0; k < Math.max(del.length, add.length); k++) {
      if (k < del.length && k < add.length) {
        const c = merge(diff([...del[k]], [...add[k]]));
        dr.push({ type: '-', parts: c.filter(([t]) => t !== '+') }); ar.push({ type: '+', parts: c.filter(([t]) => t !== '-') });
      } else if (k < del.length) dr.push({ type: '-', parts: [['-', del[k]]] }); else ar.push({ type: '+', parts: [['+', add[k]]] });
    }
    rows.push(...dr, ...ar);
  }
  return { rows, removed: rows.filter((r) => r.type === '-').length, added: rows.filter((r) => r.type === '+').length };
}
