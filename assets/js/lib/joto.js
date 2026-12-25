// 土地・建物を売ったときの税金。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認。令和8年4月1日現在法令等）: 国税庁 No.3202（計算のしかた・所有期間）、No.3208（長期）、No.3211（短期）、
// No.3258（取得費5%）、No.3261（建物の減価償却費相当額）、No.3302（3,000万円控除）、No.3305（10年超の軽減税率）

/** 事業に使っていない建物の償却率（1000倍）。 */
export const BUILDINGS = { wood: ['木造', 31], mortar: ['木骨モルタル造', 34], rc: ['鉄筋コンクリート造・鉄骨鉄筋コンクリート造', 15], light1: ['軽量鉄骨造（骨格材3mm以下）', 36], light2: ['軽量鉄骨造（骨格材3mm超4mm以下）', 25] };

/** 経過年数。6か月以上は切り上げ、6か月未満は切り捨て。 */
export function elapsedYears(from, to) {
  const m = (to.year - from.year) * 12 + (to.month - from.month);
  return Math.floor((m + 6) / 12);
}
/**
 * @param {object} p
 * @param {number} p.price 売った金額
 * @param {number} p.land 土地を買った金額（手数料・登記費用などを含む）
 * @param {number} p.building 建物を買った金額（事業に使っていないもの）
 * @param {string} p.structure BUILDINGS のキー
 * @param {boolean} p.unknown 買った金額がわからない（売った金額の5%）
 * @param {number} p.cost 売るためにかかった費用
 * @param {{year:number,month:number}} p.bought @param {{year:number,month:number}} p.sold
 * @param {boolean} p.home マイホームの3,000万円控除（10年超なら軽減税率も）を使う
 */
export function joto({ price, land = 0, building = 0, structure = 'wood', unknown = false, cost = 0, bought, sold, home = false }) {
  for (const [v, name] of [[price, '売った金額'], [land, '土地の金額'], [building, '建物の金額'], [cost, '売る費用']]) {
    if (!Number.isFinite(v) || v < 0 || v > 1e12) throw new Error(`${name}は0円以上、1兆円以下で入れてください`);
  }
  if (!BUILDINGS[structure]) throw new Error('建物の構造を選んでください');
  for (const d of [bought, sold]) if (!Number.isInteger(d?.year) || !Number.isInteger(d?.month) || d.year < 1900 || d.year > 2100) throw new Error('買った月と売った月を入れてください');
  const span = (sold.year - bought.year) * 12 + sold.month - bought.month;
  if (span < 0) throw new Error('売った月は、買った月より後にしてください');
  const years = elapsedYears(bought, sold);
  const dep = Math.floor(Math.min((building * 0.9 * BUILDINGS[structure][1] * years) / 1000, building * 0.95) + 1e-6);
  const actual = land + building - dep, rough = Math.floor(price / 20);
  const useRough = unknown || actual < rough;
  const acquisition = useRough ? rough : actual;
  const gain = price - acquisition - cost;
  // 売った年の1月1日で5年超・10年超か。年の途中に買ったものは「売った年−買った年」が6年・11年以上のとき
  const held = sold.year - bought.year, long = held >= 6, over10 = held >= 11;
  const special = home ? Math.min(30000000, Math.max(0, gain)) : 0;
  const taxable = Math.floor(Math.max(0, gain - special) / 1000) * 1000;
  const low = home && over10;
  const S = 60000000;
  let shotoku, jumin;
  if (low) {
    shotoku = Math.min(taxable, S) * 0.1 + Math.max(0, taxable - S) * 0.15;
    jumin = Math.min(taxable, S) * 0.04 + Math.max(0, taxable - S) * 0.05;
  } else { shotoku = (taxable * (long ? 15 : 30)) / 100; jumin = (taxable * (long ? 5 : 9)) / 100; }
  shotoku = Math.round(shotoku); jumin = Math.floor(jumin / 100 + 1e-6) * 100;
  const national = Math.floor((shotoku * 1021) / 1000 / 100 + 1e-6) * 100; // 所得税＋復興特別所得税、100円未満切り捨て
  return { years, dep, acquisition, useRough, gain, long, over10, low, special, taxable, national, jumin, tax: national + jumin, net: price - cost - national - jumin };
}
