// 希釈（うすめる）の計算。DOM に触らない純粋関数。体積で計算し、混ぜたときの体積の変化は考えない。
// 出典: 厚生労働省「新型コロナウイルスの消毒・除菌方法について」（家庭用漂白剤は次亜塩素酸ナトリウム0.05%に薄める。換気、酸性のものと混ぜない）2026年12月確認
const pos = (v, name) => { if (!Number.isFinite(v) || v <= 0 || v > 1e7) throw new Error(`${name}は0より大きい数で入れてください`); return v; };
/** 原液が全体の 1/times になるようにうすめる。base は amount が全体の量（total）か、原液の量（stock）か。 */
export function byTimes({ amount, times, base = 'total' }) {
  pos(amount, '量'); if (!Number.isFinite(times) || times < 1 || times > 1e6) throw new Error('倍率は1以上で入れてください');
  const total = base === 'stock' ? amount * times : amount, stock = total / times;
  return { total, stock, water: total - stock, times };
}
/** from% の原液を to% にする。 */
export function byPercent({ amount, from, to, base = 'total' }) {
  pos(from, '原液の濃度'); pos(to, '作りたい濃度');
  if (from > 100) throw new Error('原液の濃度は100%以下で入れてください');
  if (to > from) throw new Error('作りたい濃度が、原液の濃度より高くなっています。水を足しても濃くはなりません');
  return byTimes({ amount, times: from / to, base });
}
/** 原液1に対して水 parts の割合。 */
export const byParts = ({ amount, parts, base = 'total' }) => { if (!Number.isFinite(parts) || parts < 0 || parts > 1e6) throw new Error('水の割合は0以上で入れてください'); return byTimes({ amount, times: parts + 1, base }); };
/** ml の表示。1未満は小数2けた、100未満は1けた、それ以上は整数。1000ml 以上は L も添える。 */
export function ml(v) {
  if (v > 0 && v < 0.01) return '0.01ml未満';
  const s = (v < 1 ? Math.round(v * 100) / 100 : v < 100 ? Math.round(v * 10) / 10 : Math.round(v)).toLocaleString('ja-JP');
  return `${s}ml${v >= 1000 ? `（${(Math.round(v) / 1000).toLocaleString('ja-JP')}L）` : ''}`;
}
