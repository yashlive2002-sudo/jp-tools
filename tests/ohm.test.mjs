import test from 'node:test';
import assert from 'node:assert/strict';
import { parseValue, solve, parseList, combine, energy, fmt, parsePower, parseMinutes, parseRise, scale } from '../assets/js/lib/ohm.js';

const near = (a, b) => assert.ok(Math.abs(a - b) <= Math.abs(b) * 1e-9, `${a} != ${b}`);

test('ohm：どの2つを入れても同じ組になる', () => {
  const all = { V: 6, I: 0.2, R: 30, P: 1.2 };
  for (const [a, b] of [['V', 'I'], ['V', 'R'], ['V', 'P'], ['I', 'R'], ['I', 'P'], ['R', 'P']]) {
    const s = solve({ [a]: all[a], [b]: all[b] });
    for (const k of Object.keys(all)) near(s[k], all[k]);
  }
});

test('ohm：1つや3つではエラー', () => {
  assert.throws(() => solve({ V: 6 }), /2つを入れて/);
  assert.throws(() => solve({ V: 6, I: 1, R: 6 }), /2つだけ/);
});

test('ohm：単位つき・全角・桁区切りを読む', () => {
  near(parseValue('4.7kΩ', 'R'), 4700);
  near(parseValue('4.7k', 'R'), 4700);
  near(parseValue('２００ｍＡ', 'I'), 0.2);
  near(parseValue('200', 'I', 1e-3), 0.2);
  near(parseValue('0.5A', 'I', 1e-3), 0.5);
  near(parseValue('1M\u2126', 'R'), 1e6);
  near(parseValue('1,500W', 'P'), 1500);
  near(parseValue('.5', 'V'), 0.5);
  near(parseValue('30オーム', 'R'), 30);
  assert.equal(parseValue('  ', 'V'), null);
  for (const bad of ['abc', '-5', '1.2.3', '.', 'k', '6A']) assert.throws(() => parseValue(bad, 'V'), /読めません/, bad);
  assert.throws(() => parseValue('0', 'R'), /0より大きい/);
  assert.throws(() => parseValue('9'.repeat(20), 'V'), /大きすぎる/);
});

test('ohm：直列と並列の合成抵抗', () => {
  near(combine(parseList('10 20 30'), 'series').R, 60);
  near(combine(parseList('10、20、30'), 'parallel').R, 60 / 11);
  near(combine(parseList('20\n30'), 'parallel').R, 12);
  assert.deepEqual(parseList('10,20,30'), [10, 20, 30]);
  assert.deepEqual(parseList('1k + 500'), [1000, 500]);
  const s = combine([20, 30], 'series', 10);
  near(s.I, 0.2); near(s.parts[0].V, 4); near(s.parts[1].V, 6);
  const p = combine([20, 30], 'parallel', 6);
  near(p.I, 0.5); near(p.parts[0].I, 0.3); near(p.parts[1].I, 0.2); near(p.P, 3);
});

test('ohm：紛らわしい区切り・個数の上限', () => {
  assert.throws(() => parseList('100,200,300'), /1つの数とも/);
  assert.throws(() => parseList('1,000 2,000'), /1つの数とも/);
  assert.throws(() => parseList('10'), /2つ以上/);
  assert.throws(() => parseList(Array(21).fill('1').join(' ')), /20個まで/);
});

test('ohm：電力量と水の温度', () => {
  const e = energy(6, 300, 100);
  near(e.J, 1800); near(e.Wh, 0.5); near(e.rise, 1800 / 420);
  assert.equal(energy(100, 3600).Wh, 100);
  assert.equal(fmt(60 / 11), '5.45455');
});

test('ohm：大文字のK・単位の前の空白', () => {
  near(parseValue('4.7KΩ', 'R'), 4700);
  assert.deepEqual(parseList('4.7 kΩ 330 Ω'), [4700, 330]);
  assert.throws(() => parseValue('5分', 't'), /例：12、0.5）/);
});

test('ohm：電力の欄は「電圧と電流」「電熱線の表示」でも読める', () => {
  assert.equal(parsePower('6V 1.5A'), 9);
  assert.equal(parsePower('１００V×２００mA'), 20);
  assert.equal(parsePower('6V-9W'), 9);
  assert.equal(parsePower('1.5kW'), 1500);
  assert.throws(() => parsePower('6V'), /読めません/);
  assert.equal(parseMinutes('300秒'), 5);
  assert.equal(parseMinutes('5分間'), 5);
  assert.equal(parseRise('4.2℃'), 4.2);
  assert.throws(() => parseRise('4W'), /読めません/);
});

test('ohm：発熱の実験は、比例と反比例で1つの値を出す', () => {
  const base = { P: 6, t: 5, g: 100, rise: 4 };
  assert.deepEqual(scale(base, { P: 12, t: 10, g: 200, rise: null }), { key: 'rise', value: 8 });
  assert.equal(scale(base, { P: 6, t: null, g: 100, rise: 10 }).value, 12.5);
  assert.equal(scale(base, { P: null, t: 5, g: 100, rise: 6 }).value, 9);
  assert.equal(scale(base, { P: 6, t: 10, g: null, rise: 4 }).value, 200);
  assert.throws(() => scale(base, { P: null, t: null, g: 100, rise: 4 }), /1つだけ/);
  assert.throws(() => scale({ ...base, rise: null }, base), /4つとも/);
});

test('ohm：カタカナの単位や、問題文の書き方を読む', () => {
  assert.equal(parseValue('6ボルト', 'V'), 6);
  near(parseValue('500ミリアンペア', 'I'), 0.5);
  assert.equal(parseValue('2キロオーム', 'R'), 2000);
  assert.equal(parseValue('100cm³', 'g'), 100);
  assert.equal(parseValue('100mL', 'g'), 100);
  assert.equal(parseValue('100グラム', 'g'), 100);
  for (const s of ['6ワット', '6V、1.5A', '6.0V,1.5A', '電圧6V 電流1.5A']) near(parsePower(s), s === '6ワット' ? 6 : 9);
  assert.equal(parseMinutes('1分30秒'), 1.5);
  assert.equal(parseRise('4.2゜C'), 4.2);
  assert.throws(() => parseRise('4K'), /読めません/);
  assert.throws(() => parseValue('6アンペア', 'V'), /読めません/);
});
