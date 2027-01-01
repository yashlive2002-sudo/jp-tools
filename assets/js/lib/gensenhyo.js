// 給与所得の源泉徴収票の金額を読み解く。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）:
// - 国税庁「令和8年分 給与所得の源泉徴収票等の法定調書の作成と提出の手引」（各欄に書く内容）
// - 国税庁 No.2260（所得税の税率）、No.2662（年末調整の年税額。住宅ローン控除を引いてから102.1%、100円未満切り捨て）
import { incomeTax } from './shotokuzei.js';

/**
 * @param {number} shiharai 支払金額
 * @param {number|null} ato 給与所得控除後の金額（調整控除後）。年末調整をしていないと空欄（null）
 * @param {number|null} kojo 所得控除の額の合計額。年末調整をしていないと空欄（null）
 * @param {number} gensen 源泉徴収税額
 * @param {number} shakai 社会保険料等の金額
 * @param {number} loan 住宅借入金等特別控除の額
 * @param {number|null} jumin 住民税の年税額（決定通知書の額）。入れなければ手取りは出さない
 */
export function readGensenhyo({ shiharai, ato = null, kojo = null, gensen, shakai = 0, loan = 0, jumin = null }) {
  const check = (v, name) => { if (!Number.isInteger(v) || v < 0 || v > 1e10) throw new Error(`「${name}」は、0以上の整数（円）で入れてください`); };
  check(shiharai, '支払金額'); check(gensen, '源泉徴収税額'); check(shakai, '社会保険料等の金額'); check(loan, '住宅借入金等特別控除の額');
  if (shiharai === 0) throw new Error('「支払金額」を入れてください');
  if (gensen > shiharai) throw new Error('「源泉徴収税額」が支払金額より大きくなっています。欄を確かめてください');
  if (shakai > shiharai * 2) throw new Error('「社会保険料等の金額」が大きすぎます。欄を確かめてください');
  if (jumin !== null) check(jumin, '住民税の年税額');
  if (jumin !== null && jumin > shiharai) throw new Error('「住民税の年税額」が支払金額より大きくなっています。1年分の額を入れてください');
  const nokori = shiharai - shakai - gensen;
  const tedori = jumin === null ? null : nokori - jumin;
  if ((ato === null) !== (kojo === null)) throw new Error('「給与所得控除後の金額」と「所得控除の額の合計額」は、両方入れるか、両方空欄にしてください');
  if (ato === null) return { adjusted: false, nokori, tedori };
  check(ato, '給与所得控除後の金額'); check(kojo, '所得控除の額の合計額');
  if (ato > shiharai) throw new Error('「給与所得控除後の金額」が支払金額より大きくなっています。欄の順番を確かめてください');
  const t = incomeTax(Math.max(0, ato - kojo));
  const tax = Math.floor((Math.max(0, t.base - loan) * 1021) / 100000) * 100;
  return { adjusted: true, nokori, tedori, hikareta: shiharai - ato, kazei: t.kazei, rate: t.kazei ? t.rate : 0, base: t.base, tax, diff: gensen - tax };
}

/** 欄に写した（貼り付けた）金額を読む。「5,000,000円」「¥88,300」「500万」など。空欄は null、読めない形は NaN。 */
export function readKingaku(text) {
  const t = String(text).normalize('NFKC').replace(/[,、\s¥\\円]/g, '');
  if (t === '') return null;
  if (/^\d+$/.test(t)) return Number(t);
  const m = t.match(/^(\d+(?:\.\d{1,4})?)万(\d{0,4})$/);
  if (!m || (m[1].includes('.') && m[2])) return NaN;
  return Math.round(Number(m[1]) * 10000) + Number(m[2]);
}
