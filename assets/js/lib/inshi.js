// 印紙税額。DOM に触らない純粋関数。金額は円。
//
// 出典（2026年12月に確認。令和8年4月1日現在法令等）:
// - 国税庁 No.7140（第1号〜第4号文書）、No.7141（第5号〜第20号文書）、No.7108（不動産の譲渡・建設工事の請負の軽減措置）、No.7105（受取書）、No.7101（土地の賃貸借の記載金額＝権利金など。地代・敷金は含まない）

const MAN = 10000, OKU = 100000000;
/** 軽減措置の期限（この日までに作る契約書）。 */
export const REDUCED_UNTIL = '2027-03-31';

// [契約金額の上限（以下）, 税額]。1万円未満は非課税。
const HIGH = [[500 * MAN, 2000], [1000 * MAN, 10000], [5000 * MAN, 20000], [OKU, 60000], [5 * OKU, 100000], [10 * OKU, 200000], [50 * OKU, 400000], [Infinity, 600000]];
const HIGH_REDUCED = [[500 * MAN, 1000], [1000 * MAN, 5000], [5000 * MAN, 10000], [OKU, 30000], [5 * OKU, 60000], [10 * OKU, 160000], [50 * OKU, 320000], [Infinity, 480000]];
const NO1 = [[10 * MAN, 200], [50 * MAN, 400], [100 * MAN, 1000], ...HIGH];
const NO1_REDUCED = [[10 * MAN, 200], [50 * MAN, 200], [100 * MAN, 500], ...HIGH_REDUCED];
const NO2 = [[100 * MAN, 200], [200 * MAN, 400], [300 * MAN, 1000], ...HIGH];
const NO2_REDUCED = [[100 * MAN, 200], [200 * MAN, 200], [300 * MAN, 500], ...HIGH_REDUCED];
const RECEIPT = [
  [100 * MAN, 200], [200 * MAN, 400], [300 * MAN, 600], [500 * MAN, 1000], [1000 * MAN, 2000], [2000 * MAN, 4000], [3000 * MAN, 6000],
  [5000 * MAN, 10000], [OKU, 20000], [2 * OKU, 40000], [3 * OKU, 60000], [5 * OKU, 100000], [10 * OKU, 150000], [Infinity, 200000],
];

/** 文書の種類。free は非課税になる金額（この額未満）。reduced は軽減措置の表。 */
export const DOCS = {
  receipt: { label: '領収書・レシート（売上の代金）', free: 5 * MAN, table: RECEIPT },
  receipt2: { label: '領収書（売上以外：借入金・保険金・敷金など）', free: 5 * MAN, table: [[Infinity, 200]] },
  land: { label: '不動産の売買契約書', free: MAN, table: NO1, reduced: NO1_REDUCED },
  build: { label: '建設工事の請負契約書', free: MAN, table: NO2, reduced: NO2_REDUCED },
  ukeoi: { label: '請負契約書（建設工事以外：制作・修理・広告など）', free: MAN, table: NO2 },
  loan: { label: '借用書・ローンの契約書（金銭消費貸借）', free: MAN, table: NO1 },
  lease: { label: '土地の賃貸借契約書（権利金などの額）', free: MAN, table: NO1 },
};

/** 金額 amount の文書1通の印紙税額。date は作成日（YYYY-MM-DD）。amount が null なら金額の記載がない文書（200円）。 */
export function inshi({ doc, amount, date }) {
  const d = DOCS[doc];
  if (!d) throw new Error('文書の種類を選んでください');
  if (amount === null) return { tax: 200, reduced: false, normal: 200, noAmount: true };
  if (!Number.isFinite(amount) || amount < 0 || amount > 1e13) throw new Error('書いてある金額を0円以上の数字で入れてください');
  if (d.reduced && !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) throw new Error('作る日を入れてください');
  if (d.reduced && date < '2014-04-01') throw new Error('作る日は2014年4月1日以後で入れてください');
  if (amount < d.free) return { tax: 0, reduced: false, normal: 0, free: d.free };
  const pick = (t) => t.find(([top]) => amount <= top)[1];
  const normal = pick(d.table);
  const tax = d.reduced && date <= REDUCED_UNTIL ? pick(d.reduced) : normal;
  return { tax, reduced: tax < normal, normal };
}
