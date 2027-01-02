import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jido, monthAmounts, childSpan, ym, toYm } from '../assets/js/lib/jido.js';
const t = (s) => Date.parse(s + 'T00:00:00Z'), at = (kids, y, m) => monthAmounts(kids.map((k) => ({ birth: t(k), care: true })), ym(y, m)).map((x) => x.amount);

test('中野区の例（21歳・16歳・14歳・11歳）', () => {
  assert.deepEqual(at(['2003-06-01', '2008-06-01', '2010-06-01', '2013-06-01'], 2024, 10), [0, 10000, 30000, 30000]);
});
test('3歳の誕生月まで15,000円、翌月から10,000円', () => {
  assert.deepEqual([at(['2025-05-20'], 2025, 5), at(['2025-05-20'], 2025, 6), at(['2025-05-20'], 2028, 5), at(['2025-05-20'], 2028, 6)].flat(), [0, 15000, 15000, 10000]);
  assert.equal(childSpan(t('2025-05-01')).young, ym(2028, 5));
});
test('18歳の年度末まで。4月1日生まれは1年早い', () => {
  assert.deepEqual([at(['2008-04-02'], 2027, 3), at(['2008-04-02'], 2027, 4), at(['2008-04-01'], 2026, 3), at(['2008-04-01'], 2026, 4)].flat(), [10000, 0, 10000, 0]);
});
test('22歳の年度末を過ぎると、第3子の3万円がなくなる', () => {
  const k = ['2004-07-10', '2010-07-10', '2015-07-10'];
  assert.deepEqual(at(k, 2027, 3), [0, 10000, 30000]); assert.deepEqual(at(k, 2027, 4), [0, 10000, 10000]);
  const no = k.map((x, i) => ({ birth: t(x), care: i !== 0 })); assert.deepEqual(monthAmounts(no, ym(2026, 5)).map((x) => x.amount), [0, 10000, 10000]);
});
test('生まれてからの合計は、4月2日生まれ245万円、3月生まれ234万円', () => {
  for (const [b, sum] of [['2026-04-02', 2450000], ['2026-03-31', 2340000], ['2026-04-01', 2330000]]) assert.equal(jido({ kids: [{ birth: t(b) }], from: ym(2026, 1) }).total, sum);
});
test('節目と合計が合う', () => {
  const r = jido({ kids: ['2016-08-01', '2019-01-15', '2026-11-30'].map((x) => ({ birth: t(x), care: true })), from: ym(2027, 1) });
  assert.equal(r.now, 50000); assert.equal(r.each.reduce((a, b) => a + b), r.total);
  assert.equal(r.steps.reduce((s, x) => s + x.sum * (x.to - x.from + 1), 0), r.total); assert.deepEqual(toYm(r.end), { y: 2045, m: 3 });
  // 長子（2016年8月生まれ）の22歳の年度末は2039年3月
  assert.ok(r.steps.some((x) => x.from === ym(2039, 4) && x.amounts[2] === 10000));
});
test('入力の確認', () => { assert.throws(() => jido({ kids: [{ birth: NaN }], from: ym(2027, 1) })); assert.throws(() => jido({ kids: [{ birth: t('2026-01-01') }], from: ym(2024, 9) })); });
test('1日生まれも、3歳の誕生月まで15,000円（児童手当法：月の初日に生まれた子は、出生の日から3年を経過したかで見る）', () => {
  assert.deepEqual([at(['2024-05-01'], 2027, 5), at(['2024-05-01'], 2027, 6)], [[15000], [10000]]);
});

test('児童手当: 2027年の振込日の表（休みの日は直前の営業日）', async () => {
  const { generators } = await import('../scripts/generators.mjs');
  const html = generators['jido-2027']();
  const rows = [...html.matchAll(/<tr><th>(\d+)月<br>.*?<\/th>(.*?)<\/tr>/g)].map((r) => [...r[2].matchAll(/<td>(.*?)<\/td>/g)].map((c) => c[1]));
  assert.deepEqual(rows, [
    ['2月10日（水）', '2月12日（金）', '2月15日（月）'],
    ['4月9日（金）', '4月12日（月）', '4月15日（木）'],
    ['6月10日（木）', '6月11日（金）', '6月15日（火）'],
    ['8月10日（火）', '8月12日（木）', '8月13日（金）'],
    ['10月8日（金）', '10月12日（火）', '10月15日（金）'],
    ['12月10日（金）', '12月10日（金）', '12月15日（水）'],
  ]);
});

test('児童扶養手当・特別児童扶養手当: 2027年の振込日の表（休みの日は直前の営業日）', async () => {
  const { generators } = await import('../scripts/generators.mjs');
  const rows = (k) => [...generators[k]().matchAll(/<tr><th>\d+月<br>.*?<\/th>(.*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<td>(.*?)<\/td>/g)].map((c) => c[1]));
  assert.deepEqual(rows('jifu-2027'), [
    ['1月8日（金）', '1月8日（金）'],
    ['3月11日（木）', '3月10日（水）'],
    ['5月11日（火）', '5月10日（月）'],
    ['7月9日（金）', '7月9日（金）'],
    ['9月10日（金）', '9月10日（金）'],
    ['11月11日（木）', '11月10日（水）'],
  ]);
  assert.deepEqual(rows('tokuji-2027'), [['4月9日（金）'], ['8月10日（火）'], ['11月11日（木）']]);
});

test('年金生活者支援給付金: 2027年の振込日は年金の支給日と同じ', async () => {
  const { generators } = await import('../scripts/generators.mjs');
  const rows = [...generators['shien-2027']().matchAll(/<td>(.*?)<\/td>/g)].map((c) => c[1]);
  assert.deepEqual(rows, ['2月15日（月）', '4月15日（木）', '6月15日（火）', '8月13日（金）', '10月15日（金）', '12月15日（水）']);
});
