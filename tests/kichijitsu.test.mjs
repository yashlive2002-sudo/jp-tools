import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kichijitsu, kichijitsuList, dayKanshi } from '../assets/js/lib/kichijitsu.js';

const md = (t) => new Date(t).toISOString().slice(5, 10);
const D = (s) => Date.parse(s);

test('日の干支（2000-01-01 は戊午）', () => {
  assert.equal(dayKanshi(D('2000-01-01')), 54);
  assert.equal(dayKanshi(D('1969-12-31')), 16);
});
test('2027年の天赦日6回と、一粒万倍日60回（公開されている暦の一覧と照合）', () => {
  const r = kichijitsuList(2027);
  assert.deepEqual(r.tensha.map(md), ['02-28', '04-29', '05-15', '07-14', '09-26', '12-11']);
  assert.equal(r.manbai.length, 60);
  assert.deepEqual(r.manbai.filter((t) => t < D('2027-04-01')).map(md), ['01-09', '01-12', '01-21', '01-24', '02-02', '02-08', '02-15', '02-20', '02-27', '03-04', '03-07', '03-12', '03-19', '03-24', '03-31']);
  assert.deepEqual(r.tensha.filter((t) => r.manbai.includes(t)).map(md), ['07-14', '09-26', '12-11']);
});
test('2026年の天赦日と、年の始め（前の年の大雪からの節月）', () => {
  assert.deepEqual(kichijitsuList(2026).tensha.map(md), ['03-05', '05-04', '05-20', '07-19', '10-01', '12-16']);
  assert.equal(kichijitsu(D('2026-01-01')).manbai, true);
});
