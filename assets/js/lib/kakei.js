// 家計の収支と貯蓄率。DOM に触らない純粋関数。金額は円（1か月）。
export const ITEMS = [['home', '住まい（家賃・住宅ローン）', 80000], ['food', '食費', 60000], ['util', '電気・ガス・水道', 20000], ['tel', '携帯・ネット', 12000], ['daily', '日用品・医療・服', 20000], ['car', '交通・車', 15000], ['ins', '保険', 10000], ['kids', '子ども・教育', 0], ['fun', '趣味・交際・サブスク', 25000], ['etc', 'そのほか', 0]];

/** bonus は1年のボーナスのうち貯金する額、goal は目標の貯蓄率（%）、saved は今の貯金。 */
export function kakei({ income, costs, bonus = 0, goal = 20, saved = 0 }) {
  const ok = (v) => Number.isFinite(v) && v >= 0 && v <= 1e9;
  if (!ok(income) || income === 0) throw new Error('1か月の手取りを入れてください');
  if (income < 1000) throw new Error('1か月の手取りは円で入れてください（1,000円以上。28万円なら 280000）');
  if (!Object.values(costs).every(ok)) throw new Error('支出は0円以上で入れてください');
  if (!ok(bonus) || !ok(saved)) throw new Error('ボーナスからの貯金と今の貯金は0円以上で入れてください');
  if (!(goal >= 0 && goal <= 100)) throw new Error('目標は0〜100%で入れてください');
  const spend = Object.values(costs).reduce((a, x) => a + x, 0), rest = income - spend;
  const target = Math.ceil((income * goal) / 100 - 1e-9) || 0; // -0 を 0 にする
  const list = Object.entries(costs).map(([key, x]) => ({ key, yen: x, share: (x / income) * 100 })).sort((a, b) => b.yen - a.yen);
  const year = rest * 12 + bonus, fund = spend * 6;
  return {
    spend, rest, rate: (rest / income) * 100, year, target, cut: Math.max(0, target - rest), list, fund,
    // 生活費6か月分がたまるまでの月数。ボーナスの分は12か月でならす。0以下なら たまらない
    months: saved >= fund ? 0 : year > 0 ? Math.ceil((fund - saved) / (year / 12) - 1e-9) : null,
  };
}
