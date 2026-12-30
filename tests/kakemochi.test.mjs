import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kakemochi } from '../assets/js/lib/kakemochi.js';
import { fukugyo } from '../assets/js/lib/fukugyo.js';
import { tochu } from '../assets/js/lib/tochu.js';
import { calcNenshu } from '../assets/js/lib/nenshu.js';

test('源泉徴収票が2枚：手計算と、必要かの判定', () => {
  // 給料348万円 → 所得2,356,000円。控除 457,728＋1,040,000 → 課税858,000円 → 42,900円＋900円
  const r = kakemochi({ slips: [{ pay: 3000000, gensen: 26600 }, { pay: 480000, gensen: 14700 }], kojo: 1497728 });
  assert.deepEqual([r.shotoku, r.kazei, r.tax, r.due, r.refund, r.state], [2356000, 858000, 43800, 2500, 0, 'must']);
  assert.equal(kakemochi({ slips: [{ pay: 3000000, gensen: 26600 }, { pay: 200000, gensen: 0 }], kojo: 1497728 }).state, 'free');
  assert.equal(kakemochi({ slips: [{ pay: 3000000, gensen: 26600 }, { pay: 200001, gensen: 0 }], kojo: 1497728 }).state, 'must');
  // 年末調整なし、給料の合計−社会保険料が150万円以下なら申告はいらない（基礎控除は引かない）
  const low = (shakai) => kakemochi({ adjusted: false, slips: [{ pay: 1000000, gensen: 0, shakai }, { pay: 900000, gensen: 0 }] });
  assert.deepEqual([low(400000).why, low(399999).why], ['low', 'two']);
});
test('源泉徴収票が2枚：副業（給料）・途中退職の計算と同じになる', () => {
  for (const pay of [2000000, 3000000, 4500000, 7000000]) for (const b of [240000, 600000, 1200000]) {
    const c = calcNenshu({ income: pay, pref: '東京都', age: 'under40' }), f = fukugyo({ pay, type: 'baito', sales: b });
    const r = kakemochi({ slips: [{ pay, gensen: c.tax }, { pay: b, gensen: 0 }], kojo: c.shakai + c.kiso });
    assert.ok(Math.abs(r.due - f.tax) <= 100, `${pay} ${b}: ${r.due} ${f.tax}`);
  }
  const t = tochu({ income: 2700000, withheld: 60000, shakai: 400000 }), k = kakemochi({ adjusted: false, slips: [{ pay: 1700000, gensen: 40000, shakai: 300000 }, { pay: 1000000, gensen: 20000, shakai: 100000 }] });
  assert.ok(Math.abs(t.refund - k.refund) < 100);
});
test('源泉徴収票が2枚：勤労学生・住宅ローン・まちがい', () => {
  const s = (p) => kakemochi({ adjusted: false, kinro: true, slips: [{ pay: p, gensen: 0 }, { pay: 100000, gensen: 3000 }] });
  assert.equal(s(1530000).kinroOk, true); assert.equal(s(1540000).kinroOk, false);
  assert.equal(kakemochi({ slips: [{ pay: 3000000, gensen: 0 }, { pay: 480000, gensen: 14700 }], kojo: 1497728, loan: 100000 }).refund, 14700);
  assert.throws(() => kakemochi({ slips: [{ pay: 3000000, gensen: 0 }], kojo: 400000 }), /基礎控除/);
  assert.throws(() => kakemochi({ slips: [{ pay: 0, gensen: 0 }] }), /1枚目/);
});
