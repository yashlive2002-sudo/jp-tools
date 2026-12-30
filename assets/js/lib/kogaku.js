// 高額療養費（会社の健康保険の70歳未満と、70歳以上）の自己負担限度額の目安。DOM に触らない純粋関数。
//
// 出典（2026年12月に確認）:
// - 協会けんぽ「高額療養費」（所得区分ごとの式、多数回該当、年間上限。令和8年7月まで／令和8年8月〜令和9年7月）
//   https://www.kyoukaikenpo.or.jp/benefit/high_cost_medical_expenses/002/
// - 厚労省法令データベース「国民健康保険法施行令」第29条の3（1%部分は50銭未満切り捨て・50銭以上切り上げ）
//   https://www.mhlw.go.jp/web/t_doc?dataId=84081000&dataType=0&pageNo=2
// - 厚労省「高額療養費制度を利用される皆さまへ（平成30年8月診療分から）」Q10（70歳以上は外来を個人ごとに先に計算してから世帯で合算）
//   https://www.mhlw.go.jp/content/000333280.pdf
// - 厚労省「高額療養費制度の見直しについて」（75歳以上の後期高齢者医療も同じ限度額）
//   https://www.mhlw.go.jp/content/001726232.pdf
// 令和9年8月から所得区分が細かくなる予定のため、その月以降の診療には対応しない。

/** 診療した時期。new は2026年8月〜2027年7月、old は2026年7月まで。 */
export const PERIODS = { new: '2026年8月〜2027年7月', old: '2026年7月まで' };

/** 区分ごとの値。base がある区分は「base＋(総医療費−over)×1%」。annual は年間上限（new のみ）。
 * nenshu は年収の目安（厚労省「高額療養費制度の見直しについて」の年収換算）。区分は年収ではなく標準報酬月額で決まる。 */
