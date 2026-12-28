import test from 'node:test';
import assert from 'node:assert/strict';
import { ichijikin, kafu } from '../assets/js/lib/kafu.js';

test('死亡一時金：年金機構の表と同じ', () => {
  for (const [m, v] of [[35, 0], [36, 120000], [179, 120000], [180, 145000], [239, 145000], [240, 170000], [299, 170000], [300, 220000], [359, 220000], [360, 270000], [419, 270000], [420, 320000], [480, 320000]]) assert.equal(ichijikin(m), v, `${m}`);
  assert.equal(ichijikin(36, true), 128500); assert.equal(ichijikin(35, true), 0); assert.equal(ichijikin(35.75), 0);
});
test('寡婦年金：額・期間・条件', () => {
  const w = { wifeMonths: 55 * 12 };
  // 40年納付なら満額847,300円の4分の3＝635,475円。60歳から65歳まで5年分
  const r = kafu({ paid: 480, ...w }); assert.equal(r.year, 635475); assert.equal(r.months, 60); assert.equal(r.total, 635475 * 5); assert.equal(r.wait, 60); assert.equal(r.better, 'nenkin');
  assert.equal(kafu({ paid: 240, wifeMonths: 62 * 12 + 6 }).months, 30);
  assert.equal(kafu({ paid: 240, wifeMonths: 779 }).months, 1); assert.equal(kafu({ paid: 240, wifeMonths: 779 }).better, 'ichiji');
  assert.equal(kafu({ paid: 119, ...w }).why, 'period'); assert.equal(kafu({ paid: 60, yuyo: 60, ...w }).why, '');
  // 猶予は期間には入るが額には入らない。全額免除は2分の1
  assert.equal(kafu({ paid: 60, yuyo: 60, ...w }).year, Math.round(847300 * 60 / 480 * 3 / 4)); assert.equal(kafu({ paid: 0, full: 120, ...w }).year, Math.round(847300 * 60 / 480 * 3 / 4));
  assert.equal(kafu({ paid: 0, full: 120, ...w }).lump, 0); assert.equal(kafu({ paid: 0, yuyo: 120, ...w }).why, 'zero');
  assert.equal(kafu({ paid: 240, married10: false, ...w }).why, 'married'); assert.equal(kafu({ paid: 240, wifeMonths: 780 }).why, 'age'); assert.equal(kafu({ paid: 240, wife: false }).why, 'other');
  // 一部免除は、4分の1・2分の1・4分の3の月数に数える
  assert.equal(kafu({ paid: 0, q3: 40, half: 40, q1: 40, ...w }).counted, 60);
  assert.equal(kafu({ paid: 240, kiso: true, ...w }).lump, 0);
  for (const bad of [{ paid: 481 }, { paid: 400, full: 100 }, { paid: -1 }, { paid: NaN }, { paid: 10.5 }, { wifeMonths: NaN }]) assert.throws(() => kafu({ paid: 240, ...w, ...bad }));
});
test('寡婦年金：説明文の例と早見表の死亡一時金（丸めない）', async () => {
  const r = kafu({ paid: 300, wifeMonths: 600 }); assert.equal(Math.round(r.total / 10000), 199); assert.equal(r.lump, 220000);
  const { kurashiGenerators } = await import('../scripts/generators-kurashi.mjs');
  assert.match(kurashiGenerators['kafu-table'](), /14\.5万円/);
});
