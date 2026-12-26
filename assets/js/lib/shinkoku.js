// 所得税の確定申告が必要かの判定（2026年分）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 国税庁「令和8年分 確定申告特集 申告が必要かなどを調べる」、No.1900、No.2020
import { fromShotoku } from './shotokuzei.js';
const MAN = 10000, chk = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e11) throw new Error(`${name}は0円〜1,000億円で入れてください`); };
/** 給与の人。jobs は同時に働いた勤め先の数（1か2以上）、unadj は年末調整されなかった給与、kojo は所得控除の合計（雑損・医療費・寄附金・基礎控除を除く）。 */
export function kyuyo({ pay, jobs = 1, unadj = 0, other = 0, kojo = 0, special = false }) {
  chk(pay, '給与の年収'); chk(unadj, '年末調整されなかった給与'); chk(other, '給与以外の所得'); chk(kojo, '控除');
  if (jobs > 1 && unadj > pay) throw new Error('年末調整されなかった給与は、給与の年収の合計以下で入れてください');
  if (special) return { need: true, why: 'special' };
  if (pay > 2000 * MAN) return { need: true, why: 'pay' };
  if (jobs <= 1) return other > 20 * MAN ? { need: true, why: 'other' } : { need: false, why: 'small' };
  if (unadj + other <= 20 * MAN) return { need: false, why: 'small2' };
  if (pay - kojo <= 150 * MAN && other <= 20 * MAN) return { need: false, why: 'low' };
  return { need: true, why: 'two' };
}
/** 公的年金の人。省ける条件に当てはまらないときは、税金が残る場合に必要。 */
export function nenkin({ pension, other = 0, foreign = false }) {
  chk(pension, '年金'); chk(other, '年金以外の所得');
  if (!foreign && pension <= 400 * MAN && other <= 20 * MAN) return { need: false, why: 'pension' };
  return { need: 'tax', why: foreign ? 'foreign' : pension > 400 * MAN ? 'pension400' : 'pensionOther' };
}
/** 個人事業などの人。shotoku は所得の合計、kojo は基礎控除以外の控除の合計。 */
export function jigyo({ shotoku, kojo = 0 }) {
  const t = fromShotoku(shotoku, kojo);
  return { need: t.total > 0, why: t.total > 0 ? 'tax' : 'notax', tax: t.total, kazei: t.kazei };
}
