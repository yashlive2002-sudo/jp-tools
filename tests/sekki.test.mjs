import { test } from 'node:test';
import assert from 'node:assert/strict';
import { list, around, greetings, YEARS, INFO } from '../assets/js/lib/sekki.js';
import { sekki, SEKKI } from '../assets/js/lib/tsuki.js';
const md = (t) => { const d = new Date(t); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const D = (s) => Date.parse(s);

test('2027年の二十四節気は、国立天文台の暦要項と同じ日', () => {
  assert.equal(list(2027).map((s) => `${s.name}${md(s.at)}`).join(' '), '小寒1/5 大寒1/20 立春2/4 雨水2/19 啓蟄3/6 春分3/21 清明4/5 穀雨4/20 立夏5/6 小満5/21 芒種6/6 夏至6/21 小暑7/7 大暑7/23 立秋8/8 処暑8/23 白露9/8 秋分9/23 寒露10/8 霜降10/24 立冬11/8 小雪11/22 大雪12/7 冬至12/22');
});
test('24個すべてに読みと意味があり、日付の順に並ぶ', () => {
  assert.deepEqual(Object.keys(INFO).sort(), [...SEKKI].sort());
  for (const y of YEARS) { const l = list(y); assert.equal(l.length, 24); l.forEach((s, i) => i && assert.ok(s.at > l[i - 1].at)); }
});
test('見込みの年も、計算の誤差（1.5分以内）では日付が変わらない', () => {
  const close = [];
  for (const y of YEARS.filter((v) => v > 2027)) for (const s of sekki(y)) { const m = (s.at % 864e5) / 6e4; if (m <= 1.5 || m >= 1438.5) close.push(`${y}年${s.name}${md(s.at)}`); }
  assert.deepEqual(close, ['2030年雨水2/18']); // ページのFAQに注意を書いている
});
test('その日の節気と次の節気。年をまたぐ', () => {
  const a = around(D('2026-12-28'));
  assert.deepEqual([a.now.name, a.next.name, a.days, a.today], ['冬至', '小寒', 8, false]);
  assert.deepEqual([around(D('2027-01-04')).now.name, around(D('2027-01-05')).now.name, around(D('2027-01-05')).today], ['冬至', '小寒', true]);
  assert.equal(around(D('2026-01-01')).now.name, '冬至'); assert.equal(around(D('2032-12-31')).next.name, '小寒');
  assert.throws(() => around(D('2025-12-31'))); assert.throws(() => around(D('2033-01-01'))); assert.throws(() => around(NaN));
});
test('あいさつ状の時期（2027年・うるう年の2028年）', () => {
  assert.deepEqual(greetings(2027).map((g) => `${g.name}${md(g.from)}-${md(g.to)}`), ['寒中見舞い1/8-2/3', '余寒見舞い2/4-2/28', '暑中見舞い7/7-8/7', '残暑見舞い8/8-8/31']);
  assert.equal(md(greetings(2028)[1].to), '2/29');
});
