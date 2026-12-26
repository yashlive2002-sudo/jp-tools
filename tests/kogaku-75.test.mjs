import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kogaku70, kogakuKonzai } from '../assets/js/lib/kogaku.js';

// 健康保険法施行令の「75歳到達時特例対象療養」：限度額はすべて2分の1
test('一般：75歳になる月は外来11,000円、外来と入院で30,750円', () => {
  assert.equal(kogaku70({ cls: 'ippan', persons: [{ out: 200000, turning75: true }] }).burden, 11000);
  const r = kogaku70({ cls: 'ippan', persons: [{ out: 200000, stay: 500000, turning75: true }] });
  assert.equal(r.burden, 30750);
  assert.equal(r.refund, 140000 - 30750);
});

test('世帯の合算は、本人の分を半額にしたあと通常の限度額', () => {
  // 本人 30,750 ＋ 家族（入院50万円・2割＝10万円）＝ 130,750 → 61,500
  const r = kogaku70({ cls: 'ippan', persons: [{ stay: 500000, turning75: true }, { stay: 500000 }] });
  assert.equal(r.afterOut, 130750);
  assert.equal(r.burden, 61500);
});

test('非課税と現役並み、多数回該当、以前の時期も半分', () => {
  assert.equal(kogaku70({ cls: 'low2', persons: [{ stay: 1e6, turning75: true }] }).burden, 12850);
  assert.equal(kogaku70({ cls: 'low1', persons: [{ out: 1e6, turning75: true }] }).burden, 4000);
  // 区分ウ相当：42,900＋（100万−143,000）×1%＝51,470
  assert.equal(kogaku70({ cls: 'g1', persons: [{ stay: 1e6, turning75: true }] }).burden, 51470);
  assert.equal(kogaku70({ cls: 'g3', persons: [{ stay: 1e6, turning75: true }] }).burden, 135150 + 5495);
  assert.equal(kogaku70({ cls: 'ippan', many: true, persons: [{ stay: 1e6, turning75: true }] }).burden, 22200);
  assert.equal(kogaku70({ cls: 'ippan', period: 'old', persons: [{ stay: 1e6, turning75: true }] }).burden, 28800);
});

test('両方いる世帯でも、75歳になる人の分は先に半額になる', () => {
  const r = kogakuKonzai({ cls: 'u', cls70: 'ippan', items: [{ total: 1000000 }], persons: [{ out: 200000, turning75: true }] });
  assert.equal(r.over.burden, 11000);
  assert.equal(r.combined, 311000);
});
