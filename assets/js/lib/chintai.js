// 賃貸の初期費用と、住む期間でならした1か月あたりの負担。DOM に触らない純粋関数。金額は円。
const money = (v, name) => { if (!(Number.isFinite(v) && v >= 0 && v <= 1e7)) throw new Error(`${name}は0円〜1,000万円で入れてください`); return v; };
const times = (v, name) => { if (!(Number.isFinite(v) && v >= 0 && v <= 12)) throw new Error(`${name}は0〜12か月で入れてください`); return v; };

/**
 * @param {object} p
 * @param {number} p.rent 家賃（月） @param {number} [p.kanri] 管理費・共益費（月）
 * @param {number} p.shiki 敷金（か月） @param {number} p.rei 礼金（か月） @param {number} p.chukai 仲介手数料（か月。税込み）
 * @param {number} [p.hosho] 保証会社（家賃＋管理費の何%） @param {number} [p.other] 火災保険・鍵の交換などの合計
 * @param {{y:number,m:number,d:number}} p.move 家賃が始まる日 @param {boolean} [p.nextMonth] 翌月分も先に払う
 */
export function chintai({ rent, kanri = 0, shiki, rei, chukai, hosho = 0, other = 0, move, nextMonth = true }) {
  if (!(rent > 0)) throw new Error('家賃を入れてください');
  money(rent, '家賃'); money(kanri, '管理費'); money(other, '保険・鍵などの合計');
  times(shiki, '敷金'); times(rei, '礼金'); times(chukai, '仲介手数料');
  if (!(Number.isFinite(hosho) && hosho >= 0 && hosho <= 200)) throw new Error('保証会社の割合は0〜200%で入れてください');
  const month = rent + kanri, len = new Date(Date.UTC(move.y, move.m, 0)).getUTCDate(), left = len - move.d + 1;
  if (!(left >= 1 && left <= len)) throw new Error('入居日を入れてください');
  const mul = (a, b) => Math.floor(a * b + 1e-6);
  const items = {
    shiki: mul(rent, shiki), rei: mul(rent, rei), chukai: mul(rent, chukai), hosho: mul(month, hosho / 100),
    daily: Math.floor((month * left) / len), next: nextMonth ? month : 0, other,
  };
  const total = Object.values(items).reduce((a, b) => a + b, 0);
  // 敷金は預けるお金、日割りと翌月分は家賃なので、「入居のときだけの費用」には入れない。
  const once = items.rei + items.chukai + items.hosho + items.other;
  return { items, total, month, left, len, once, times: total / rent };
}
/** years 年住んだときの、1か月あたりの負担（敷金は戻る前提で入れない）。 */
export const perMonth = (r, years) => r.month + r.once / (years * 12);
