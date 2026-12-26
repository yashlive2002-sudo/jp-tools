import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phases, sekki, kyureki, rokuyo, fromKyureki, moonAge, dayOf } from '../assets/js/lib/tsuki.js';
// 国立天文台「暦要項」2004〜2027年の朔・望（p）と二十四節気（s）。日本時間をそのまま UTC とみなした分。
const nao = JSON.parse(readFileSync(new URL('./nao-koyomi.json', import.meta.url)));
const D = (s) => Date.parse(s), iso = (t) => new Date(t).toISOString().slice(0, 10), DAY = 86400000;

test('新月・満月：天文台の24年分594個と、日付が全部同じ・時刻の差は1分以内', () => {
  let n = 0;
  for (const [y, v] of Object.entries(nao)) { const p = phases(Number(y)); assert.equal(p.length, v.p.length); v.p.forEach((m, i) => { n++; assert.equal(dayOf(m * 6e4), dayOf(p[i].at)); assert.ok(Math.abs(p[i].at / 6e4 - m) < 1); }); }
  assert.equal(n, 594);
});
test('二十四節気：天文台の24年分576個と、日付が全部同じ・時刻の差は1.5分以内', () => {
  let n = 0;
  for (const [y, v] of Object.entries(nao)) { const s = sekki(Number(y)).map((x) => x.at / 6e4).sort((a, b) => a - b); [...v.s].sort((a, b) => a - b).forEach((m, i) => { n++; assert.equal(dayOf(m * 6e4), dayOf(s[i] * 6e4)); assert.ok(Math.abs(s[i] - m) < 1.5); }); }
  assert.equal(n, 576);
});
test('旧暦：中秋の名月と七夕が、天文台の一覧（2011〜2032年）と同じ', () => {
  const meigetsu = '09-12 09-30 09-19 09-08 09-27 09-15 10-04 09-24 09-13 10-01 09-21 09-10 09-29 09-17 10-06 09-25 09-15 10-03 09-22 09-12 10-01 09-19'.split(' ');
  const tanabata = '08-06 08-24 08-13 08-02 08-20 08-09 08-28 08-17 08-07 08-25 08-14 08-04 08-22 08-10 08-29 08-19 08-08 08-26 08-16 08-05 08-24 08-12'.split(' ');
  meigetsu.forEach((s, i) => assert.equal(iso(fromKyureki(2011 + i, 8, 15)), `${2011 + i}-${s}`)); tanabata.forEach((s, i) => assert.equal(iso(fromKyureki(2011 + i, 7, 7)), `${2011 + i}-${s}`));
});
test('旧暦：毎日1日ずつ進み、月は29日か30日', () => {
  let p = kyureki(D('2024-01-01')), len = [];
  for (let t = D('2024-01-02'); t <= D('2032-12-31'); t += DAY) { const k = kyureki(t); if (k.day === 1) { len.push(p.day); assert.ok(k.leap ? k.month === p.month : k.month === (p.month % 12) + 1); } else assert.ok(k.day === p.day + 1 && k.month === p.month && k.leap === p.leap); p = k; }
  assert.ok(len.every((x) => x === 29 || x === 30)); assert.throws(() => kyureki(D('2033-01-01')));
});
test('六曜：旧暦の月の1日で決まり、月の中では6日ごとにくり返す', () => {
  assert.deepEqual([[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1]].map(([m]) => rokuyo(fromKyureki(2027, m, 1))), ['先勝', '友引', '先負', '仏滅', '大安', '赤口']);
  assert.equal(rokuyo(fromKyureki(2027, 7, 1)), '先勝'); assert.equal(rokuyo(D('2027-02-07')), '先勝'); assert.equal(rokuyo(D('2025-07-25')), rokuyo(D('2025-06-25'))); // うるう6月も6月と同じ
  assert.equal(rokuyo(fromKyureki(2026, 8, 15)), '仏滅'); // 名月は必ず仏滅
});
test('月齢：新月の日は1未満か29前後、満月の日は13〜16', () => {
  for (let y = 2024; y <= 2032; y++) for (const p of phases(y)) { const a = moonAge(dayOf(p.at)); assert.ok(p.full ? a > 13 && a < 16.5 : a < 0.6 || a > 28.6, `${iso(p.at)} ${a}`); }
});
