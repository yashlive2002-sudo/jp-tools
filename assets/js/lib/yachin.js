// 家賃収入の税金（不動産所得。会社員が部屋や家を貸したとき。2026年分）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）: 国税庁 No.1370・1373・1391・2072・2100（耐用年数表）・5404、令和8年分 収支内訳書の書き方（土地の利息と赤字の例）
import { kyuyoZei, LINE } from './fukugyo.js';
import { straightRate, usedLife } from './genka.js';
import { MIN_INCOME, MAX_INCOME } from './nenshu.js';

/** 住宅用の建物の法定耐用年数（No.2100 の表）。鉄骨は骨組みの鉄の厚さで分かれる。 */
export const HOUSES = { wood: ['木造', 22], steel3: ['軽量鉄骨（厚さ3mm以下）', 19], steel4: ['鉄骨（3mm超〜4mm以下）', 27], steel: ['重量鉄骨（4mm超）', 34], rc: ['鉄筋コンクリート（マンションなど）', 47] };
const yen = (v, name, max = 1e10) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(v > max ? `${name}が大きすぎます。単位を確かめてください` : `${name}は0円以上で入れてください`); return Math.floor(v); };

/** 建物の1年分の減価償却費（定額法）。age は買ったときの築年数、months はその年に貸した月数。 */
export function shokyaku({ price, house, age, months = 12 }) {
  yen(price, '建物の値段');
  if (!HOUSES[house]) throw new Error('建物の造りを選んでください');
  if (!Number.isInteger(age) || age < 0 || age > 100) throw new Error('築年数は0〜100年の整数で入れてください');
  const life = usedLife(HOUSES[house][1], age * 12), rate = straightRate(life);
  return { life, rate: rate / 1000, amount: Math.ceil((price * rate * months) / 12000 - 1e-6) };
}

/**
 * costs は経費の合計（利息と減価償却費を除く）。interest は利息の全部、landInterest はそのうち土地を買うための分。
 * aoiro は青色申告特別控除の額（0・10万・55万・65万）。principal は返した元本（税金の計算には入らず、手元に残る額だけに使う）。
 */
export function yachin({ pay, rent, extra = 0, costs = 0, interest = 0, landInterest = 0, depreciation = 0, aoiro = 0, principal = 0, shakai, spouse = false, general = 0, student = 0, other = 0 }) {
  if (!Number.isFinite(pay) || pay < MIN_INCOME || pay > MAX_INCOME) throw new Error('給料の年収は100万〜2,000万円で入れてください');
  rent = yen(rent, '家賃'); extra = yen(extra, '礼金・更新料など'); costs = yen(costs, '経費'); interest = yen(interest, 'ローンの利息'); landInterest = yen(landInterest, '土地の分の利息');
  depreciation = yen(depreciation, '減価償却費'); principal = yen(principal, '返した元本');
  if (landInterest > interest) throw new Error('土地の分の利息は、利息の全部より少なくしてください');
  if (![0, 100000, 550000, 650000].includes(aoiro)) throw new Error('青色申告特別控除を選んでください');
  const income = rent + extra, expense = costs + interest + depreciation, raw = income - expense;
  // 黒字は、青色申告特別控除を黒字の額まで引く。赤字は、土地の利息の分を除いて給与から引ける
  const used = Math.min(aoiro, Math.max(0, raw)), lost = raw < 0 ? Math.min(-raw, landInterest) : 0;
  const shotoku = raw < 0 ? raw + lost + 0 : raw - used;
  const { b, at } = kyuyoZei({ pay, shakai, spouse, general, student, other });
  const before = at(b.shotoku), after = at(Math.max(0, b.shotoku + shotoku));
  const tax = after.tax - before.tax, jumin = after.jumin - before.jumin, cash = income - costs - interest - principal;
  return { income, expense, raw, used, lost, shotoku, tax, jumin, total: tax + jumin, cash, left: cash - tax - jumin, need: shotoku > LINE, small: shotoku > 0 && shotoku <= LINE };
}
