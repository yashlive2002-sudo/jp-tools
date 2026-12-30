// 公的年金等の源泉徴収票の金額を読み解く（2026年分）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）: 日本年金機構「令和8年分 公的年金等の源泉徴収票」（各欄の意味）、
// 「『令和8年分公的年金等の源泉徴収票』の送付について」（税額の計算、確定申告がいらない人）、よくある質問（源泉徴収が始まる額）。
import { kanpu } from './kanpu.js';

/** 所得税が引かれ始める年金の額（65歳以上、65歳未満）。 */
export const START = { 2026: [2050000, 1550000], 2027: [2140000, 1640000] };
/** 年金だけなら確定申告がいらない上限。 */
export const FREE = 4000000;

/** spouse は配偶者の欄（false / true：一般 / 'old'：老人）。jumin は1年に引かれた住民税（分からなければ null）。 */
export function readNenkinhyo({ shiharai, gensen, shakai = 0, jumin = null, senior = true, spouse = false }) {
  for (const [v, n] of [[shiharai, '支払金額'], [gensen, '源泉徴収税額'], [shakai, '社会保険料の額'], [jumin ?? 0, '住民税']]) if (!Number.isInteger(v) || v < 0 || v > 1e8) throw new Error(`「${n}」は、0以上の整数（円）で入れてください`);
  if (!shiharai) throw new Error('「支払金額」を入れてください');
  if (gensen + shakai + (jumin ?? 0) > shiharai) throw new Error('引かれた額の合計が、支払金額より大きくなっています。欄を確かめてください');
  const r = kanpu({ shiharai, gensen, pension: { senior, shakai, spouse } }), nokori = shiharai - gensen - shakai;
  return { nokori, tedori: jumin === null ? null : nokori - jumin, shotoku: r.ato, kazei: r.kazei, tax: r.tax, diff: gensen - r.tax, below: shiharai < START[2026][senior ? 0 : 1], free: shiharai <= FREE };
}
