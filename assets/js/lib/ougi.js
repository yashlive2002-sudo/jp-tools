// 円・おうぎ形・円すいの展開図。円周率は π のまま（係数を分数で持つ）か、3.14 で計算する。DOM に触らない純粋関数。
import { F, subF, mulF, divF, text, decimal } from './renritsu.js';
const I = (n) => F(BigInt(n)), num = (v) => Number(v.n) / Number(v.d), big = (a, b) => a.n * b.d > b.n * a.d;
export const P314 = F(314n, 100n);
const plus = (v, name) => { if (v.n <= 0n) throw new Error(`${name}は0より大きい数で入れてください`); };
const angleOk = (a) => { if (typeof a === 'number' ? a > 360 + 1e-9 : big(a, I(360))) throw new Error('円1周（中心角360度）より大きくなります。数字を確かめてください'); };

/** 半径 r と中心角 a（度）。arc・area は π の係数。 */
export function sector(r, a) {
  plus(r, '半径'); plus(a, '中心角'); angleOk(a);
  return { r, a, arc: divF(mulF(r, a), I(180)), area: divF(mulF(mulF(r, r), a), I(360)), round: a.n === 360n && a.d === 1n };
}
/**
 * 弧の長さ（kind: 'arc'）か面積（'area'）から中心角。value は、hasPi なら π の係数、そうでなければふつうの数。
 * pi は 'pi' か '314'。π で割り切れない組み合わせのときだけ、中心角を小数（number）で返す。
 */
export function angleOf(kind, r, value, hasPi, pi) {
  plus(r, '半径'); plus(value, kind === 'arc' ? '弧の長さ' : '面積');
  const base = kind === 'arc' ? divF(mulF(value, I(180)), r) : divF(mulF(value, I(360)), mulF(r, r));
  const a = hasPi ? base : pi === '314' ? divF(base, P314) : num(base) / Math.PI; angleOk(a); return a;
}
/** 円すい。r: 底面の半径、l: 母線。side・bottom・all は π の係数、h は高さ、volume は π の係数（小数）。 */
export function cone(r, l) {
  plus(r, '底面の半径'); plus(l, '母線'); if (!big(l, r)) throw new Error('母線は、底面の半径より長くしてください');
  const side = mulF(r, l), bottom = mulF(r, r), h = Math.sqrt(num(subF(mulF(l, l), mulF(r, r))));
  return { r, l, a: divF(mulF(r, I(360)), l), side, bottom, all: F(side.n * bottom.d + bottom.n * side.d, side.d * bottom.d), h, volume: (num(bottom) * h) / 3 };
}
export const dot = (v) => v.toLocaleString('ja-JP', { maximumFractionDigits: 4 });
/** 分数を、割り切れるなら小数、割り切れなければ分数で書く。 */
export const plain = (v) => { const d = decimal(v); return d && !d.startsWith('約') ? d : v.d === 1n ? v.n.toLocaleString('ja-JP') : text(v); };
/** π の係数 k を文字にする。[答え, およその値]。pi が '314' なら、かけた数だけ。 */
export function withPi(k, pi) {
  if (pi === '314') { const v = mulF(k, P314), s = plain(v); return [s.includes('/') ? `約${dot(num(v))}` : s, '']; }
  return [`${k.n === 1n && k.d === 1n ? '' : k.d === 1n ? k.n : `(${text(k)})`}π`, `約${dot(num(k) * Math.PI)}`];
}
/** 図。deg は中心角。base を入れると、円すいの底面の円も横にかく（母線を1としたときの半径）。 */
export function figure(deg, base = 0) {
  const R = 65, x = base ? 85 : 150, y = 80, t = (deg * Math.PI) / 180, f = (n) => Math.round(n * 10) / 10, half = t / 2, d = Math.min(deg, 359.99), e = (d * Math.PI) / 180;
  const path = deg >= 359.99 ? `<circle cx="${x}" cy="${y}" r="${R}" fill="#e6f2ee" stroke="#1f6f5c" stroke-width="1.5"/><path d="M${x} ${y}H${x + R}" stroke="#1f6f5c" stroke-width="1.5"/>`
    : `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#ccc" stroke-dasharray="4 4"/><path d="M${x} ${y}H${x + R}A${R} ${R} 0 ${d > 180 ? 1 : 0} 0 ${f(x + R * Math.cos(e))} ${f(y - R * Math.sin(e))}Z" fill="#e6f2ee" stroke="#1f6f5c" stroke-width="1.5"/>`;
  const label = deg >= 359.99 ? '' : `<text x="${f(x + 34 * Math.cos(half))}" y="${f(y - 34 * Math.sin(half) + 4)}" text-anchor="middle">${dot(Math.round(deg * 10) / 10)}°</text>`;
  const b = f(R * base), circle = base ? `<circle cx="225" cy="${y}" r="${b}" fill="#fff" stroke="#1f6f5c" stroke-width="1.5"/><text x="85" y="164" text-anchor="middle">側面</text><text x="225" y="164" text-anchor="middle">底面</text>` : '';
  return `<svg viewBox="0 0 300 ${base ? 172 : 160}" role="img" aria-label="${base ? '円すいの展開図' : 'おうぎ形の図'}" style="display:block;width:100%;max-width:340px;margin:8px auto;background:#fff" font-size="13" fill="#333">${path}${label}${circle}</svg>`;
}
/** 入力の後ろに付けた単位（cm・度・°・㎠ など）を外す。hasPi の欄では「4π cm」の π も外す。mm や m は、単位の取り違えになるので外さない。 */
export function clean(s, hasPi = false) {
  const t = String(s).normalize('NFKC').trim().replace(/\s*(?:cm2|cm\^2|cm|度|°)$/i, '');
  return hasPi ? t.replace(/\s*π$/, '').replace(/^$/, /π/.test(s) ? '1' : '') : t;
}
export { num };
