// 教育訓練給付金の目安（令和6年10月1日以後に始めた講座）。DOM に触らない純粋関数。
// 出典（2026年12月に確認）: 厚労省「教育訓練給付金」と、3種類の案内（専門実践 001529622.pdf・特定一般 001529624.pdf・一般 001529629.pdf）
/** rate・max: 修了したとき、get: 資格を取って就職したとき（上乗せ）、raise: さらに賃金が5%以上上がったとき（上乗せ）。専門実践の max は1年あたり。 */
export const TYPES = {
  ippan: { name: '一般教育訓練', rate: 20, max: 100000 },
  tokutei: { name: '特定一般教育訓練', rate: 40, max: 200000, get: { rate: 10, max: 50000 } },
  senmon: { name: '専門実践教育訓練', rate: 50, max: 400000, get: { rate: 20, max: 160000 }, raise: { rate: 10, max: 80000 } },
};
/** この額以下なら支給されない。 */
export const MIN = 4000;
const pct = (v, r) => Math.floor((v * r) / 100);
const money = (v, name) => { if (!(v >= 0 && v <= 1e8)) throw new Error(`${name}は0円以上、1億円以下で入れてください`); return Math.floor(v); };

/** entrance: 入学料、fee: 受講料（専門実践は半年分）、years: 専門実践の期間（1〜3年）。 */
export function kyoiku({ type, entrance = 0, fee, years = 1 }) {
  const t = TYPES[type];
  if (!t) throw new Error('講座の種類を選んでください');
  const e = money(entrance, '入学料'), f = money(fee, '受講料');
  if (e + f === 0) throw new Error('受講料を入れてください');
  if (type !== 'senmon') {
    const cost = e + f, p = pct(cost, t.rate), main = p > MIN ? Math.min(t.max, p) : 0;
    const get = t.get && main ? Math.min(t.get.max, pct(cost, t.get.rate)) : 0;
    return { cost, main, get, raise: 0, total: main + get, own: cost - main - get, terms: [] };
  }
  if (![1, 2, 3].includes(years)) throw new Error('期間を選んでください');
  const terms = [];
  for (let i = 0; i < years * 2; i += 1) {
    const cost = f + (i === 0 ? e : 0), p = pct(cost, t.rate), before = i % 2 ? terms[i - 1].pay : 0;
    terms.push({ cost, pay: p > MIN ? Math.min(p, t.max - before) : 0 });
  }
  const cost = e + f * years * 2, main = terms.reduce((s, x) => s + x.pay, 0);
  const add = (x) => (main ? Math.min(x.max * years, pct(cost, x.rate)) : 0), get = add(t.get), raise = add(t.raise);
  return { cost, main, get, raise, total: main + get + raise, own: cost - main - get - raise, terms };
}
