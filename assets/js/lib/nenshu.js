// 会社員の年収（額面）から、手取りの年額を求める。DOM に触らない純粋関数。金額は円。
// 社会保険料は tedori.js（令和8年度の料率）を使い、所得税は年末調整と同じ年税額、住民税は「その年収に対して翌年度にかかる額」の目安。
//
// 出典（2026年12月に確認）:
// - 給与所得控除・所得税法別表第五: 国税庁 No.1410、「令和8年分 年末調整のしかた」（令和8年分・令和9年分）
// - 基礎控除: 国税庁 No.1199（令和8年分・令和9年分）／配偶者控除 No.1191／扶養控除 No.1180／税率 No.2260
// - 標準賞与額: 日本年金機構「従業員に賞与を支給したときの手続き」
// - 住民税: 標準税率（所得割10%、均等割4,000円＋森林環境税1,000円）、調整控除、非課税の基準は自治体の案内を検索で確認。
//   老人扶養控除（38万円、同居老親等45万円）と人的控除の差（10万円・13万円）は、西宮市「住民税と所得税の人的控除額の差」（令和8年度以降）の原文で確認。
//   市区町村で違う部分（均等割の上乗せ、非課税の基準額）があるため、住民税は「目安」。
import { calcTedori, halfPremium, kumiaiPremium, kumiaiRate, koyoPremium, KENPO_RATES_R8, KAIGO_RATE, SHIENKIN_RATE, KOSEI_NENKIN_RATE, KOYO_RATES_R8 } from './tedori.js';
import { choseiKojo, haigushaTokubetsu, seimeiKojo } from './kojo.js';

export const MIN_INCOME = 1000000;
/** 給与が2,000万円を超えると年末調整の対象外になり、控除の段階も変わるため、ここまでにする。 */
export const MAX_INCOME = 20000000;
/** 標準賞与額の上限。健康保険は年度の累計、厚生年金は1か月（1回）あたり。 */
export const KENPO_BONUS_CAP = 5730000;
export const NENKIN_BONUS_CAP = 1500000;
/** 住民税の均等割（標準4,000円）と森林環境税（1,000円）。 */
export const KINTOWARI = 5000;

/** 給与所得の金額（令和8年分・令和9年分）。660万円未満は別表第五の4,000円きざみに合わせる。 */
export function kyuyoShotoku(income) {
  const a = Math.floor(income);
  if (a < 741000) return 0;
  if (a < 2191000) return a - 740000;
  if (a < 2193000) return 1451000;
  if (a < 2196000) return 1453000;
  if (a < 2200000) return 1456000;
  const s = a - (a % 4000);
  if (a < 3600000) return (s * 7) / 10 - 80000;
  if (a < 6600000) return (s * 8) / 10 - 440000;
  if (a < 8500000) return Math.floor((a * 9) / 10) - 1100000;
  return a - 1950000;
}

/** 所得税の基礎控除（令和8年分・令和9年分、合計所得2,350万円以下）。 */
export function kisoKojo(shotoku) {
  return shotoku <= 4890000 ? 1040000 : shotoku <= 6550000 ? 670000 : 620000;
}

/** 配偶者控除（70歳未満の配偶者）。[所得税, 住民税, 人的控除額の差] */
export function haigushaKojo(shotoku) {
  if (shotoku <= 9000000) return [380000, 330000, 50000];
  if (shotoku <= 9500000) return [260000, 220000, 40000];
  if (shotoku <= 10000000) return [130000, 110000, 20000];
  return [0, 0, 0];
}

/** 配偶者控除（12月31日に70歳以上の配偶者。老人控除対象配偶者）。[所得税, 住民税, 人的控除額の差] */
export function rojinHaigusha(shotoku) {
  if (shotoku <= 9000000) return [480000, 380000, 100000];
  if (shotoku <= 9500000) return [320000, 260000, 60000];
  if (shotoku <= 10000000) return [160000, 130000, 30000];
  return [0, 0, 0];
}

/** 扶養控除（1人あたり）。[所得税, 住民税, 人的控除額の差] */
export const FUYO = {
  general: [380000, 330000, 50000], // 16〜18歳、23〜69歳
  student: [630000, 450000, 180000], // 19〜22歳（特定扶養親族）
  elder: [480000, 380000, 100000], // 70歳以上（老人扶養親族）
  elderHome: [580000, 450000, 130000], // 70歳以上で同居の親・祖父母（同居老親等）
};

/** 課税所得（1,000円未満切り捨て済み）に対する所得税と、2.1%の付加税を合わせた年税額（100円未満切り捨て）。 */
export function shotokuzei(kazei) {
  const [rate, sub] = kazei < 1950000 ? [5, 0] : kazei < 3300000 ? [10, 97500] : kazei < 6950000 ? [20, 427500]
    : kazei < 9000000 ? [23, 636000] : kazei < 18000000 ? [33, 1536000] : [40, 2796000];
  const base = Math.floor((kazei * rate) / 100) - sub;
  return Math.floor((base * 1021) / 100000) * 100;
}

const floor1000 = (n) => Math.max(0, Math.floor(n / 1000) * 1000);

