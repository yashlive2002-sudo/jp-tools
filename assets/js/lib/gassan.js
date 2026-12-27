// 高額医療・高額介護合算（8月〜翌7月の1年分）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：協会けんぽ「高額介護合算」（上限額・21,000円・501円以上）、厚生労働省「高額医療・高額介護合算療養費制度について」（計算例）、
// 「高額介護合算療養費制度について」（2016年。医療と介護の分け方、低所得Ⅰで介護を使う人が2人以上なら31万円）。

/** 区分：[キー, 70歳以上の名前, 目安, 上限]。70歳以上（75歳以上の後期高齢者医療も同じ表）。 */
export const OVER70 = [['g3', '現役並みⅢ', '3割負担・課税所得690万円以上', 2120000], ['g2', '現役並みⅡ', '3割負担・課税所得380万円以上', 1410000], ['g1', '現役並みⅠ', '3割負担・課税所得145万円以上', 670000], ['ippan', '一般', '上と下のどれでもない', 560000], ['low2', '低所得Ⅱ', '住民税が非課税', 310000], ['low1', '低所得Ⅰ', '非課税で、家族全員の所得が0円', 190000]];
/** 70歳未満。 */
export const UNDER70 = [['a', 'ア', '標準報酬月額83万円以上', 2120000], ['i', 'イ', '標準報酬月額53万〜79万円', 1410000], ['u', 'ウ', '標準報酬月額28万〜50万円', 670000], ['e', 'エ', '標準報酬月額26万円以下', 600000], ['o', 'オ', '住民税が非課税', 340000]];

/** iryo・kaigo は1年分の自己負担（月の上限で戻る分を引いたあと）。users は介護を使う人の数。 */
export function gassan({ cls, iryo, kaigo, users = 1 }) {
  const c = [...OVER70, ...UNDER70].find((x) => x[0] === cls); if (!c) throw new Error('所得の区分を選んでください');
  for (const [v, name] of [[iryo, '医療費の自己負担'], [kaigo, '介護の自己負担']]) if (!Number.isFinite(v) || v < 0 || v > 1e8) throw new Error(`${name}は、0円〜1億円で入れてください`);
  const cap = cls === 'low1' && users >= 2 ? 310000 : c[3], i = Math.floor(iryo), k = Math.floor(kaigo), sum = i + k, over = Math.max(0, sum - cap);
  const reason = i === 0 || k === 0 ? 'zero' : over === 0 ? 'under' : over <= 500 ? 'small' : null, back = reason ? 0 : over;
  const fromIryo = back ? Math.round((back * i) / sum) : 0;
  return { cap, sum, over, back, reason, fromIryo, fromKaigo: back - fromIryo, pay: sum - back };
}
