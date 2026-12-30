// 確定申告の還付金をまとめて計算する（給料が1か所で年末調整が済んだ人と、公的年金だけの人。2026年分）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）: 国税庁 令和8年分 確定申告の手引き（税額控除を引く順番、復興特別所得税、源泉徴収税額）、
// 西宮市「税額控除」（住民税の住宅ローン控除の限度額、寄附金税額控除の基本分・特例分）。
// 日本年金機構「令和8年分公的年金等の源泉徴収票」（社会保険料・配偶者・扶養の欄）。各控除の額は iryohi・kifu・kazokukojo・nenshu と同じ。
import { plan, KINDS as GIFTS } from './kifu.js';
import { iryohiKojo } from './iryohi.js';
import { readGensenhyo } from './gensenhyo.js';
import { haigushaKojo, rojinHaigusha, FUYO, juminzei, kyuyoShotoku } from './nenshu.js';
import { choseiKojo } from './kojo.js';
import { kiso, nenkinShotoku } from './shotokuzei.js';
import { SHOGAI } from './kazokukojo.js';
import { taxRate, tokureiRate } from './furusato.js';

/** 住み始めた年ごとの、住民税から引ける住宅ローン控除の上限（課税総所得の%、上限の円）。 */
export const LOAN_YEARS = { first: ['2026年（1年目）', 5, 97500], y22: ['2022〜2025年', 5, 97500], y14: ['2014年4月〜2021年', 7, 136500] };
const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(`${name}は0円以上で入れてください`); return Math.floor(v); };
const people = (v, name) => { if (!Number.isInteger(v) || v < 0 || v > 10) throw new Error(`${name}は0〜10人で入れてください`); return v; };

/**
 * ato・kojo・gensen は源泉徴収票の欄。loan は住宅ローン控除の額（1年目は申告する額、2年目からは年末調整の額）。
 * paid・back は医療費、shakai は社会保険料・iDeCo の出し忘れ、hoken は生命保険・地震保険の控除額（所得税）の出し忘れ、zasson は雑損控除の額。
 * furusato はふるさと納税、other は所得控除だけの寄附、gifts は税額控除を選べる寄附（kifu.js の key）、reform はリフォーム減税などの額。
 * spouse は false / true（70歳未満）/ 'old'（70歳以上）。
 * 年金の人は、ato・kojo の代わりに pension（senior：65歳以上か、shakai：社会保険料の額、spouse・general・student・elder・shogai：票に載っている人）を渡す。
 */