export const CLASSES = {
  a: { name: 'ア', income: '標準報酬月額83万円以上', nenshu: '約1,160万円〜', new: { base: 270300, over: 901000, many: 140100, annual: 1680000 }, old: { base: 252600, over: 842000, many: 140100 } },
  i: { name: 'イ', income: '標準報酬月額53万〜79万円', nenshu: '約770万〜1,160万円', new: { base: 179100, over: 597000, many: 93000, annual: 1110000 }, old: { base: 167400, over: 558000, many: 93000 } },
  u: { name: 'ウ', income: '標準報酬月額28万〜50万円', nenshu: '約370万〜770万円', new: { base: 85800, over: 286000, many: 44400, annual: 530000 }, old: { base: 80100, over: 267000, many: 44400 } },
  e: { name: 'エ', income: '標準報酬月額26万円以下', nenshu: '〜約370万円', new: { base: 61500, many: 44400, annual: 530000 }, old: { base: 57600, many: 44400 } },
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

/**
 * 70歳以上の区分。base（と over）は世帯ごと（入院を含む）の限度額、out は外来（個人ごと）の限度額。
 * 現役並み（g で始まる区分）は外来だけの限度額がなく、70歳未満のア〜ウと同じ式を使う。
 */
export const CLASSES70 = {
  g3: { name: '現役並み（標準報酬月額83万円以上）', active: 'a' },
  g2: { name: '現役並み（53万〜79万円）', active: 'i' },
  g1: { name: '現役並み（28万〜50万円）', active: 'u' },
  ippan: { name: '一般（26万円以下）', new: { base: 61500, many: 44400, annual: 530000, out: 22000, outAnnual: 216000 }, old: { base: 57600, many: 44400, out: 18000, outAnnual: 144000 } },
  low2: { name: '住民税非課税Ⅱ', new: { base: 25700, many: 24600, annual: 290000, out: 11000, outAnnual: 96000 }, old: { base: 24600, out: 8000 } },
  low1: { name: '住民税非課税Ⅰ', new: { base: 15700, annual: 180000, out: 8000 }, old: { base: 15000, out: 8000 } },
};

/**
 * 70歳以上の人だけの分の目安（同じ月・同じ健康保険）。21,000円未満の分もすべて合算する。
 * 一般と住民税非課税は、①外来を個人ごとに限度額まで、②残った外来と入院を世帯で合わせて限度額まで、の順に計算する。
 * @param {object} p
 * @param {{out?:number, stay?:number, rate?:1|2|3, turning75?:boolean}[]} p.persons 1人ずつの外来と入院の総医療費（10割、円）。rate は負担割合（現役並みは3割に固定）。
 *   turning75 は、この月に75歳になる人（誕生日が1日の人は除く）。その人の限度額は半分になる（健康保険法施行令41条・42条の「75歳到達時特例対象療養」）。
 *   半分の限度額は、①外来、②その人の外来＋入院、の順にかけ、③世帯の合算には通常の額を使う。
 * @param {'g3'|'g2'|'g1'|'ippan'|'low2'|'low1'} p.cls
 */
export function kogaku70({ persons, cls, period = 'new', many = false }) {
  const c = CLASSES70[cls];
  if (!c || !PERIODS[period]) throw new Error('所得の区分を選んでください');
  const values = persons?.flatMap((x) => [x.out ?? 0, x.stay ?? 0]) ?? [];
  if (values.some((v) => !Number.isFinite(v) || v < 0 || v > 1e9)) throw new Error('医療費は0円以上、10億円以下で入れてください');
  if (!values.some((v) => v > 0)) throw new Error('医療費を入れてください');
  const v = c.active ? null : c[period];
  const rows = persons.map(({ out = 0, stay = 0, rate = 2, turning75 = false }) => {
    const r = c.active ? 3 : rate;
    const outPaid = copay(out, r), stayPaid = copay(stay, r);
    const outLimit = v ? (turning75 ? v.out / 2 : v.out) : null;
    const outBurden = v ? Math.min(outPaid, outLimit) : outPaid;
    // 75歳になる人は、この人だけの外来＋入院にも、半分の限度額をかける
    let ownLimit = null;
    if (turning75) {
      if (c.active) {
        const h = CLASSES[c.active][period];
        ownLimit = many ? h.many / 2 : h.base / 2 + Math.round(Math.max(0, out + stay - h.over / 2) / 100);
      } else ownLimit = (many && v.many ? v.many : v.base) / 2;
    }
    const burden = ownLimit === null ? outBurden + stayPaid : Math.min(outBurden + stayPaid, ownLimit);
    return { rate: r, outPaid, stayPaid, outBurden, outLimit, ownLimit, burden };
  });
  const sum = (key) => rows.reduce((a, x) => a + x[key], 0);
  const paid = sum('outPaid') + sum('stayPaid');
  const afterOut = sum('burden');
  const cap = c.active
    ? limit({ cls: c.active, total: values.reduce((a, x) => a + x, 0), period, many })
    : (many && v.many ? v.many : v.base);
  const burden = Math.min(afterOut, cap);
  const annual = (c.active ? CLASSES[c.active][period] : v).annual ?? null;
  return { rows, paid, afterOut, limit: cap, burden, refund: paid - burden, annual, outLimit: v?.out ?? null, outAnnual: v?.outAnnual ?? null };
}

/** 70歳未満の区分と、70歳以上の区分の、同じ健康保険でありえる組み合わせ。 */
export const PAIRS = { g3: ['a'], g2: ['i'], g1: ['u'], ippan: ['a', 'i', 'u', 'e'], low2: ['o'], low1: ['o'] };

/**
 * 70歳未満と70歳以上が混じる世帯の目安（同じ月・同じ健康保険）。
 * ①②70歳以上の分を kogaku70 で先に計算し、③残った自己負担と、70歳未満の21,000円以上の件を足して、70歳未満の区分の限度額をかける。
 * 1%部分の総医療費は、合算した70歳未満の件と、70歳以上のすべての分（国民健康保険法施行令29条の3の式と同じ）。
 * @param {object} p
 * @param {{total:number, rate?:2|3}[]} p.items 70歳未満の受診（kogakuGassan と同じ）
 * @param {{out?:number, stay?:number, rate?:1|2|3}[]} p.persons 70歳以上の人（kogaku70 と同じ）
 */
export function kogakuKonzai({ items, persons, cls, cls70, period = 'new', many = false }) {
  if (!PAIRS[cls70]?.includes(cls)) throw new Error('70歳未満と70歳以上の区分の組み合わせを確認してください（住民税非課税は両方とも非課税、現役並みは同じ月給の区分です）');
  const under = kogakuGassan({ items, cls, period, many });
  const over = kogaku70({ persons, cls: cls70, period, many });
  const overTotal = persons.reduce((a, x) => a + (x.out ?? 0) + (x.stay ?? 0), 0);
  const combined = under.countedPaid + over.burden;
  const cap = limit({ cls, total: under.countedTotal + overTotal, period, many });
  const paid = under.paid + over.paid;
  const refund = over.refund + Math.max(0, combined - cap);
  return { under, over, combined, limit: cap, paid, refund, burden: paid - refund, annual: CLASSES[cls][period].annual ?? null };
}
