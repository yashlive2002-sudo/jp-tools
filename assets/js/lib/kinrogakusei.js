// 勤労学生控除を使えるかの判定と、減る住民税。2026年分（住民税は令和9年度）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）:
// - 国税庁 No.1175（要件、所得税の控除額27万円、合計所得の要件は令和8年分から89万円以下）
// - 西宮市「令和9年度から適用される税制改正」（住民税も89万円。給与だけなら163万円以下）、「所得控除」（住民税の控除額26万円）、
//   「住民税と所得税の人的控除額の差」（勤労学生は1万円）、「住民税の非課税基準」（合計所得45万円、未成年者は135万円）
import { juminzei, kisoKojo, kyuyoShotoku, shotokuzei } from './nenshu.js';
import { fuyoKojo } from './kabe.js';

/** 合計所得の上限と、勤労以外の所得の上限。 */
export const LIMIT = 890000;
export const OTHER_LIMIT = 100000;
/** 勤労学生控除の額（所得税・住民税）。 */
export const KOJO = [270000, 260000];
/** 給与だけの人が使える年収の上限。 */
export const PAY_LIMIT = 1630000;

const floor1000 = (n) => Math.max(0, Math.floor(n / 1000) * 1000);
const chk = (v, name) => { if (!(Number.isFinite(v) && v >= 0 && v <= 1e8)) throw new Error(`${name}は0円以上、1億円以下で入れてください`); return Math.floor(v); };

/**
 * @param {object} p
 * @param {number} p.pay 給与の年収（非課税の交通費を除く）
 * @param {number} [p.job] 給与以外の、自分で働いて得た所得（業務委託などの収入から経費を引いた額）
 * @param {number} [p.other] 働いて得たものではない所得（株・配当・暗号資産など）
 * @param {number} p.age 12月31日の年齢
 * @param {boolean} [p.school] 対象になる学校の学生・生徒か
 * @param {number} [p.shakai] 自分で払った社会保険料の年額
 */
export function kinrogakusei({ pay = 0, job = 0, other = 0, age, school = true, shakai = 0 }) {
  pay = chk(pay, '給与の年収'); job = chk(job, '自分で働いて得た所得'); other = chk(other, 'そのほかの所得'); shakai = chk(shakai, '社会保険料');
  if (!(Number.isInteger(age) && age >= 15 && age <= 99)) throw new Error('年齢は15〜99歳で入れてください');
  const shotoku = kyuyoShotoku(pay) + job + other;
  const reasons = [];
  if (!school) reasons.push('対象になる学校の学生・生徒ではない');
  if (pay === 0 && job === 0) reasons.push('働いて得た収入がない');
  if (shotoku > LIMIT) reasons.push('合計所得が89万円をこえている');
  if (other > OTHER_LIMIT) reasons.push('働いて得たもの以外の所得が10万円をこえている');
  const ok = reasons.length === 0;
  // 未成年者（12月31日の年齢が17歳以下）は、合計所得135万円以下なら住民税がかからない
  const minor = age < 18 && shotoku <= 1350000;
  const jumin = (use) => (minor ? 0 : juminzei({ shotoku, kojo: 430000 + shakai + (use ? KOJO[1] : 0), diff: 50000 + (use ? 10000 : 0), people: 0 }).total);
  const tax = (use) => shotokuzei(floor1000(shotoku - shakai - kisoKojo(shotoku) - (use ? KOJO[0] : 0)));
  const without = { jumin: jumin(false), shotoku: tax(false) };
  const withKojo = ok ? { jumin: jumin(true), shotoku: tax(true) } : without;
  // 親など（配偶者以外の家族）の控除。給与以外の所得があるときは、同じ合計所得になる給与の年収に直して判定する
  const parent = fuyoKojo({ pay: job || other ? (shotoku ? shotoku + 740000 : 0) : pay, age, relation: 'parent' });
  return { shotoku, ok, reasons, minor, without, with: withKojo, saved: without.jumin - withKojo.jumin + without.shotoku - withKojo.shotoku, parent };
}
