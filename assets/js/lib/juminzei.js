// 住民税（令和9年度＝2026年の収入にかかる分）の納め方と、非課税になる年収。税額そのものは nenshu.js の juminzei。DOM に触らない純粋関数。
//
// 出典（2026年12月に、自治体の案内を検索結果の要約で確認）:
// - 特別徴収（給与から天引き）: 6月〜翌年5月の12回。月割額の100円未満の端数は6月分に加える（国分寺市の案内。条例で違う市区町村もある）
// - 普通徴収（自分で納付）: 6月・8月・10月・翌年1月の4回。各期の1,000円未満の端数は第1期に加える（地方税法20条の4の2。都城市・小松市の案内）
import { juminzei, kyuyoShotoku } from './nenshu.js';

function check(total) {
  if (!Number.isInteger(total) || total < 0 || total % 100) throw new Error('住民税の年額は0円以上、100円単位で入れてください');
}
/** 給与天引きの月ごとの額。june は6月分、month は7月〜翌年5月の各月。 */
export function tokubetsu(total) {
  check(total);
  const month = Math.floor(total / 1200) * 100;
  return { june: total - month * 11, month };
}
/** 納付書で払う場合の4回の額（6月・8月・10月・翌年1月）。 */
export function futsu(total) {
  check(total);
  const each = Math.floor(total / 4000) * 1000;
  return [total - each * 3, each, each, each];
}
/**
 * 給与だけの人が住民税（均等割も所得割も）非課税になる、年収の上限（東京23区などの基準）。
 * people は配偶者と扶養親族（16歳未満を含む）の人数。非課税かどうかは控除の額に関係なく所得で決まる。
 */
export function hikazeiLimit(people) {
  if (!Number.isInteger(people) || people < 0 || people > 10) throw new Error('人数は0〜10人の整数で入れてください');
  const free = (income) => juminzei({ shotoku: kyuyoShotoku(income), kojo: 0, diff: 0, people }).total === 0;
  let lo = 0, hi = 10_000_000;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (free(mid)) lo = mid; else hi = mid; }
  return lo;
}
