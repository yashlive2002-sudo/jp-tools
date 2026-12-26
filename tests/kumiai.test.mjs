import test from 'node:test';
import assert from 'node:assert/strict';
import { calcTedori, checkKumiai, kumiaiPremium, halfPremium } from '../assets/js/lib/tedori.js';
import { calcShoyo } from '../assets/js/lib/shoyo.js';
import { calcNenshu, incomeForTedori } from '../assets/js/lib/nenshu.js';

const base = { pay: 300000, age: 'under40', year: 2026 };
const calc = (kumiai, o = {}) => calcTedori({ ...base, ...o, kumiai });

test('健保組合：協会けんぽと同じ率なら、結果も同じになる', () => {
  const kyokai = calcTedori({ ...base, pref: '東京都' });
  assert.equal(calc({ basis: 'total', kenko: 9.85 }).tedori, kyokai.tedori);
  assert.equal(calc({ basis: 'self', kenko: 4.925 }).tedori, kyokai.tedori);
  const k40 = calcTedori({ ...base, pref: '東京都', age: '40to64' });
  assert.equal(calc({ basis: 'total', kenko: 9.85, kaigo: 1.62 }, { age: '40to64' }).kenko, k40.kenko);
  // 端数処理（50銭以下切り捨て・50銭超切り上げ）も、全部の等級の代表で一致する
  for (const std of [58000, 98000, 300000, 410000, 1390000]) for (const r of [944, 985, 1013, 1147]) {
    assert.equal(kumiaiPremium(std, r / 100, 'total'), halfPremium(std, r));
    assert.equal(kumiaiPremium(std, r / 200, 'self'), halfPremium(std, r));
  }
});

test('健保組合：本人負担の率は半分にしない、全体の率は半分にする', () => {
  assert.equal(calc({ basis: 'self', kenko: 4 }).kenko, 12000); // 300,000 × 4%
  assert.equal(calc({ basis: 'total', kenko: 9 }).kenko, 13500); // 300,000 × 9% ÷ 2
  const r = calc({ basis: 'self', kenko: 4, kaigo: 0.9 }, { age: '40to64' });
  assert.equal(r.kenko, 14700); // 300,000 × 4.9%
  assert.equal(r.nenkinPremium, 27450); // 厚生年金・支援金は変わらない
  assert.equal(r.shienkin, 345);
  assert.equal(r.total, r.kenko + r.shienkin + r.nenkinPremium + r.koyo + r.shotoku);
  assert.equal(calc({ basis: 'self', kenko: 4, kaigo: 0.9 }).kenko, 12000); // 39歳以下は介護保険料率を使わない
  assert.throws(() => calc({ basis: 'self', kenko: 4 }, { age: '40to64' }), /介護/); // 40〜64歳で介護の率がない
});

test('健保組合：率の取り違えと単位の間違いに気づける', () => {
  const c = (basis, kenko, kaigo) => checkKumiai({ basis, kenko, kaigo });
  assert.deepEqual([c('self', 4.5), c('total', 9), c('self', 6.5), c('total', 13)], [{}, {}, {}, {}]);
  assert.match(c('self', 9).error, /「全体の率」を選んで/);
  assert.match(c('total', 4.5).note, /「本人負担の率」を選んで/);
  assert.match(c('total', 85).error, /1,000分の85 → 8.5%/);
  assert.match(c('self', 6.8).note, /上限/);
  assert.match(c('total', 13.1).note, /上限/);
  assert.match(c('self', 4.5, 16).error, /介護/);
  for (const v of [NaN, 0, -1]) assert.ok(c('self', v).error);
});

test('健保組合：賞与でも同じ率を使う（協会けんぽと同じ率なら一致し、上限573万円も同じ）', () => {
  const o = { bonus: 500000, pay: 300000, age: 'under40', year: 2026 };
  const kyokai = calcShoyo({ ...o, pref: '東京都' });
  assert.deepEqual(calcShoyo({ ...o, kumiai: { basis: 'total', kenko: 9.85 } }), kyokai);
  const low = calcShoyo({ ...o, kumiai: { basis: 'self', kenko: 4 } });
  assert.equal(low.kenko, 20000); // 500,000 × 4%
  assert.equal(low.prevShakai, calcTedori({ pay: 300000, age: 'under40', year: 2026, kumiai: { basis: 'self', kenko: 4 } }).shakai);
  assert.equal(calcShoyo({ ...o, bonus: 8000000, kumiai: { basis: 'self', kenko: 4 } }).kenko, 229200); // 573万円 × 4%
  // 前月の給料がなくても、率のまちがいは止める
  assert.throws(() => calcShoyo({ ...o, pay: 0, kumiai: { basis: 'self', kenko: 9 } }), /全体の率/);
  assert.throws(() => calcShoyo({ ...o, age: '40to64', kumiai: { basis: 'self', kenko: 4 } }), /介護/);
});

test('健保組合：年収の手取りでも、月給と賞与の両方に使う', () => {
  const o = { income: 5000000, bonus: 1000000, times: 2, age: 'under40' };
  const kyokai = calcNenshu({ ...o, pref: '東京都' });
  assert.equal(calcNenshu({ ...o, kumiai: { basis: 'total', kenko: 9.85 } }).tedori, kyokai.tedori);
  const low = calcNenshu({ ...o, kumiai: { basis: 'self', kenko: 4 } });
  // 月給333,333円は標準報酬月額340,000円。340,000×4%×12 ＋ 500,000×4%×2
  assert.equal(low.kenko, 13600 * 12 + 20000 * 2);
  assert.ok(low.tedori > kyokai.tedori);
  const need = incomeForTedori(4000000, { age: 'under40', kumiai: { basis: 'self', kenko: 4 } });
  assert.ok(need < incomeForTedori(4000000, { age: 'under40', pref: '東京都' }));
});