/** 住民税（年額の目安）。people は扶養している人の数（配偶者と16歳未満を含む）。 */
export function juminzei({ shotoku, kojo, diff, people }) {
  // 非課税の基準は、生活保護の1級地（東京23区など）の額。ほかの地域ではこれより低いことがある。
  const base = 350000 * (people + 1) + 100000;
  if (shotoku <= base + (people ? 210000 : 0)) return { total: 0, shotokuwari: 0, kintowari: 0 };
  if (shotoku <= base + (people ? 320000 : 0)) return { total: KINTOWARI, shotokuwari: 0, kintowari: KINTOWARI };
  const kazei = floor1000(shotoku - kojo);
  // 調整控除のもとになる額（この3%を市区町村民税、2%を都道府県民税から引く）
  const adj = kazei <= 2000000 ? Math.min(diff, kazei) : Math.max(diff - (kazei - 2000000), 50000);
  const part = (rate, a) => Math.max(0, Math.floor((kazei * rate - adj * a) / 10000) * 100);
  const city = part(6, 3), prefecture = part(4, 2), shotokuwari = city + prefecture;
  return { total: shotokuwari + KINTOWARI, shotokuwari, kintowari: KINTOWARI, kazei, city, prefecture, chosei: Math.floor(adj * 5 / 100), kojo };
}

/** 賞与1回分ずつの社会保険料の合計。年額 bonus を times 回に等分して払うとみなす。 */
export function bonusPremium({ bonus, times, pref, kumiai, age, koyo = 'general', prior = 0 }) {
  const withKaigo = age === '40to64';
  // 健康保険組合は入れた料率、協会けんぽは都道府県の料率（どちらも上限の573万円は同じ）
  const percent = kumiai ? kumiaiRate(kumiai, withKaigo) : null;
  let kenko = 0, shienkin = 0, nenkin = 0, koyoTotal = 0, left = Math.max(0, KENPO_BONUS_CAP - prior);
  for (let i = 0; i < times; i++) {
    const pay = Math.floor(bonus / times) + (i < bonus % times ? 1 : 0);
    const std = Math.floor(pay / 1000) * 1000;
    const k = Math.min(std, left);
    left -= k;
    kenko += kumiai ? kumiaiPremium(k, percent, kumiai.basis) : halfPremium(k, KENPO_RATES_R8[pref] + (withKaigo ? KAIGO_RATE : 0));
    shienkin += halfPremium(k, SHIENKIN_RATE);
    if (age !== '70over') nenkin += halfPremium(Math.min(std, NENKIN_BONUS_CAP), KOSEI_NENKIN_RATE);
    koyoTotal += koyoPremium(pay, KOYO_RATES_R8[koyo]);
  }
  return { kenko, shienkin, nenkin, koyo: koyoTotal };
}

const count = (n, name) => {
  if (!Number.isInteger(n) || n < 0 || n > 10) throw new Error(`${name}は0〜10人の整数で入れてください`);
};

/**
 * 年収から手取りの年額を計算する。
 * @param {object} p
 * @param {number} p.income 年収（額面。賞与を含み、非課税の通勤手当は含まない）
 * @param {number} [p.bonus] そのうち賞与の年額
 * @param {number} [p.times] 賞与の回数（1〜3）
 * @param {string} [p.pref] 勤務先の都道府県（協会けんぽ。kumiai を渡すときは不要）
 * @param {{basis:'self'|'total', kenko:number, kaigo?:number}} [p.kumiai] 健康保険組合の料率（%。tedori.js と同じ）
 * @param {'under40'|'40to64'|'65to69'|'70over'} p.age
 * @param {boolean} [p.spouse] 配偶者控除の対象になる配偶者（70歳未満）がいるか
 * @param {boolean} [p.spouseOld] その配偶者が70歳以上か（配偶者控除だけが増え、配偶者特別控除は変わらない）
 * @param {number} [p.spousePay] 配偶者の給与年収（額面）。指定すると spouse の代わりにこの額で配偶者控除・配偶者特別控除を判定する
 * @param {object} [p.life] 生命保険料の年間の支払額（kojo.js の seimeiKojo）
 * @param {number} [p.teen] 16〜18歳の扶養親族の数
 * @param {number} [p.general] 23〜69歳の扶養親族の数
 * @param {number} [p.elder] 70歳以上の扶養親族の数（elderHome の人は含めない）
 * @param {number} [p.elderHome] 70歳以上で、同居している自分か配偶者の親・祖父母など（同居老親等）の数
 * @param {boolean} [p.kidsElsewhere] 23歳未満の扶養親族がいるが、配偶者の扶養に入れている（所得金額調整控除の判定だけに使う）
 * @param {number} [p.student] 19〜22歳の扶養親族の数
 * @param {number} [p.other] そのほかの所得控除の年額（所得税と住民税で同じ額になるもの。iDeCo・医療費控除など）
 * @param {number} [p.shakaiPaid] 実際に払った社会保険料の年額。指定すると計算した額の代わりに使う
 * @param {number} [p.child] 16歳未満の扶養親族の数（住民税の非課税の判定だけに使う）
 */
