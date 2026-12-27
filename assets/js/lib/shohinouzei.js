// 個人事業主の消費税の納税額（一般課税・簡易課税・2割特例・3割特例）。DOM に触らない純粋関数。金額は円（売上・仕入れは税込）。
// 出典（2026年12月に原文を確認）：国税庁 タックスアンサー No.6351（計算のしかた）、No.6505・6509（簡易課税とみなし仕入率）、
// 「2割特例用 消費税及び地方消費税の確定申告の手引き」令和8年11月版（端数の扱いと計算例）、インボイスQ&A 問115-2・117-3（3割特例）。
export const KINDS = [ // みなし仕入率（%）
  { key: 1, rate: 90, name: '卸売業' }, { key: 2, rate: 80, name: '小売業' }, { key: 3, rate: 70, name: '製造業・建設業など' },
  { key: 4, rate: 60, name: '飲食店業など' }, { key: 5, rate: 50, name: 'サービス業・運輸通信業など' }, { key: 6, rate: 40, name: '不動産業' },
];
export const YEARS = { 2026: { rate: 80, name: '2割特例' }, 2027: { rate: 70, name: '3割特例' } }; // 特例で引ける割合（%）
export const NAMES = { special: '特例', simple: '簡易課税', general: '一般課税' };
const RATES = [[110, 780], [108, 624]]; // 税込の分母、国の税率（1万分の）
const down = (v, u) => Math.floor(v / u) * u;
/** 税込の額 → 課税標準額（税抜、1,000円未満切り捨て）にかかる国の消費税。 */
const saleTax = (v, [d, r]) => Math.floor(down(Math.floor(v * 100 / d), 1000) * r / 10000);
/** 国の税額（引いたあと）→ 納める合計。100円未満切り捨て。マイナスは還付で、1円まで。 */
function total(n) {
  if (n < 0) { const k = -n; return { national: -k, local: -Math.floor(k * 22 / 78), sum: -k - Math.floor(k * 22 / 78) }; }
  const national = down(n, 100), local = down(national * 22 / 78, 100); return { national, local, sum: national + local };
}
/**
 * sales / buys は [10%分, 8%分] の税込の額。returns は売上の値引き・返品（税込、10%分）。
 * base は2年前の課税売上：'low' 1,000万円以下、'mid' 5,000万円以下、'high' それより上。
 */
export function shohinouzei({ year = 2026, sales, buys = [0, 0], kind = 5, base = 'low', returns = 0 }) {
  const y = YEARS[year], k = KINDS.find((x) => x.key === kind); if (!y) throw new Error('年を選んでください'); if (!k) throw new Error('業種を選んでください');
  if (!['low', 'mid', 'high'].includes(base)) throw new Error('2年前の売上を選んでください');
  for (const v of [...sales, ...buys, returns]) if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error('売上・経費は0円〜100億円で入れてください');
  if (!(sales[0] + sales[1] > 0)) throw new Error('売上を入れてください');
  if (returns > sales[0]) throw new Error('値引きは売上までの額で入れてください');
  const s = sales.map(Math.floor), b = buys.map(Math.floor), tax = s.map((v, i) => saleTax(v, RATES[i])), ret = Math.floor(returns * 78 / 1100), T = tax[0] + tax[1];
  const net = [Math.max(0, tax[0] - ret), tax[1]], rate = (p) => total(T - ret - net.reduce((a, v) => a + Math.floor(Math.round(v * 100) * p / 10000), 0));
  const rows = [
    { key: 'special', name: y.name, ok: base === 'low', ...rate(y.rate) },
    { key: 'simple', name: NAMES.simple, ok: base !== 'high', ...rate(k.rate) },
    { key: 'general', name: NAMES.general, ok: true, ...total(T - ret - b.reduce((a, v, i) => a + Math.floor(v * RATES[i][1] / (RATES[i][0] * 100)), 0)) },
  ];
  const min = Math.min(...rows.filter((r) => r.ok).map((r) => r.sum));
  return { rows, min, best: rows.filter((r) => r.ok && r.sum === min), kind: k };
}
