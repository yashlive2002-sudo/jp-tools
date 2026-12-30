import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kanpu } from '../assets/js/lib/kanpu.js';
import { calcNenshu } from '../assets/js/lib/nenshu.js';
import { incomeTax, nenkinTax } from '../assets/js/lib/shotokuzei.js';
import { iryohiKojo, genzei } from '../assets/js/lib/iryohi.js';
import { kifu } from '../assets/js/lib/kifu.js';
import { nencho } from '../assets/js/lib/nencho.js';
import { furusatoLimit, furusatoCost } from '../assets/js/lib/furusato.js';

/** 年収から、源泉徴収票の欄を作る。 */
const slip = (income, o = {}) => { const n = calcNenshu({ income, pref: '東京都', age: 'under40', ...o }); return { n, s: { shiharai: income, ato: n.shotoku, kojo: n.shakai + n.kiso + n.haigusha[0] + n.fuyo[0], gensen: n.tax } }; };
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m ?? ''} ${a} ${b}`);
const PAYS = [2500000, 4000000, 5000000, 7000000, 9000000, 13000000, 19000000];

test('還付金：何も足さなければ、戻る額は0円（100円未満の端数だけ）', () => {
  for (const p of PAYS) { const { s } = slip(p), r = kanpu(s); assert.equal(r.due, 0); assert.equal(r.refund, 0); assert.equal(r.jumin, 0); assert.equal(r.slipDiff, 0); }
});
test('還付金：1つだけの控除なら、それぞれのツールと同じ', () => {
  for (const p of PAYS) {
    const { n, s } = slip(p), d = iryohiKojo({ paid: 400000, shotoku: n.shotoku }).deduction;
    const a = kanpu({ ...s, paid: 400000 }), g = genzei({ kazei: n.kazei, juminKazei: n.jumin.kazei, deduction: d });
    near(a.refund, g.shotoku, 100, `医療費 ${p}`); near(a.jumin, g.jumin, 200, `医療費の住民税 ${p}`);
    const k = kifu({ shotoku: n.shotoku, kojo: s.kojo, gifts: { npo: 80000, seito: 50000 } }), b = kanpu({ ...s, gifts: { npo: 80000, seito: 50000 } });
    near(b.refund, k.best.saved, 100, `寄附 ${p}`); assert.deepEqual(b.best.credits, k.best.credits); assert.equal(b.jumin, 0);
    const f = furusatoLimit({ income: p, pref: '東京都', age: 'under40' }), c = furusatoCost(f.limit, f), e = kanpu({ ...s, furusato: f.limit });
    near(e.refund, c.shotokuzei, 200, `ふるさと ${p}`); near(e.jumin, c.kihon + c.tokurei, 300, `ふるさとの住民税 ${p}`);
    near(e.refund + e.jumin, f.limit - 2000, 400, `自己負担 ${p}`);
  }
});
test('還付金：出し忘れた扶養は、年末調整のやり直しと同じ', () => {
  for (const p of PAYS) {
    const { n, s } = slip(p), r = kanpu({ ...s, spouse: true, general: 1, student: 1 }), m = slip(p, { spouse: true, general: 1, student: 1 }).n;
    near(r.refund, n.tax - m.tax, 100, `扶養 ${p}`); near(r.jumin, n.jumin.total - m.jumin.total, 200, `扶養の住民税 ${p}`);
    const q = nencho({ income: p, withheld: n.tax, shakai: n.shakai, spouse: true, general: 1, student: 1 });
    near(r.refund, q.refund, 100, `年末調整 ${p}`);
  }
});
test('還付金：引く順番と、住民税に回る住宅ローン控除', () => {
  const { n, s } = slip(5000000), base = incomeTax(n.kazei).base;
  // 住宅ローン控除で所得税が0円になると、寄附の税額控除とリフォーム減税は使えない
  const a = kanpu({ ...s, loan: base + 200000, gifts: { npo: 50000 }, reform: 100000 });
  assert.equal(a.refund, n.tax); assert.equal(a.best.usedGift, 0); assert.equal(a.best.usedReform, 0);
  assert.equal(a.loanJumin, Math.min(97500, Math.floor(a.kazei * 0.05)));
  // 2年目から：年末調整で引いた分は、医療費控除を足すと所得税で余り、住民税に回る
  const loan = 60000, s2 = { ...s, gensen: Math.floor((Math.max(0, base - loan) * 1021) / 100000) * 100, loan, loanYear: 'y22' };
  assert.equal(kanpu(s2).refund, 0); assert.equal(kanpu(s2).jumin, 0);
  const c = kanpu({ ...s2, paid: 700000 }); assert.equal(c.refund, s2.gensen - c.tax); assert.ok(c.jumin >= 59000);
  // 2021年までの入居は7%・136,500円まで
  assert.equal(kanpu({ ...s, loan: 400000, loanYear: 'y14' }).loanJumin, Math.min(136500, Math.floor(n.kazei * 0.07)));
});
test('還付金：全部足しても、引かれた額より多くは戻らない', () => {
  let x = 5; const rnd = (m) => (x = (x * 48271) % 2147483647) % m;
  for (let i = 0; i < 2000; i++) {
    const { s } = slip(1200000 + rnd(18000000)), r = kanpu({ ...s, paid: rnd(2000000), back: rnd(300000), shakai: rnd(400000), hoken: rnd(120000), general: rnd(3), furusato: rnd(400000), other: rnd(50000), gifts: { npo: rnd(200000), koeki: rnd(100000), seito: rnd(200000) }, loan: rnd(2) ? rnd(350000) : 0, reform: rnd(2) ? rnd(600000) : 0 });
    assert.ok(r.refund <= s.gensen && r.refund >= 0 && r.due === 0 && r.jumin >= 0 && Number.isInteger(r.refund));
  }
  assert.throws(() => kanpu({ shiharai: 5000000, ato: null, kojo: null, gensen: 100 }), /給与所得控除後/);
  assert.throws(() => kanpu({ ...slip(5000000).s, general: 1.5 }), /扶養/);
});
test('還付金：年金の人は、年金の税金の計算と同じ', () => {
  for (const senior of [true, false]) for (const income of [1000000, 1800000, 2600000, 3500000, 5000000, 9000000]) for (const spouse of [false, true, 'old']) {
    const shakai = 150000, a = nenkinTax({ income, senior, shakai, spouse });
    // 票に載っている配偶者・保険料なら、何も足さなければ税額どおり
    const p = { shiharai: income, gensen: Math.min(income, a.tax + 3), pension: { senior, shakai, spouse } }, r = kanpu(p);
    near(r.tax, a.tax, 99); assert.equal(r.jumin, 0); assert.equal(r.ato, a.nenkin);
    // 票に載っていない保険料・配偶者を足すのと、最初から載っているのは同じ税額
    const m = kanpu({ ...p, pension: { senior, shakai: 0 }, shakai, spouse });
    assert.equal(m.tax, r.tax);
    near(m.jumin, nenkinTax({ income, senior }).jumin - a.jumin, 200, `住民税 ${income} ${spouse}`);
  }
  // 65歳以上・年金260万円・保険料20万円：所得150万円 − 基礎控除104万円 − 20万円 ＝ 26万円の5%、2.1%込みで13,273円
  assert.equal(kanpu({ shiharai: 2600000, gensen: 13273, pension: { senior: true, shakai: 200000 } }).tax, 13273);
  assert.throws(() => kanpu({ shiharai: 2600000, gensen: 0, spouse: true, pension: { senior: true, shakai: 0, spouse: true } }), /どちらか1つ/);
});
