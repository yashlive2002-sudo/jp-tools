import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { readNumber, readMonth, unitSlip, yenText } from '../assets/js/lib/suji.js';

test('貼り付けた文字を数にする', () => {
  for (const [s, v] of [['1234', 1234], ['1,234', 1234], ['１２，３４５円', 12345], ['¥1,234', 1234], ['￥1,234-', 1234], ['¥30,000ー', 30000], ['5万', 50000], ['５万円', 50000], ['1.5万円', 15000], ['3万5千円', 35000],
    ['1億2,000万円', 120000000], ['2万3500円', 23500], ['約3万円', 30000], ['1 234', 1234], [' 25.5 kg\n', 25.5], ['8.5%', 8.5], ['-3', -3], ['−3', -3], ['▲1,200', -1200], ['△1,200円', -1200], ['(1,200)', -1200], ['-¥500', -500], ['0', 0], ['.5', 0.5], ['1.1万', 11000], ['35歳', 35], ['60㎡', 60]]) assert.equal(readNumber(s), v, s);
});
test('1つの数として読めないものは null（違う数を入れない）', () => {
  for (const s of ['1時間30分', '2026-12-26', '2026/12/26', '9:30', '1/2', '100〜200', '1,200, 1,500', '12,34', '円', 'abc', '3千万円', '5百万', '1.2.3', '03-1234-5678', '10 000円と5円', '2万3万']) assert.equal(readNumber(s), null, s);
});
test('「万円」の欄では、単位を見て万円に直す', () => {
  for (const [s, v] of [['500万円', 500], ['500万', 500], ['5,000,000円', 500], ['500', 500], ['1億円', 10000], ['1億2000万', 12000], ['345万6,789円', 345.6789], ['500.5', 500.5]]) assert.equal(readNumber(s, { man: true }), v, s);
});
test('年月を読む', () => {
  for (const [s, v] of [['2027年1月', '2027-01'], ['２０２７／１２', '2027-12'], ['2027-01', '2027-01'], ['2027.3', '2027-03'], ['2027-13', null], ['27-1', null], ['', null]]) assert.equal(readMonth(s), v, s);
});
test('古い iPhone（iOS 16.3 まで）で動かなくなる「後読み」を使わない', () => {
  for (const dir of ['assets/js', 'assets/js/lib', 'pages']) for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((n) => /\.(js|html)$/.test(n))) assert.doesNotMatch(readFileSync(new URL(`../${dir}/${f}`, import.meta.url), 'utf8'), /\(\?<[=!]/, `${dir}/${f}`);
});
test('円と万円の入れまちがいらしい数を見つけて、直した数を返す', () => {
  assert.deepEqual(unitSlip({ value: 5000000, unit: '万円', usual: 500 }), { now: '500億円', fix: 500, to: '500万円' });
  assert.deepEqual(unitSlip({ value: 30, unit: '円', usual: 300000 }), { now: '30円', fix: 300000, to: '30万円' });
  assert.deepEqual(unitSlip({ value: 25.5, unit: '円', usual: 250000 }), { now: '26円', fix: 255000, to: '25万5,000円' });
  // ふつうの数、少ない額がありえる欄、ほかの単位では知らせない
  for (const o of [{ value: 99999, unit: '万円', usual: 500 }, { value: 1000, unit: '円', usual: 300000 }, { value: 500, unit: '円', usual: 100000 }, { value: 0, unit: '円', usual: 300000 }, { value: 5000000, unit: '', usual: 5 }, { value: NaN, unit: '円', usual: 300000 }]) assert.equal(unitSlip(o), null, JSON.stringify(o));
});
test('円の額を億・万で書く', () => {
  for (const [n, t] of [[0, '0円'], [30, '30円'], [100000000, '1億円'], [123456789, '1億2,345万6,789円'], [300000, '30万円']]) assert.equal(yenText(n), t);
});