export function calcNenshu({ income, bonus = 0, times = 2, pref, kumiai, age, koyo = 'general', spouse = false, spouseOld = false, spousePay, life, teen = 0, general = 0, elder = 0, elderHome = 0, kidsElsewhere = false, student = 0, child = 0, other = 0, shakaiPaid }) {
  if (!Number.isFinite(income) || income < MIN_INCOME || income > MAX_INCOME) throw new Error('年収は100万円〜2,000万円で入れてください');
  if (!Number.isFinite(bonus) || bonus < 0) throw new Error('賞与は0円以上で入れてください');
  if (!Number.isFinite(other) || other < 0) throw new Error('そのほかの控除は0円以上で入れてください');
  if (![1, 2, 3].includes(times)) throw new Error('賞与の回数は1〜3回にしてください');
  count(teen, '扶養している人の数'); count(general, '扶養している人の数'); count(student, '扶養している人の数'); count(elder, '扶養している人の数'); count(elderHome, '扶養している人の数'); count(child, '16歳未満の子どもの数');
  income = Math.floor(income); bonus = Math.floor(bonus);
  if (spousePay !== undefined && (!Number.isFinite(spousePay) || spousePay < 0)) throw new Error('配偶者の年収は0円以上で入れてください');
  if (bonus >= income) throw new Error('賞与は年収より少なくしてください');
  const monthlyPay = Math.floor((income - bonus) / 12);
  const m = calcTedori({ pay: monthlyPay, pref, kumiai, age, koyo, year: 2026 });
  const b = bonusPremium({ bonus, times, pref, kumiai, age, koyo });
  const kenko = m.kenko * 12 + b.kenko, shienkin = m.shienkin * 12 + b.shienkin;
  const nenkin = m.nenkinPremium * 12 + b.nenkin, koyoTotal = m.koyo * 12 + b.koyo;
  if (shakaiPaid !== undefined && (!Number.isFinite(shakaiPaid) || shakaiPaid < 0 || shakaiPaid > income)) throw new Error('社会保険料は0円以上、年収以下で入れてください');
  // 源泉徴収票の額が分かるときは、そちらを使う（内訳の kenko などは計算した目安のまま）
  const shakai = shakaiPaid ?? kenko + shienkin + nenkin + koyoTotal;

  // 23歳未満の扶養親族がいると、所得金額調整控除と生命保険料控除の拡充の対象になる
  const under23 = child + teen + student > 0;
  const chosei = choseiKojo(income, under23 || kidsElsewhere);
  const shotoku = kyuyoShotoku(income) - chosei;
  // 配偶者の年収があれば、その所得で判定する
  const spouseShotoku = spousePay === undefined ? (spouse ? 0 : null) : kyuyoShotoku(spousePay);
  const hasSpouse = spouseShotoku !== null && spouseShotoku <= 620000;
  const [hs, hj, hd] = hasSpouse ? (spouseOld ? rojinHaigusha : haigushaKojo)(shotoku) : [0, 0, 0];
  const [ts, tj] = spouseShotoku > 620000 ? haigushaTokubetsu(shotoku, spouseShotoku) : [0, 0];
  const [ls, lj] = seimeiKojo(life, under23);
  // 扶養控除の合計 [所得税, 住民税, 人的控除額の差]
  const people = [[general + teen, FUYO.general], [student, FUYO.student], [elder, FUYO.elder], [elderHome, FUYO.elderHome]];
  const [fs, fj, fd] = [0, 1, 2].map((i) => people.reduce((sum, [n, k]) => sum + n * k[i], 0));
  const kiso = kisoKojo(shotoku);
  const kazei = floor1000(shotoku - shakai - kiso - hs - ts - ls - fs - other);
  const tax = shotokuzei(kazei);
  const diff = 50000 + hd + fd;
  const jumin = juminzei({
    shotoku,
    kojo: shakai + 430000 + hj + tj + lj + fj + other,
    diff,
    // 本人の所得が1,000万円を超えると「同一生計配偶者」として数えるが、その所得では非課税にならないので結果は同じ
    people: (hasSpouse ? 1 : 0) + general + teen + student + elder + elderHome + child,
  });
  const total = shakai + tax + jumin.total;
  return { monthlyPay, kenko, shienkin, nenkin, koyo: koyoTotal, shakai, shotoku, chosei, haigusha: [hs + ts, hj + tj], seimei: [ls, lj], fuyo: [fs, fj], kiso, diff, kazei, tax, jumin, total, tedori: income - total, firstYear: income - shakai - tax };
}

/** 手取りの年額が target 円以上になる、いちばん低い年収（1万円きざみ）。見つからなければ null。 */
export function incomeForTedori(target, opts) {
  if (!Number.isFinite(target) || target <= 0) throw new Error('手取りは0円より大きい額で入れてください');
  for (let income = MIN_INCOME; income <= MAX_INCOME; income += 10000) {
    if (income >= target && calcNenshu({ ...opts, bonus: 0, income }).tedori >= target) return income;
  }
  return null;
}
