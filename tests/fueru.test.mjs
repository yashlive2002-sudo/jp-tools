// 収入などを増やしたとき、税金・保険料・手当が途中で逆に減らないことを、細かい刻みで確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { kyuyoShotoku, shotokuzei, calcNenshu } from '../assets/js/lib/nenshu.js';
import { calcTedori, gensenTax } from '../assets/js/lib/tedori.js';
import { calcShoyo } from '../assets/js/lib/shoyo.js';
import { taishokuPlan } from '../assets/js/lib/taishoku.js';
import { sozokuPlan } from '../assets/js/lib/sozoku.js';
import { kaigohoken, CITIES } from '../assets/js/lib/kaigohoken.js';
import { benefitDaily, ageBand } from '../assets/js/lib/shitsugyo.js';
import { kotei } from '../assets/js/lib/kotei.js';
import { fxTax } from '../assets/js/lib/fx.js';
import { yen } from '../assets/js/ui.js';

const up = (name, f, from, to, step) => test(`増やしても減らない：${name}`, () => {
  let prev = -Infinity;
  for (let x = from; x <= to; x += step) { const v = f(x); assert.ok(Number.isFinite(v) && v >= prev, `${name} ${x} → ${v}（前は ${prev}）`); prev = v; }
});
const who = { pref: '東京都', age: 'under40' };
up('給与所得', kyuyoShotoku, 0, 3e7, 9973);
up('所得税', shotokuzei, 0, 6e7, 10000);
up('年収の社会保険料', (income) => calcNenshu({ income, ...who }).shakai, 1e6, 2e7, 20000);
up('月給の源泉徴収（2026年）', (a) => gensenTax(a, 0, 2026), 0, 5e6, 2500);
up('月給の源泉徴収（2027年）', (a) => gensenTax(a, 0, 2027), 0, 5e6, 2500);
up('月給の天引き', (pay) => pay - calcTedori({ pay, ...who, year: 2026 }).tedori, 5e4, 1.5e6, 2500);
up('賞与の天引き', (bonus) => { const r = calcShoyo({ bonus, pay: 300000, ...who, year: 2026 }); return bonus - r.tedori; }, 1000, 6e6, 10000);
up('退職金の税金', (amount) => taishokuPlan({ amount, years: 20 }).tax, 1e6, 1e8, 100000);
up('相続税', (estate) => sozokuPlan({ estate, spouse: true, kind: 'child', count: 2, spouseRate: 50 }).payable, 0, 2e9, 5e6);
up('介護保険料の段階', (other) => kaigohoken({ other, city: CITIES.nakano }).stage, 0, 4e7, 50000);
for (const age of [25, 35, 50, 62]) up(`失業手当の日額（${age}歳）`, (w) => benefitDaily(w, ageBand(age)), 2000, 25000, 25);
up('固定資産税', (house) => kotei({ land: 2e7, area: 150, house }).total, 0, 1e8, 50000);
up('FXの税金', (x) => fxTax(x).total, 0, 1e7, 3331);

test('金額に「-0円」と出さない', () => { assert.equal(yen(-0), '0円'); assert.equal(yen(-0.3), '0円'); assert.equal(yen(-12), '-12円'); });
