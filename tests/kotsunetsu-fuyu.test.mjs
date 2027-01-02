import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { costByWatts } from '../assets/js/lib/denki.js';

test('電気代のページの冬の暖房の表と本文の金額は、計算と一致する', () => {
  const html = readFileSync(new URL('../pages/denki.html', import.meta.url), 'utf8');
  const yen = (x) => `${x.toLocaleString('ja-JP', { maximumFractionDigits: 1 })}円`;
  for (const w of [300, 600, 900, 1200]) {
    const h = (hours) => costByWatts({ watts: w, hoursPerDay: hours, price: 31 });
    const row = `<tr><td>${w.toLocaleString('ja-JP')}W</td><td>${yen(h(1).hour.yen)}</td><td>${yen(h(3).month.yen)}</td><td>${yen(h(8).month.yen)}</td></tr>`;
    assert.ok(html.includes(row), row);
  }
  assert.ok(html.includes('約8,928円') && html.includes('約4,464円') && html.includes('144kWh'));
});
