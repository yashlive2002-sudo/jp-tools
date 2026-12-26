// 高額療養費（70歳未満・会社の健康保険）の自己負担限度額の目安。DOM に触らない純粋関数。
//
// 出典（2026年12月に確認）:
// - 協会けんぽ「高額療養費」（所得区分ごとの式、多数回該当、年間上限。令和8年7月まで／令和8年8月〜令和9年7月）
//   https://www.kyoukaikenpo.or.jp/benefit/high_cost_medical_expenses/002/
// - 厚労省法令データベース「国民健康保険法施行令」第29条の3（1%部分は50銭未満切り捨て・50銭以上切り上げ）
//   https://www.mhlw.go.jp/web/t_doc?dataId=84081000&dataType=0&pageNo=2
// 令和9年8月から所得区分が細かくなる予定のため、その月以降の診療には対応しない。

/** 診療した時期。new は2026年8月〜2027年7月、old は2026年7月まで。 */
export const PERIODS = { new: '2026年8月〜2027年7月', old: '2026年7月まで' };

/** 区分ごとの値。base がある区分は「base＋(総医療費−over)×1%」。annual は年間上限（new のみ）。 */
export const CLASSES = {
  a: { name: 'ア', income: '標準報酬月額83万円以上', new: { base: 270300, over: 901000, many: 140100, annual: 1680000 }, old: { base: 252600, over: 842000, many: 140100 } },
  i: { name: 'イ', income: '標準報酬月額53万〜79万円', new: { base: 179100, over: 597000, many: 93000, annual: 1110000 }, old: { base: 167400, over: 558000, many: 93000 } },
  u: { name: 'ウ', income: '標準報酬月額28万〜50万円', new: { base: 85800, over: 286000, many: 44400, annual: 530000 }, old: { base: 80100, over: 267000, many: 44400 } },
  e: { name: 'エ', income: '標準報酬月額26万円以下', new: { base: 61500, many: 44400, annual: 530000 }, old: { base: 57600, many: 44400 } },
  o: { name: 'オ', income: '住民税非課税', new: { base: 36900, many: 24600, annual: 290000 }, old: { base: 35400, many: 24600 } },
};

/** 1か月の自己負担限度額。 */
export function limit({ cls, total, period = 'new', many = false }) {
  const c = CLASSES[cls]?.[period];
  if (!c) throw new Error('所得の区分を選んでください');
  if (many) return c.many;
  if (!c.over) return c.base;
  return c.base + Math.round(Math.max(0, total - c.over) / 100);
}

/** 窓口で払う一部負担金（10円未満は四捨五入）。rate は負担割合（割）。 */
export const copay = (total, rate = 3) => Math.round((total * rate) / 100) * 10;

/**
 * 1人・1つの医療機関・1か月の目安。
 * @param {object} p
 * @param {number} p.total 総医療費（10割、円）
 * @param {'a'|'i'|'u'|'e'|'o'} p.cls 所得区分
 * @param {'new'|'old'} [p.period] 診療した時期
 * @param {2|3} [p.rate] 窓口の負担割合
 * @param {boolean} [p.many] 多数回該当（4回目以降）
 */
export function kogaku({ total, cls, period = 'new', rate = 3, many = false }) {
  if (!Number.isFinite(total) || total <= 0) throw new Error('医療費を入れてください');
  if (total > 1e9) throw new Error('医療費は10億円以下で入れてください');
  const cap = limit({ cls, total, period, many });
  const paid = copay(total, rate);
  const refund = Math.max(0, paid - cap);
  return { total, paid, limit: cap, refund, burden: paid - refund, annual: CLASSES[cls][period].annual ?? null };
}

/** 70歳未満の世帯合算で、合算の対象になる1件あたりの自己負担額の下限。 */
export const GASSAN_MIN = 21000;

/**
 * 70歳未満の世帯合算。items は同じ月・同じ健康保険の受診を「医療機関ごと・入院と外来・医科と歯科」に分けた1件ずつ。
 * 自己負担が21,000円以上の件だけを合算し、限度額の1%部分は合算した件の総医療費で計算する。
 * @param {object} p
 * @param {{total:number, rate?:2|3}[]} p.items
 */
export function kogakuGassan({ items, cls, period = 'new', many = false }) {
  if (!items?.length) throw new Error('医療費を入れてください');
  const rows = items.map(({ total, rate = 3 }) => {
    const one = kogaku({ total, cls, period, rate, many });
    return { total, rate, paid: one.paid, counted: one.paid >= GASSAN_MIN };
  });
  const counted = rows.filter((r) => r.counted);
  const sum = (list, key) => list.reduce((a, r) => a + r[key], 0);
  const paid = sum(rows, 'paid'), countedPaid = sum(counted, 'paid'), countedTotal = sum(counted, 'total');
  const cap = limit({ cls, total: countedTotal, period, many });
  const refund = Math.max(0, countedPaid - cap);
  return { rows, paid, countedPaid, countedTotal, limit: cap, refund, burden: paid - refund, annual: CLASSES[cls][period].annual ?? null };
}