export function kanpu({ pension = null, shiharai, ato, kojo, gensen, loan = 0, loanYear = 'first', paid = 0, back = 0, shakai = 0, hoken = 0, spouse = false, general = 0, student = 0, elder = 0, shogai = 0, zasson = 0, furusato = 0, other = 0, gifts = {}, reform = 0 }) {
  if (!LOAN_YEARS[loanYear]) throw new Error('住み始めた年を選んでください');
  loan = yen(loan, '住宅ローン控除の額');
  const spouseKojo = (kind) => (kind === 'old' ? rojinHaigusha(ato) : haigushaKojo(ato));
  const sum = (o) => [0, 1, 2].map((i) => [[people(o.general ?? 0, '16〜18歳・23〜69歳の扶養'), FUYO.general], [people(o.student ?? 0, '19〜22歳の扶養'), FUYO.student], [people(o.elder ?? 0, '70歳以上の扶養'), FUYO.elder], [people(o.shogai ?? 0, '障害のある人'), SHOGAI.normal], [o.spouse ? 1 : 0, spouseKojo(o.spouse)]].reduce((t, [n, k]) => t + n * k[i], 0));
  const count = (o) => (o.general ?? 0) + (o.student ?? 0) + (o.elder ?? 0) + (o.spouse ? 1 : 0);
  let on = null;
  if (pension) {
    if (yen(shiharai, '支払金額') === 0) throw new Error('「支払金額」を入れてください');
    if (pension.spouse && spouse) throw new Error('配偶者は、源泉徴収票の欄か「入っていない控除」の、どちらか1つだけで選んでください');
    ato = nenkinShotoku(shiharai, pension.senior);
    on = sum(pension); kojo = kiso(ato) + yen(pension.shakai, '社会保険料の額') + on[0];
  }
  const slip = readGensenhyo({ shiharai, ato, kojo, gensen, loan: loanYear === 'first' ? 0 : loan });
  if (!slip.adjusted) throw new Error('「給与所得控除後の金額」と「所得控除の額の合計額」を入れてください');
  if (ato > 24000000) throw new Error('所得が2,400万円を超える人の計算には対応していません');
  // 19〜22歳の子を扶養に足すと、年収850万円超の人は所得金額調整控除も受けられる（源泉徴収票でまだ引かれていないとき）
  const before0 = ato, chosei = !pension && student > 0 && ato === kyuyoShotoku(shiharai) ? choseiKojo(shiharai, true) : 0;
  ato -= chosei;
  const more = { spouse, general, student, elder, shogai }, add = sum(more);
  const med = iryohiKojo({ paid, reimbursed: back, shotoku: ato }).deduction, both = med + yen(shakai, '社会保険料・iDeCo') + yen(zasson, '雑損控除の額');
  hoken = yen(hoken, '生命保険・地震保険の控除額'); furusato = yen(furusato, 'ふるさと納税'); other = yen(other, 'そのほかの寄附'); reform = yen(reform, 'リフォーム減税などの額');
  const g = Object.fromEntries(GIFTS.map((k) => [k.key, yen(gifts[k.key] ?? 0, k.name)])), have = GIFTS.filter((k) => g[k.key]).map((k) => k.key);
  // 所得税：税額 → 住宅ローン控除 → 寄附の税額控除 → リフォーム減税など → 2.1%。寄附の選び方は全部比べる
  const plans = Array.from({ length: 2 ** have.length }, (_, i) => {
    const x = plan({ shotoku: ato, kojo: kojo + both + hoken + add[0], other: furusato + other, gifts: g, credit: have.filter((_, j) => (i >> j) & 1) });
    const usedLoan = Math.min(loan, x.base), gift = Object.values(x.credits).reduce((a, b) => a + b, 0), usedGift = Math.min(gift, x.base - usedLoan), usedReform = Math.min(reform, x.base - usedLoan - usedGift);
    const left = x.base - usedLoan - usedGift - usedReform;
    return { ...x, usedLoan, usedGift, usedReform, raw: left + Math.floor((left * 21) / 1000) };
  });
  const best = plans.reduce((a, b) => (b.raw < a.raw ? b : a));
  // 申告書では、所得税と復興特別所得税の合計から源泉徴収税額を引き、納めるときだけ100円未満を切り捨てる
  const refund = gensen - best.raw, due = refund < 0 ? Math.floor(-refund / 100) * 100 : 0;
  // 住民税（目安）：もとの控除は、給料の人は基礎控除だけ43万円に直す（扶養などの差は票から分からないので、少なめに出る）。年金の人は全部直す
  const own = pension ? yen(pension.shakai, '社会保険料の額') + on[1] : Math.max(0, kojo - kiso(before0)), diff0 = on ? on[2] : 0, n0 = pension ? count(pension) : 0, n = n0 + count(more);
  const jumin = (extra, diff, p, shotoku = ato) => { const r = juminzei({ shotoku, kojo: own + 430000 + extra, diff: 50000 + diff, people: p }); return { wari: r.shotokuwari, total: r.total, kazei: r.kazei ?? 0 }; };
  const j0 = jumin(0, diff0, n0, before0), j1 = jumin(both + add[1], diff0 + add[2], n), [, pct, max] = LOAN_YEARS[loanYear];
  const loanJ = (kazei, used) => Math.min(loan - used, max, Math.floor((kazei * pct) / 100));
  const before = j0.total - Math.min(j0.wari, loanYear === 'first' ? 0 : loanJ(slip.kazei, Math.min(loan, slip.base)));
  const kihon = Math.floor(Math.max(0, Math.min(furusato, Math.floor(ato * 0.3)) - 2000) / 10);
  const rate = tokureiRate(taxRate(j1.kazei - 50000 - diff0 - add[2] - (kiso(ato) - 480000))), cap = Math.floor(j1.wari / 5), full = Math.floor((Math.max(0, furusato - 2000) * rate) / 100000), tokurei = Math.min(cap, full);
  const loanJumin = loanJ(best.kazei, best.usedLoan), after = j1.total - Math.min(j1.wari, kihon + tokurei + loanJumin);
  return { ato, chosei, refund: Math.max(0, refund), due, tax: best.raw, med, add: both + hoken + add[0], best, have, slipDiff: slip.diff, kazei: best.kazei, kazeiBefore: slip.kazei, loanJumin: Math.min(loanJumin, j1.wari), loanLost: Math.max(0, loan - best.usedLoan - loanJumin), furusatoJumin: kihon + tokurei, over: full > cap, jumin: Math.max(0, before - after) };
}
