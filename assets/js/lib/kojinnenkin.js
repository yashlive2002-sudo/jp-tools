// 個人年金保険（保険料を自分で払い、自分で受け取るもの）の税金の目安。DOM に触らない純粋関数。金額は円。2026年分の税率と控除。
// 出典（2026年12月に原文を確認）: 国税庁 No.1610（雑所得・源泉徴収・一時金）、「高齢者と税（年金と税）」（必要経費の式）、No.1900（20万円）。一時所得の式（50万円を引いて2分の1）は manki.js と同じ。
// 必要経費の割合は、東京国税局の文書回答（2023年6月5日）の計算例と同じく、小数点第3位以下を切り上げる。
import { fukugyo } from './fukugyo.js';
import { nenkinShotoku, fromShotoku } from './shotokuzei.js';
import { juminzei } from './nenshu.js';

/** 差がこの額以上だと、支払いのときに 10.21% が引かれる。 */
export const GENSEN_LINE = 250000;
const LINE = 200000;
const yen = (v, name, max = 1e8) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}は0〜${(max / 10000).toLocaleString('ja-JP')}万円で入れてください`); };

/** 必要経費の割合（小数2位まで、第3位以下は切り上げ）。1を超えない。 */
export const wariai = (paid, total) => Math.min(1, Math.max(0, Math.ceil((paid * 100) / total - 1e-9)) / 100);

/** 所得が extra 増えたときの税金。cross は、住民税がかからない人が、かかるようになるか。base は { kind:'kyuyo', pay } か { kind:'nenkin', income, senior, shakai }。 */
export function addTax(base, extra) {
  if (base.kind === 'kyuyo') { const r = fukugyo({ pay: base.pay, sales: extra }); return { tax: r.need ? r.tax : 0, full: r.tax, jumin: r.jumin, need: r.need }; }
  yen(base.income, '公的年金の額'); yen(base.shakai ?? 0, '社会保険料');
  const s = nenkinShotoku(base.income, base.senior), shakai = base.shakai ?? 0;
  const at = (x) => ({ tax: fromShotoku(x, shakai).total, jumin: juminzei({ shotoku: x, kojo: shakai + 430000, diff: 50000, people: 0 }).total });
  const a = at(s), b = at(s + extra), full = b.tax - a.tax;
  // 公的年金が400万円以下で、ほかの所得が20万円以下なら、所得税の申告はいらない
  const need = (extra > LINE || base.income > 4000000) && full > 0;
  return { tax: need ? full : 0, full, jumin: b.jumin - a.jumin, need, cross: a.jumin === 0 && b.jumin > 0 };
}

/** paid=払った保険料の総額、yearly=1年の年金額、years=受け取る年数（確定年金）、lump=受け取り始めに一括で受け取る場合の額（0なら比べない）。 */
export function kojinnenkin({ paid, yearly, years, base, lump = 0 }) {
  yen(paid, '保険料の総額'); yen(yearly, '1年の年金額', 1e7); yen(lump, '一括で受け取る額', 2e7);
  if (!yearly) throw new Error('1年の年金額を入れてください');
  if (!Number.isInteger(years) || years < 1 || years > 40) throw new Error('受け取る年数は1〜40の整数で入れてください');
  const total = yearly * years, ratio = wariai(paid, total), keihi = Math.floor(yearly * ratio), shotoku = Math.floor(yearly) - keihi;
  const gensen = shotoku >= GENSEN_LINE ? Math.floor((shotoku * 1021) / 10000) : 0, t = addTax(base, shotoku);
  const yearTax = t.tax + t.jumin;
  const out = { total, ratio, keihi, shotoku, gensen, ...t, yearTax, net: Math.floor(yearly) - yearTax, sumTax: yearTax * years, sumNet: total - yearTax * years, due: t.need ? t.tax - gensen : 0 };
  if (lump) { const half = Math.floor(Math.max(0, lump - paid - 500000) / 2), l = addTax(base, half); out.lump = { half, tax: l.tax + l.jumin, net: lump - l.tax - l.jumin }; }
  return out;
}
