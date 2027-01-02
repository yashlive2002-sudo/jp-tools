import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kanpu } from '../assets/js/lib/kanpu.js';

test('還付金のページの計算の例は、計算と一致する', () => {
  const html = readFileSync(new URL('../pages/kanpu.html', import.meta.url), 'utf8');
  const slip = { shiharai: 5000000, gensen: 91600, ato: 3560000, kojo: 1763132, gifts: {} };
  const n = (x) => x.toLocaleString('ja-JP');
  const rows = [['医療費控除だけ', { paid: 250000 }], ['ふるさと納税だけ', { furusato: 50000 }], ['両方まとめて', { paid: 250000, furusato: 50000 }]].map(([name, add]) => {
    const r = kanpu({ ...slip, ...add });
    const both = name === '両方まとめて', cell = (x) => (both ? `<td><strong>約${n(x)}円</strong></td>` : `<td>約${n(x)}円</td>`);
    const row = `<tr><th>${name}</th>${cell(r.refund)}${cell(Math.floor(r.jumin / 100) * 100)}</tr>`;
    assert.ok(html.includes(row), row);
    return r.refund;
  });
  assert.ok(html.includes(`足すと${n(rows[0] + rows[1])}円で、まとめて計算した${n(rows[2])}円`));
});
