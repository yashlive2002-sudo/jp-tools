// 医療費控除とセルフメディケーション税制。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認）:
// - 国税庁 No.1120（医療費控除の式・200万円の上限・総所得金額等の5%・補てん金の扱い）
// - 国税庁 No.1129・No.1131（セルフメディケーション税制：12,000円を超える分、88,000円まで、選択適用）
// - 税率は国税庁 No.2260（復興特別所得税などを合わせて2.1%。nenshu.js の shotokuzei）
import { shotokuzei } from './nenshu.js';

export const MAX_DEDUCTION = 2000000;
export const SELF_FLOOR = 12000;
export const SELF_MAX = 88000;

const money = (n, name) => {
  if (!Number.isFinite(n) || n < 0 || n > 1e9) throw new Error(`${name}は0円〜10億円で入れてください`);
  return Math.floor(n);
};

/**
 * 医療費控除の額。
 * @param {number} p.paid その年に支払った医療費の合計
 * @param {number} p.reimbursed 保険金・高額療養費などで補てんされる額（対象の医療費を超える分は除く）
 * @param {number} p.shotoku 総所得金額等（給与だけなら給与所得控除後の金額）
 */
export function iryohiKojo({ paid, reimbursed = 0, shotoku }) {
  const p = money(paid, '医療費');
  const r = money(reimbursed, '補てんされる金額');
  if (!Number.isFinite(shotoku) || shotoku < 0) throw new Error('所得は0円以上で入れてください');
  const net = Math.max(p - r, 0);
  const threshold = shotoku < 2000000 ? Math.floor(shotoku / 20) : 100000;
  return { net, threshold, deduction: Math.min(Math.max(net - threshold, 0), MAX_DEDUCTION) };
}

/** セルフメディケーション税制の控除額。 */
export function selfMedKojo({ paid, reimbursed = 0 }) {
  const net = Math.max(money(paid, '対象の市販薬の購入額') - money(reimbursed, '補てんされる金額'), 0);
  return Math.min(Math.max(net - SELF_FLOOR, 0), SELF_MAX);
}

const floor1000 = (n) => Math.max(0, Math.floor(n / 1000) * 1000);

/** 住民税の調整控除（扶養がない人の額）。課税所得が5万円より小さくなると、この控除も減る。 */
const chosei = (kazei) => Math.min(kazei, 50000) * 0.05;

/**
 * 控除で減る税金の目安。kazei は医療費控除を引く前の所得税の課税所得。
 * 住民税は基礎控除が所得税より小さく、課税所得が別になるので juminKazei で受け取る。
 * 税率10%として、控除額（住民税の課税所得が上限）の10%。
 */
export function genzei({ kazei, juminKazei = kazei, deduction }) {
  if (!Number.isFinite(kazei) || kazei < 0) throw new Error('課税される所得は0円以上で入れてください');
  const base = floor1000(kazei);
  const shotokuzeiBefore = shotokuzei(base);
  const shotokuzeiAfter = shotokuzei(floor1000(base - deduction));
  const shotoku = shotokuzeiBefore - shotokuzeiAfter;
  const before = floor1000(juminKazei), after = Math.max(0, before - deduction);
  const jumin = Math.max(0, Math.floor((before - after) / 10 - (chosei(before) - chosei(after))));
  return { shotoku, jumin, total: shotoku + jumin };
}
