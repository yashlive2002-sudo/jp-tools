// 図形の面積・体積。DOM に触らない純粋関数。長さの単位は呼ぶ側でそろえる。
const PI = Math.PI;
/** [名前, 入力する長さ, 公式, 計算, 面積か体積か]。angle だけは度。 */
export const SHAPES = {
  rect: ['長方形・正方形', ['たて', '横'], 'たて × 横', (a, b) => a * b, 2],
  tri: ['三角形', ['底辺', '高さ'], '底辺 × 高さ ÷ 2', (a, h) => (a * h) / 2, 2],
  tri3: ['三角形（3辺の長さから）', ['辺1', '辺2', '辺3'], '√(s(s−a)(s−b)(s−c))、s は3辺の合計の半分', (a, b, c) => { if (a + b <= c || a + c <= b || b + c <= a) throw new Error('この3辺では三角形になりません'); const s = (a + b + c) / 2; return Math.sqrt(s * (s - a) * (s - b) * (s - c)); }, 2],
  circle: ['円', ['半径'], '半径 × 半径 × 3.14159…', (r) => PI * r * r, 2],
  trap: ['台形', ['上底', '下底', '高さ'], '（上底 ＋ 下底）× 高さ ÷ 2', (a, b, h) => ((a + b) * h) / 2, 2],
  para: ['平行四辺形', ['底辺', '高さ'], '底辺 × 高さ', (a, h) => a * h, 2],
  rhombus: ['ひし形', ['対角線1', '対角線2'], '対角線 × 対角線 ÷ 2', (a, b) => (a * b) / 2, 2],
  sector: ['おうぎ形', ['半径', '中心角（度）'], '半径 × 半径 × 円周率 × 中心角 ÷ 360', (r, d) => { if (d > 360) throw new Error('中心角は360度までで入れてください'); return (PI * r * r * d) / 360; }, 2],
  ellipse: ['だ円', ['長いほうの半径', '短いほうの半径'], '半径 × 半径 × 円周率', (a, b) => PI * a * b, 2],
  box: ['直方体・立方体', ['たて', '横', '高さ'], 'たて × 横 × 高さ', (a, b, h) => a * b * h, 3],
  cylinder: ['円柱', ['半径', '高さ'], '半径 × 半径 × 円周率 × 高さ', (r, h) => PI * r * r * h, 3],
  cone: ['円すい', ['半径', '高さ'], '半径 × 半径 × 円周率 × 高さ ÷ 3', (r, h) => (PI * r * r * h) / 3, 3],
  pyramid: ['四角すい', ['底面のたて', '底面の横', '高さ'], 'たて × 横 × 高さ ÷ 3', (a, b, h) => (a * b * h) / 3, 3],
  sphere: ['球', ['半径'], '4 ÷ 3 × 円周率 × 半径 × 半径 × 半径', (r) => (4 / 3) * PI * r ** 3, 3],
};
/** 1単位が何cmか。 */
export const UNITS = { mm: 0.1, cm: 1, m: 100 };
/** 面積は㎠、体積は㎤（＝mL）で返す。 */
export function shape(key, values, unit = 'cm') {
  const def = SHAPES[key];
  if (!def) throw new Error('図形を選んでください');
  const k = UNITS[unit], v = def[1].map((name, i) => { const x = values[i]; if (!Number.isFinite(x) || x <= 0 || x > 1e6) throw new Error(`${name}は0より大きい数で入れてください`); return name.includes('度') ? x : x * k; });
  return { dim: def[4], value: def[3](...v) };
}
