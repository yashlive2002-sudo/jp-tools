// 上場株式の配当を確定申告するかどうかの比較。2026年分（住民税は令和9年度）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）:
// - 国税庁 No.1250（配当控除。剰余金の配当は、課税総所得金額等の1,000万円以下の部分10%、超える部分5%。投資法人の配当は対象外。控除は算出税額が限度）
// - 国税庁 No.1330（上場株式の配当の源泉徴収は所得税15.315%と地方税5%、総合課税・申告分離課税・申告不要の選択）
// - 西宮市「税額控除」（住民税の配当控除は市1.6%＋県1.2%、1,000万円を超える部分は0.8%＋0.6%）、
//   「分離課税」（総合課税は市6%・県4%、申告分離は市3%・県2%）、「令和6年度 主な改正点」（住民税の課税方式は所得税と同じになる）
import { juminzei, kisoKojo, KINTOWARI } from './nenshu.js';

/** 源泉徴収の税額（所得税15.315%、住民税5%。それぞれ1円未満切り捨て）。 */
export function withheld(div) {
  const shotoku = Math.floor((div * 15315) / 100000), jumin = Math.floor(div / 20);
  return { shotoku, jumin, total: shotoku + jumin };
}

/** 復興特別所得税などを足す前の所得税（速算表）。 */
function base(kazei) {
  const [rate, sub] = kazei < 1950000 ? [5, 0] : kazei < 3300000 ? [10, 97500] : kazei < 6950000 ? [20, 427500]
    : kazei < 9000000 ? [23, 636000] : kazei < 18000000 ? [33, 1536000] : [40, 2796000];
  return Math.floor((kazei * rate) / 100) - sub;
}
const addFukko = (tax) => Math.floor((tax * 1021) / 100000) * 100;
const floor1000 = (n) => Math.max(0, Math.floor(n / 1000) * 1000);
const floor100 = (n) => Math.max(0, Math.floor(n / 100 + 1e-9) * 100);

/**
 * 住民税の年額。goukei は合計所得（非課税の判定用）、kazei は総合課税の課税所得、sep は申告分離の課税所得、
 * credit は配当のうち控除の対象になる額 { low, high }。
 */
function jumin({ goukei, kojo, kazei, sep = 0, low = 0, high = 0 }) {
  const r = juminzei({ shotoku: goukei, kojo, diff: 50000, people: 0 });
  if (r.kazei === undefined) return r.total; // 非課税の基準以下（均等割だけの場合を含む）
  const adj = kazei <= 2000000 ? Math.min(50000, kazei) : 50000;
  // 率は千分率
  const part = (rate, sepRate, adjRate, lowRate, highRate) => floor100((kazei * rate + sep * sepRate - adj * adjRate - low * lowRate - high * highRate) / 1000);
  return part(60, 30, 30, 16, 8) + part(40, 20, 20, 12, 6) + KINTOWARI;
}

const chk = (v, name, max) => { if (!(Number.isFinite(v) && v >= 0 && v <= max)) throw new Error(`${name}は0円以上、${max / 10000}万円以下で入れてください`); return Math.floor(v); };

/**
 * @param {object} p
 * @param {number} p.div 配当の額（税金が引かれる前の年間の合計）
 * @param {number} p.shotoku 配当のほかの所得（給与だけなら、給与所得控除後の金額）
 * @param {number} p.kojo 所得税の所得控除の合計（基礎控除を含む。配当を足す前の額）
 * @param {number} [p.loss] 上場株式の譲渡損失（繰り越した分を含む）。申告分離を選ぶと配当から引ける
 * @param {boolean} [p.noCredit] 配当控除がないもの（J-REITの分配金など）
 */
export function haito({ div, shotoku, kojo, loss = 0, noCredit = false }) {
  div = chk(div, '配当の額', 20000000); shotoku = chk(shotoku, '配当のほかの所得', 23500000);
  kojo = chk(kojo, '所得控除の合計', 100000000); loss = chk(loss, '株の損失', 1000000000);
  if (div === 0) throw new Error('配当の額を入れてください');
  const goukei = shotoku + div;
  if (goukei > 23500000) throw new Error('所得の合計が2,350万円を超える場合は、この計算では扱えません');
  // 配当を申告すると合計所得が増え、所得税の基礎控除が小さくなることがある
  const kiso0 = kisoKojo(shotoku), kiso1 = kisoKojo(goukei);
  const kojo1 = Math.max(0, kojo - kiso0 + kiso1);
  const juminKojo = Math.max(0, kojo - kiso0 + 430000);

  const k0 = floor1000(shotoku - kojo), j0 = floor1000(shotoku - juminKojo);
  const tax0 = addFukko(base(k0)), jumin0 = jumin({ goukei: shotoku, kojo: juminKojo, kazei: j0 });
  const w = withheld(div);
  const result = (shotokuzei, juminzeiAdd) => ({ shotoku: shotokuzei, jumin: juminzeiAdd, total: shotokuzei + juminzeiAdd, refund: w.total - shotokuzei - juminzeiAdd });
  const split = (kazei) => { const high = noCredit ? 0 : Math.min(div, Math.max(0, kazei - 10000000)); return { low: noCredit ? 0 : div - high, high }; };

  // 総合課税
  const k = floor1000(goukei - kojo1), j = floor1000(goukei - juminKojo);
  const si = split(k), sj = split(j);
  const credit = Math.floor((si.low * 10 + si.high * 5) / 100);
  const sogo = result(addFukko(Math.max(0, base(k) - credit)) - tax0, jumin({ goukei, kojo: juminKojo, kazei: j, ...sj }) - jumin0);

  // 申告分離課税。引ききれない所得控除は、配当からも引ける
  const net = Math.max(0, div - loss);
  const kb = floor1000(shotoku - kojo1), sep = floor1000(net - Math.max(0, kojo1 - shotoku));
  const jb = floor1000(shotoku - juminKojo), jsep = floor1000(net - Math.max(0, juminKojo - shotoku));
  const bunri = result(addFukko(base(kb) + Math.floor((sep * 15) / 100)) - tax0, jumin({ goukei: shotoku + net, kojo: juminKojo, kazei: jb, sep: jsep }) - jumin0);

  const none = result(w.shotoku, w.jumin);
  // 端数の切り捨てで数百円の差が出るので、300円以下の差なら手間のない「申告しない」にする
  const [name, low] = sogo.total <= bunri.total ? ['sogo', sogo] : ['bunri', bunri];
  const best = none.total - low.total > 300 ? name : 'none';
  return { withheld: w, none, sogo, bunri, best, kazei: k0, goukei };
}

/** 課税所得の段階ごとの、総合課税を選んだときの配当にかかる率（%。所得税と住民税の合計の目安）。 */
export const RATE_TABLE = [
  ['195万円以下', 5, 10, 2.8], ['195万円超〜330万円以下', 10, 10, 2.8], ['330万円超〜695万円以下', 20, 10, 2.8],
  ['695万円超〜900万円以下', 23, 10, 2.8], ['900万円超〜1,000万円以下', 33, 10, 2.8], ['1,000万円超〜1,800万円以下', 33, 5, 1.4],
].map(([label, rate, c, jc]) => ({ label, shotoku: Math.round((rate - c) * 1021) / 1000, jumin: Math.round((10 - jc) * 10) / 10, total: Math.round((rate - c) * 1021 + (10 - jc) * 1000) / 1000 }));
