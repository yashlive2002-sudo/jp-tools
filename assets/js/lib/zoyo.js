// 贈与税の計算（暦年課税・相続時精算課税）。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認。令和8年4月1日現在法令等）:
// - 国税庁 No.4408（暦年課税の税率・計算例）、No.4103（相続時精算課税）
// 端数: 基礎控除後の課税価格は1,000円未満、税額は100円未満を切り捨て。

export const BASIC = 1100000;
export const SEISAN_SPECIAL = 25000000;
/** [基礎控除後の課税価格の上限, 税率%, 控除額] */
export const GENERAL = [[2000000, 10, 0], [3000000, 15, 100000], [4000000, 20, 250000], [6000000, 30, 650000], [10000000, 40, 1250000], [15000000, 45, 1750000], [30000000, 50, 2500000], [Infinity, 55, 4000000]];
export const SPECIAL = [[2000000, 10, 0], [4000000, 15, 100000], [6000000, 20, 300000], [10000000, 30, 900000], [15000000, 40, 1900000], [30000000, 45, 2650000], [45000000, 50, 4150000], [Infinity, 55, 6400000]];

const floorTo = (x, unit) => Math.floor(x / unit) * unit;
const check = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e11) throw new Error(`${name}は0円以上、1,000億円以下で入れてください`); };
const byTable = (table, base) => { const [, rate, sub] = table.find(([top]) => base <= top); return (base * rate) / 100 - sub; };

/**
 * 暦年課税。special は直系尊属（父母・祖父母など）から18歳以上の人がもらった額、general はそれ以外からもらった額。
 * 両方あるときは、合計額にそれぞれの税率をかけ、もらった額の割合で分ける。
 */
export function rekinen({ special = 0, general = 0 }) {
  check(special, 'もらった額'); check(general, 'もらった額');
  const total = special + general;
  const base = floorTo(Math.max(0, total - BASIC), 1000);
  if (base === 0) return { total, base: 0, tax: 0, special: 0, general: 0, left: BASIC - total };
  const s = (byTable(SPECIAL, base) * special) / total, g = (byTable(GENERAL, base) * general) / total;
  return { total, base, tax: floorTo(s + g + 1e-6, 100), special: s, general: g, left: 0 };
}

/** 相続時精算課税（贈与者1人分）。used は前の年までに使った特別控除（2,500万円まで）。 */
export function seisan({ amount, used = 0 }) {
  check(amount, 'もらった額'); check(used, '使った特別控除');
  if (used > SEISAN_SPECIAL) throw new Error('これまでに使った特別控除は2,500万円までです');
  const after = Math.max(0, amount - BASIC);
  const deduct = Math.min(after, SEISAN_SPECIAL - used);
  const base = floorTo(after - deduct, 1000);
  return { after, deduct, remaining: SEISAN_SPECIAL - used - deduct, base, tax: floorTo(base / 5, 100) };
}
