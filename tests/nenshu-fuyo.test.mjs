import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcNenshu, FUYO } from '../assets/js/lib/nenshu.js';
import { idecoKojo, IDECO_MAX } from '../assets/js/lib/kojo.js';
import { nencho } from '../assets/js/lib/nencho.js';
import { furusatoLimit } from '../assets/js/lib/furusato.js';

const base = { pref: '東京都', age: 'under40', income: 5_000_000 };
const none = calcNenshu(base);

test('年収の手取り：70歳以上の扶養（手計算の例）', () => {
  // 同居: 所得税 121.6万×5%×1.021、住民税 195.6万で人的控除の差は5万＋13万
  const home = calcNenshu({ ...base, elderHome: 1 });
  assert.deepEqual([home.kazei, home.tax, home.jumin.kazei, home.jumin.city, home.jumin.prefecture, home.jumin.total], [1_216_000, 62_000, 1_956_000, 111_900, 74_600, 191_500]);
  // 同居以外: 住民税の課税所得が200万円を超えるので、調整控除のもとは 15万 − 2.6万
  const away = calcNenshu({ ...base, elder: 1 });
  assert.deepEqual([away.kazei, away.tax, away.jumin.kazei, away.jumin.city, away.jumin.prefecture, away.jumin.total], [1_316_000, 67_100, 2_026_000, 117_800, 78_500, 201_300]);
  // 70歳以上の配偶者（本人の所得900万円以下）は、同居以外の70歳以上と同じ控除額
  assert.equal(calcNenshu({ ...base, spouse: true, spouseOld: true }).tedori, away.tedori);
});

test('年収の手取り：人的控除の差は所得税と住民税の控除の差と同じ（特定扶養親族も）', () => {
  for (const [s, j, d] of Object.values(FUYO)) assert.equal(s - j, d);
});

test('年収の手取り：70歳以上の配偶者は配偶者控除だけに効く', () => {
  const old = { ...base, spouseOld: true };
  assert.equal(calcNenshu(old).tedori, none.tedori);
  assert.equal(calcNenshu({ ...old, spousePay: 1_500_000 }).tedori, calcNenshu({ ...base, spousePay: 1_500_000 }).tedori);
  assert.deepEqual(calcNenshu({ ...old, spousePay: 1_360_000 }).haigusha, [480_000, 380_000]);
  assert.deepEqual([11_400_000, 11_900_000, 12_500_000].map((income) => calcNenshu({ ...old, spouse: true, income }).haigusha), [[320_000, 260_000], [160_000, 130_000], [0, 0]]);
});

test('年収の手取り：70歳以上も住民税の非課税の人数に数え、人数を確かめる', () => {
  const low = { ...base, income: 1_700_000 };
  assert.ok(calcNenshu(low).jumin.total > 0);
  assert.equal(calcNenshu({ ...low, elder: 1 }).jumin.total, 0);
  assert.equal(calcNenshu({ ...low, elderHome: 1 }).jumin.total, 0);
  for (const bad of [{ elder: -1 }, { elderHome: 1.5 }, { elder: 11 }]) assert.throws(() => calcNenshu({ ...base, ...bad }));
});

test('年収の手取り：所得税は年末調整のツールと同じ', () => {
  for (let income = 3_000_000; income <= 20_000_000; income += 370_000) for (const f of [{ elder: 1 }, { elderHome: 2 }, { elder: 1, elderHome: 1, general: 1, student: 1 }]) {
    const r = calcNenshu({ ...base, income, ...f });
    assert.equal(nencho({ income, withheld: 0, shakai: r.shakai, ...f }).tax, r.tax, `${income}`);
  }
});

test('年収の手取り：iDeCo（年24万円）と掛金の上限', () => {
  const r = calcNenshu({ ...base, other: idecoKojo(240_000) });
  assert.deepEqual([none.tax - r.tax, none.jumin.total - r.jumin.total, r.shakai - none.shakai], [12_200, 24_000, 0]);
  assert.equal(IDECO_MAX, 62_000 * 12);
  assert.equal(idecoKojo(IDECO_MAX), 744_000);
  for (const bad of [-1, NaN, IDECO_MAX + 1]) assert.throws(() => idecoKojo(bad));
});

test('ふるさと納税：70歳以上の扶養があると上限が下がる', () => {
  assert.ok(furusatoLimit({ ...base, elderHome: 1 }).limit < furusatoLimit({ ...base, general: 1 }).limit);
});

test('年収の手取り：ページの表の「増える手取り」が計算と同じ', () => {
  const html = readFileSync(new URL('../pages/nenshu.html', import.meta.url), 'utf8').split('70歳以上の親や配偶者を扶養している場合')[1].split('</table>')[0];
  const shown = [...html.matchAll(/([\d,]+)円<\/td><\/tr>/g)].map((m) => Number(m[1].replace(/,/g, '')));
  assert.deepEqual(shown, [{ general: 1 }, { elder: 1 }, { elderHome: 1 }, { spouse: true, spouseOld: true }].map((f) => calcNenshu({ ...base, ...f }).tedori - none.tedori));
});
