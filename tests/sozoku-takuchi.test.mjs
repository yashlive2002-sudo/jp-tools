import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sozokuPlan, homeReduction } from '../assets/js/lib/sozoku.js';

test('小規模宅地等の特例：330㎡まで80%減（超えた部分には使わない）', () => {
  assert.equal(homeReduction(40000000, 200), 32000000);
  assert.equal(homeReduction(40000000, 330), 32000000);
  assert.equal(homeReduction(40000000, 400), 26400000);
  assert.equal(homeReduction(10000000, 1000), 2640000);
  assert.equal(homeReduction(0, 100), 0);
});

test('小規模宅地等の特例：ページの例（子2人で470万円 → 60万円）', () => {
  const p = { estate: 80000000, spouse: false, kind: 'child', count: 2 };
  assert.equal(sozokuPlan(p).payable, 4700000);
  const r = sozokuPlan({ ...p, home: { value: 40000000, area: 200 } });
  assert.equal(r.total, 48000000);
  assert.equal(r.payable, 600000);
  assert.equal(r.needsReturn, true);
});

test('小規模宅地等の特例：0円になっても申告が必要な場合と、不要な場合', () => {
  const need = sozokuPlan({ estate: 60000000, spouse: true, kind: 'child', count: 2, home: { value: 30000000, area: 100 } });
  assert.equal(need.payable, 0);
  assert.equal(need.needsReturn, true);
  const no = sozokuPlan({ estate: 40000000, spouse: true, kind: 'child', count: 2, home: { value: 30000000, area: 100 } });
  assert.equal(no.needsReturn, false);
});

test('小規模宅地等の特例：おかしな入力は断る', () => {
  const p = { estate: 10000000, spouse: true, kind: 'child', count: 1 };
  assert.throws(() => sozokuPlan({ ...p, home: { value: 20000000, area: 100 } }), /含めて/);
  assert.throws(() => sozokuPlan({ ...p, home: { value: 1000000, area: 0 } }), /面積/);
  assert.throws(() => sozokuPlan({ ...p, home: { value: -1, area: 100 } }), /評価額/);
  assert.throws(() => sozokuPlan({ ...p, home: { value: NaN, area: 100 } }), /評価額/);
});
