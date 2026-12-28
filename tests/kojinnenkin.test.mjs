import test from 'node:test';
import assert from 'node:assert/strict';
import { kojinnenkin, wariai, addTax } from '../assets/js/lib/kojinnenkin.js';
import { nenkinTax } from '../assets/js/lib/shotokuzei.js';

const kyuyo = { kind: 'kyuyo', pay: 5000000 };
test('個人年金：必要経費の割合（第3位以下を切り上げ。東京国税局の例 450万÷700万＝0.65）', () => {
  assert.equal(wariai(4500000, 7000000), 0.65); assert.equal(wariai(5000000, 6000000), 0.84); assert.equal(wariai(3000000, 6000000), 0.5); assert.equal(wariai(7000000, 6000000), 1); assert.equal(wariai(5500000, 10000000), 0.55); assert.equal(wariai(0, 100), 0);
});
test('個人年金：雑所得・源泉徴収・税金', () => {
  // 500万円払って年60万円を10年：割合0.84、必要経費50万4,000円、雑所得9万6,000円。20万円以下なので所得税の申告なし、住民税だけ
  const r = kojinnenkin({ paid: 5000000, yearly: 600000, years: 10, base: kyuyo }); assert.equal(r.keihi, 504000); assert.equal(r.shotoku, 96000); assert.equal(r.gensen, 0); assert.equal(r.tax, 0); assert.ok(Math.abs(r.jumin - 9600) <= 100); assert.equal(r.sumNet, 6000000 - r.jumin * 10);
  // 400万円払って年100万円を10年：割合0.4、雑所得60万円、源泉徴収 60万×10.21%＝61,260円
  const s = kojinnenkin({ paid: 4000000, yearly: 1000000, years: 10, base: kyuyo }); assert.equal(s.shotoku, 600000); assert.equal(s.gensen, 61260); assert.equal(s.need, true); assert.equal(s.due, s.tax - 61260);
  assert.equal(kojinnenkin({ paid: 5000000, yearly: 750000, years: 10, base: kyuyo }).gensen, 0); // 割合0.67、差24万7,500円
  assert.equal(kojinnenkin({ paid: 7000000, yearly: 600000, years: 10, base: kyuyo }).shotoku, 0);
});
test('個人年金：一括で受け取る場合は一時所得（50万円を引いて2分の1）', () => {
  assert.equal(kojinnenkin({ paid: 5000000, yearly: 600000, years: 10, base: kyuyo, lump: 5500000 }).lump.tax, 0);
  const r = kojinnenkin({ paid: 4000000, yearly: 1000000, years: 10, base: kyuyo, lump: 9000000 }).lump; assert.equal(r.half, 2250000); assert.equal(r.net, 9000000 - r.tax); assert.equal(r.tax, addTax(kyuyo, 2250000).tax + addTax(kyuyo, 2250000).jumin);
});
test('個人年金：年金で暮らす人。税額は年金の税金の計算とつながる', () => {
  const b = { kind: 'nenkin', income: 2400000, senior: true, shakai: 200000 }, z = nenkinTax({ income: 2400000, senior: true, shakai: 200000 }), y = nenkinTax({ income: 2700000, senior: true, shakai: 200000 }), a = addTax(b, 300000);
  assert.equal(a.full, y.tax - z.tax); assert.equal(a.jumin, y.jumin - z.jumin); assert.equal(a.need, true); assert.equal(addTax(b, 200000).need, false); assert.equal(addTax({ ...b, income: 0 }, 300000).full, 0);
  assert.equal(addTax({ ...b, income: 1500000 }, 96000).cross, true); assert.equal(addTax({ ...b, income: 1500000 }, 40000).cross, false); assert.equal(a.cross, false); // 所得45万円までは非課税（東京23区など、1人）
  for (const bad of [{ years: 0 }, { years: 41 }, { yearly: 0 }, { paid: NaN }, { yearly: -1 }]) assert.throws(() => kojinnenkin({ paid: 5000000, yearly: 600000, years: 10, base: kyuyo, ...bad }));
});
