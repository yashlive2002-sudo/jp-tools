// 会社員が副業をしたとき、所得税と住民税がいくら増えるかの目安（2026年分）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）: 国税庁 No.1900（申告が必要な人）・No.1906・No.1500（雑所得）、中野区・西宮市（住民税の申告と納め方）。税率と控除は nenshu.js・shotokuzei.js と同じ。
import { calcNenshu, kyuyoShotoku, haigushaKojo, juminzei, MIN_INCOME, MAX_INCOME } from './nenshu.js';
import { kiso, incomeTax } from './shotokuzei.js';
import { choseiKojo } from './kojo.js';
import { kyuyo as shinkoku } from './shinkoku.js';

export const LINE = 200000;
const chk = (v, lo, hi, name) => { if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`${name}は${(lo / 10000).toLocaleString('ja-JP')}万〜${(hi / 10000).toLocaleString('ja-JP')}万円で入れてください`); return Math.floor(v); };

/** 本業の給与に、ほかの所得を足したときの税額を出す関数（at）。b は本業だけの計算。 */
export function kyuyoZei({ pay, shakai, spouse = false, general = 0, student = 0, child = 0, other = 0 }) {
  const b = calcNenshu({ income: pay, pref: '東京都', age: 'under40', spouse, general, student, child, other, shakaiPaid: shakai });
  const people = (spouse ? 1 : 0) + general + student + child;
  const at = (shotoku) => {
    const [hs, hj, hd] = spouse ? haigushaKojo(shotoku) : [0, 0, 0], kojo = b.shakai + hs + b.fuyo[0] + other;
    const kojoJ = b.shakai + 430000 + hj + b.fuyo[1] + other, diff = 50000 + hd + general * 50000 + student * 180000;
    return { kojo, tax: incomeTax(Math.max(0, shotoku - kiso(shotoku) - kojo)).total, jumin: juminzei({ shotoku, kojo: kojoJ, diff, people }).total };
  };
  return { b, at };
}

/** type: gyomu=報酬・売上（経費を引く） / baito=給与。sales=副業の収入、cost=経費、withheld=副業から引かれた所得税、shakai=本業の社会保険料（省くと東京の協会けんぽ・40歳未満の目安）。 */
export function fukugyo({ pay, type = 'gyomu', sales, cost = 0, withheld = 0, shakai, spouse = false, general = 0, student = 0, child = 0, other = 0 }) {
  pay = chk(pay, MIN_INCOME, MAX_INCOME, '本業の年収'); sales = chk(sales, 0, 1e7, '副業の収入'); cost = chk(cost, 0, 1e9, '経費'); withheld = chk(withheld, 0, 1e7, '引かれた所得税');
  if (withheld > sales) throw new Error('引かれた所得税は、副業の収入以下で入れてください');
  if (type !== 'gyomu' && type !== 'baito') throw new Error('副業の種類を選んでください');
  const { b, at } = kyuyoZei({ pay, shakai, spouse, general, student, child, other }), under23 = student + child > 0;
  // 赤字は、給与とは相殺しない（雑所得として扱う）
  const gain = type === 'gyomu' ? Math.max(0, sales - cost) : kyuyoShotoku(pay + sales) - choseiKojo(pay + sales, under23) - b.shotoku;
  const before = at(b.shotoku), after = at(b.shotoku + gain);
  const tax = after.tax - before.tax, jumin = after.jumin - before.jumin;
  const need = shinkoku(type === 'gyomu' ? { pay, other: gain } : { pay: pay + sales, jobs: 2, unadj: sales, kojo: before.kojo }).need;
  const paid = need ? tax : 0; // 申告しなければ、所得税は増えない（引かれた分は戻らない）
  const cash = sales - (type === 'gyomu' ? cost : 0);
  return { gain, tax, jumin, need, before, after, shakai: b.shakai, total: paid + jumin, due: tax - withheld, net: cash - jumin - (need ? tax : withheld), all: tax + jumin };
}
