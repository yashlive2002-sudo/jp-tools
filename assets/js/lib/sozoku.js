// 相続税の目安。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認。令和8年4月1日現在法令等）:
// - 国税庁 No.4152（計算の順序・基礎控除）、No.4155（税率）、No.4132（相続人の範囲・法定相続分）
// - 国税庁 No.4158（配偶者の税額軽減）、No.4157（2割加算）、No.4114（死亡保険金の非課税）
// - 国税庁 No.4124（小規模宅地等の特例。ここでは特定居住用宅地等＝330㎡まで80%減額だけ）
// 事業用・貸付用の宅地、生前贈与の加算、未成年者控除などは入れていない。

const RATES = [
  [10000000, 10, 0], [30000000, 15, 500000], [50000000, 20, 2000000], [100000000, 30, 7000000],
  [200000000, 40, 17000000], [300000000, 45, 27000000], [600000000, 50, 42000000], [Infinity, 55, 72000000],
];
export const SPOUSE_LIMIT = 160000000;
const floorTo = (x, unit) => Math.floor(x / unit) * unit;

/** 速算表。share は法定相続分に応ずる取得金額（1,000円未満切り捨て済み）。 */
export function rateTax(share) {
  const [, rate, sub] = RATES.find(([top]) => share <= top);
  return Math.round((share * rate) / 100) - sub;
}

/** 基礎控除。n は法定相続人の数。 */
export const basicDeduction = (n) => 30000000 + 6000000 * n;

/** 法定相続分。kind は配偶者以外の相続人の種類（child / parent / sibling）、count はその人数。[配偶者の分子, 分母] を返す。 */
const SPOUSE_SHARE = { child: [1, 2], parent: [2, 3], sibling: [3, 4] };
export function legalShares({ spouse, kind, count }) {
  if (!Number.isInteger(count) || count < 0 || count > 20) throw new Error('相続人の人数は0〜20人の整数で入れてください');
  if (!SPOUSE_SHARE[kind]) throw new Error('相続人の種類を選んでください');
  if (!spouse && count === 0) throw new Error('相続人を1人以上にしてください');
  if (count === 0) return { spouse: [1, 1], other: null, n: 1 };
  if (!spouse) return { spouse: null, other: [1, count], n: count };
  const [a, b] = SPOUSE_SHARE[kind];
  return { spouse: [a, b], other: [b - a, b * count], n: count + 1 };
}

/** 特定居住用宅地等（自宅の土地）の限度面積（㎡）と減額の割合（%）。 */
export const HOME_AREA = 330;
export const HOME_RATE = 80;

/** 小規模宅地等の特例で下がる評価額（円、1円未満切り捨て）。value は土地の評価額、area は面積（㎡）。 */
export function homeReduction(value, area) {
  if (!Number.isFinite(value) || value < 0 || value > 1e12) throw new Error('自宅の土地の評価額は0円以上、1兆円以下で入れてください');
  if (!Number.isFinite(area) || area <= 0 || area > 1e6) throw new Error('土地の面積は0より大きく、100万㎡以下で入れてください');
  const part = area > HOME_AREA ? (value * HOME_AREA) / area : value;
  return Math.floor((part * HOME_RATE) / 100 + 1e-6);
}

/**
 * @param {object} p
 * @param {number} p.estate 遺産の額（借金・葬式費用を引いた額。死亡保険金は含めない）
 * @param {number} [p.insurance] 相続人が受け取る死亡保険金の合計
 * @param {boolean} p.spouse 配偶者がいるか
 * @param {'child'|'parent'|'sibling'} p.kind 配偶者以外の相続人
 * @param {number} p.count その人数
 * @param {number} [p.spouseRate] 配偶者が実際に受け取る割合（%）。省略すると法定相続分
 * @param {{value:number, area:number}} [p.home] 特例を使う自宅の土地（評価額は estate に含まれていること）
 */
export function sozokuPlan({ home, estate, insurance = 0, spouse, kind, count, spouseRate }) {
  for (const [v, name] of [[estate, '遺産の額'], [insurance, '死亡保険金']]) {
    if (!Number.isFinite(v) || v < 0 || v > 1e12) throw new Error(`${name}は0円以上、1兆円以下で入れてください`);
  }
  const shares = legalShares({ spouse, kind, count });
  const { n } = shares;
  const exempt = Math.min(insurance, 5000000 * n);
  const reduction = home ? homeReduction(home.value, home.area) : 0;
  if (home && home.value > estate) throw new Error('自宅の土地の評価額は、遺産の額に含めて入れてください（遺産の額より大きくなっています）');
  const total = floorTo(estate - reduction + insurance - exempt, 1000);
  const basic = basicDeduction(n);
  // 特例を使わなければ基礎控除を超える場合は、税額が0円でも申告が必要
  const needsReturn = reduction > 0 && floorTo(estate + insurance - exempt, 1000) > basic;
  const taxable = Math.max(0, total - basic);
  const part = ([a, b]) => rateTax(floorTo((taxable * a) / b, 1000));
  // 相続税の総額（100円未満切り捨て）
  const sum = floorTo((shares.spouse ? part(shares.spouse) : 0) + (shares.other ? part(shares.other) * count : 0), 100);
  // 実際の分け方
  let ratio = 0;
  if (spouse) {
    ratio = count === 0 ? 1 : spouseRate === undefined ? shares.spouse[0] / shares.spouse[1] : spouseRate / 100;
    if (!(ratio >= 0 && ratio <= 1)) throw new Error('配偶者が受け取る割合は0〜100%で入れてください');
  }
  const spouseGets = total * ratio;
  const spouseTaxBefore = sum * ratio;
  const spouseCap = spouse ? Math.max(SPOUSE_LIMIT, (total * shares.spouse[0]) / shares.spouse[1]) : 0;
  // 軽減額 ＝ 相続税の総額 × min(実際の取得額, 1億6千万円か法定相続分の多いほう) ÷ 課税価格の合計
  const relief = total > 0 ? (sum * Math.min(spouseGets, spouseCap)) / total : 0;
  const spouseTax = floorTo(Math.max(0, spouseTaxBefore - relief) + 1e-6, 100);
  const surcharge = kind === 'sibling' ? 1.2 : 1;
  const each = count ? floorTo((sum * (1 - ratio) * surcharge) / count + 1e-6, 100) : 0;
  return {
    n, exempt, reduction, needsReturn, total, basic, taxable, sum, spouseGets, spouseTax, relief: Math.round(relief), eachGets: count ? (total - spouseGets) / count : 0, eachTax: each,
    payable: spouseTax + each * count, surcharge: surcharge > 1, shares,
  };
}
