import test from 'node:test';
import assert from 'node:assert/strict';
import { fukugyo } from '../assets/js/lib/fukugyo.js';
import { calcNenshu } from '../assets/js/lib/nenshu.js';

const base = { pref: '東京都', age: 'under40' };
test('副業：副業なしの税額は、年収からの手取り計算と同じ。アルバイトは合算した年収の計算と同じ', () => {
  for (const pay of [1500000, 3000000, 4000000, 5550000, 7000000, 9200000, 12000000, 20000000]) for (const f of [{}, { spouse: true }, { spouse: true, general: 1, student: 1, child: 1, other: 120000 }]) {
    const n = calcNenshu({ income: pay, ...base, ...f }), r = fukugyo({ pay, sales: 0, ...f });
    assert.equal(r.before.tax, n.tax, `${pay}`); assert.equal(r.before.jumin, n.jumin.total); assert.equal(r.tax, 0); assert.equal(r.jumin, 0);
    if (pay + 600000 > 20000000) continue;
    const s = fukugyo({ pay, type: 'baito', sales: 600000, ...f }), m = calcNenshu({ income: pay + 600000, ...base, ...f, shakaiPaid: n.shakai });
    assert.equal(s.after.tax, m.tax, `${pay} バイト`); assert.equal(s.after.jumin, m.jumin.total);
  }
});
test('副業：20万円の境目と、手計算', () => {
  const r = fukugyo({ pay: 4000000, sales: 500000, cost: 200000 });
  // 年収400万円は所得税5%の帯。30万円×5%×1.021＝15,315円、住民税は30万円×10%＝30,000円（どちらも端数の処理で100円ずれることがある）
  assert.equal(r.gain, 300000); assert.ok(Math.abs(r.tax - 15315) <= 100); assert.ok(Math.abs(r.jumin - 30000) <= 100); assert.equal(r.need, true); assert.equal(r.net, 300000 - r.tax - r.jumin);
  const a = fukugyo({ pay: 4000000, sales: 200000 }); assert.equal(a.need, false); assert.equal(a.total, a.jumin); assert.ok(a.jumin > 19000);
  assert.equal(fukugyo({ pay: 4000000, sales: 200001 }).need, true); assert.equal(fukugyo({ pay: 4000000, sales: 900000, cost: 700000 }).need, false);
  // アルバイトは、引く前の給与で20万円を見る
  assert.equal(fukugyo({ pay: 4000000, type: 'baito', sales: 200000 }).need, false); assert.equal(fukugyo({ pay: 4000000, type: 'baito', sales: 200001 }).need, true);
  assert.equal(fukugyo({ pay: 1200000, type: 'baito', sales: 300000 }).need, false);
  // 赤字は給与と相殺しない
  const z = fukugyo({ pay: 4000000, sales: 100000, cost: 300000 }); assert.equal(z.gain, 0); assert.equal(z.tax + z.jumin, 0); assert.equal(z.net, -200000);
  // 先に引かれた所得税は、納める額から引く
  const w = fukugyo({ pay: 4000000, sales: 500000, withheld: 51050 }); assert.equal(w.due, w.tax - 51050); assert.ok(w.due < 0); assert.equal(w.net, 500000 - w.tax - w.jumin);
  for (const bad of [{ pay: 500000 }, { sales: NaN }, { sales: -1 }, { cost: -1 }, { withheld: 600000 }, { type: 'x' }]) assert.throws(() => fukugyo({ pay: 4000000, sales: 500000, ...bad }));
});
test('副業：説明文の例の額', () => {
  const t = (g) => fukugyo({ pay: 4000000, sales: g * 10000 }).total;
  assert.equal(Math.round(t(20) / 10000), 2); assert.equal(Math.round(t(30) / 1000), 45); assert.equal(Math.round(t(50) / 1000), 76);
});
