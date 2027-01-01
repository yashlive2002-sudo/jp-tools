import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { guides } from '../guides.config.mjs';
import { tools, picks, months } from '../site.config.mjs';
import { nenkinTax } from '../assets/js/lib/shotokuzei.js';
import { jido, childSpan } from '../assets/js/lib/jido.js';
import { SPEED } from '../assets/js/lib/bingo.js';
import { holidayName } from '../assets/js/lib/holidays.js';
import { weekday } from '../assets/js/lib/dates.js';

const body = (slug) => guides.find((g) => g.slug === slug).steps.map((s) => `${s.h} ${s.p}`).join('\n');

test('まとめ記事: 短い名前があり、重ならず、ボタンが2つ並ぶ長さ', () => {
  const short = guides.map((g) => g.short);
  assert.equal(new Set(short).size, guides.length);
  for (const s of short) assert.ok(s && [...s].length <= 10, s);
});

test('まとめ記事: 同じ記事の1つの項目に、同じツールを2回出さない', () => {
  for (const g of guides) for (const s of g.steps) {
    const use = s.use.map(([u]) => u);
    assert.equal(new Set(use).size, use.length, `${g.slug} ${s.h}`);
  }
});

test('トップページの並び: 実在するツールだけで、重なりがない', () => {
  assert.equal(new Set(picks).size, picks.length);
  for (const p of picks) assert.ok(tools.some((t) => t.slug === p), p);
});

test('まとめ記事の数字: 年金に所得税がかかり始める額は、年金の税金の計算と同じ', () => {
  const man = Number(body('rogo').match(/所得税がかかるのは、年(\d+)万円を超えてから/)[1]) * 10000;
  assert.equal(nenkinTax({ income: man }).tax, 0);
  assert.ok(nenkinTax({ income: man + 10000 }).tax > 0);
});

test('まとめ記事の数字: 児童手当の合計とビンゴの目安は、ツールの計算と同じ', () => {
  const totals = Array.from({ length: 365 }, (_, i) => Date.UTC(2025, 0, 1 + i)).map((birth) => jido({ kids: [{ birth }], from: childSpan(birth).first }).total / 10000);
  assert.ok(body('kosodate').includes(`約${Math.min(...totals)}万〜${Math.max(...totals)}万円`));
  assert.ok(body('gakkou').includes(`30人なら${SPEED.find(([p]) => p === 30)[1]}個目`));
});

test('まとめ記事の数字: 2027年の行事と期限は、日付と曜日が合っている', () => {
  let n = 0;
  for (const slug of ['koyomi', 'kigen']) for (const m of body(slug).matchAll(/(?:(20\d\d)年)?(\d+)月(\d+)日（([日月火水木金土])）/g)) {
    assert.equal(weekday(Date.UTC(Number(m[1] ?? 2027), m[2] - 1, m[3])), m[4], `${slug} ${m[0]}`); n++;
  }
  assert.ok(n >= 12, String(n));
  assert.ok([1, 2, 3, 4, 5].every((d) => ['土', '日'].includes(weekday(Date.UTC(2027, 4, d))) || holidayName(Date.UTC(2027, 4, d))));
  assert.equal(weekday(Date.UTC(2027, 4, 9)), '日'); assert.equal(weekday(Date.UTC(2027, 5, 20)), '日');
});

test('年金の税金のページ: 「いくらから」の2つの額は計算と同じ', () => {
  const html = readFileSync(new URL('../pages/nenkinzei.html', import.meta.url), 'utf8');
  const [, jumin, tax] = html.match(/住民税は年(\d+)万円、所得税は年(\d+)万円を超えると/).map((x) => Number(x) * 10000);
  for (const [man, key] of [[jumin, 'jumin'], [tax, 'tax']]) {
    assert.equal(nenkinTax({ income: man })[key], 0); assert.ok(nenkinTax({ income: man + 10000 })[key] > 0, key);
  }
});

test('月ごとのおすすめは12か月分あり、どれも実際のツールで、同じ月に重ならない', () => {
  assert.equal(months.length, 12);
  for (const [i, list] of months.entries()) {
    assert.equal(list.length, 5, `${i + 1}月`); assert.equal(new Set(list.map(([s]) => s)).size, 5, `${i + 1}月に重なり`);
    for (const [slug, name] of list) { assert.ok(tools.some((t) => t.slug === slug), `${i + 1}月の ${slug} がない`); assert.ok(name && name.length <= 12, name); }
  }
});

test('給料と年金の両方がある人：例の数字と、引かれた所得税との差（nenkinzei の本文）', () => {
  const x = { income: 2000000, salary: 2400000, shakai: 400000 };
  const r = nenkinTax({ ...x, withheld: 11700 });
  assert.deepEqual([r.nenkin, r.kyuyo, r.chosei, r.shotoku, r.kazei, r.settle], [900000, 1500000, 100000, 2400000, 960000, 37300]);
  // 戻るときは1円まで、空欄なら出さない
  assert.equal(nenkinTax({ ...x, withheld: 60000 }).settle, -10992);
  assert.equal(nenkinTax(x).settle, null);
  // 給料だけの年末調整の額（本文の 11,700円）
  assert.equal(nenkinTax({ income: 0, salary: 2400000, shakai: 330000 }).tax, 11700);
  assert.throws(() => nenkinTax({ ...x, withheld: -1 }));
  assert.throws(() => nenkinTax({ ...x, withheld: 5000000 }), /円で/);
});

test('まとめ記事の表: 列の数がそろっていて、出典がある', () => {
  for (const g of guides.filter((x) => x.table)) {
    for (const r of g.table.rows) assert.equal(r.length, g.table.head.length + 1, `${g.slug} ${r[0]}`);
    // 制度の数字がある表には出典がいる。教科書の公式をまとめた表（formula）は対象外
    if (!g.table.formula) assert.ok(g.sources?.length, `${g.slug} に出典がない`);
  }
});
