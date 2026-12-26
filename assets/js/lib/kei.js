// 軽自動車税（2026年4月に「種別割」から名称変更）。DOM に触らない純粋関数。金額は円・1年分。
// 出典（2026年12月に原文を確認）：西宮市「軽自動車税の税率について」、中野区「軽自動車税」。両方の額が一致（全国の標準の税率。市区町村で違うことがある）。
/** [2015年3月までの車, 2015年4月からの車, 13年を過ぎた車, 75%軽減, 名前] */
export const CARS = {
  joyo: [7200, 10800, 12900, 2700, '乗用（自家用）'],
  kamotsu: [4000, 5000, 6000, 1300, '貨物（自家用。軽トラック・軽バン）'],
  joyoE: [5500, 6900, 8200, 1800, '乗用（営業用）'],
  kamotsuE: [3000, 3800, 4500, 1000, '貨物（営業用。黒ナンバー）'],
  san: [3100, 3900, 4600, 1000, '3輪の軽自動車'],
};
export const BIKES = {
  g50: [2000, '原付（50cc以下・新基準原付・特定小型原付）'], g90: [2000, '原付二種（50cc超〜90cc以下）'], g125: [2400, '原付二種（90cc超〜125cc以下）'],
  mini: [3700, 'ミニカー'], k250: [3600, '軽二輪（125cc超〜250cc以下）'], o250: [6000, '小型二輪（250cc超）'], noko: [2400, '小型特殊（農耕用）'], toku: [5900, '小型特殊（その他）'],
};
/** 初度検査の年月が入る年度（4月始まり）。 */
export const fiscal = (y, m) => (m >= 4 ? y : y - 1);
/** 13年を過ぎて税額が上がる年度と、初めて税金がかかる年度。 */
export const heavyYear = (y, m) => fiscal(y, m) + 14;
export const firstYear = (y, m) => fiscal(y, m) + 1;

/** fuel: 'gas'（ガソリン・軽油）/ 'hv'（ガソリンハイブリッド）/ 'ev'（電気・燃料電池・プラグインハイブリッド・天然ガス）。year はかかる年度。 */
export function kei({ type, y, m, fuel = 'gas', year }) {
  if (!Number.isInteger(y) || y < 1970 || y > 2030 || !Number.isInteger(m) || m < 1 || m > 12) throw new Error('初度検査の年月を確かめてください');
  const c = CARS[type], f = fiscal(y, m), first = f + 1;
  if (year < first) return { tax: 0, kind: 'none', first };
  if (fuel === 'ev' && year === first && f >= 2025 && f <= 2027) return { tax: c[3], kind: 'green', first };
  if (fuel === 'gas' && year >= f + 14) return { tax: c[2], kind: 'heavy', first };
  return { tax: f < 2015 ? c[0] : c[1], kind: f < 2015 ? 'old' : 'normal', first };
}
