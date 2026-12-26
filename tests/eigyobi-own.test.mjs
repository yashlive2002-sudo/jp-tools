import test from 'node:test';
import assert from 'node:assert/strict';
import { parseClosedDays, closedReason, countBusinessDays, addBusinessDays } from '../assets/js/lib/holidays.js';
import { parseISODate, formatISO } from '../assets/js/lib/dates.js';
import { parseNumbers } from '../assets/js/lib/heikin.js';

const d = parseISODate;
const why = (iso, text) => closedReason(d(iso), { saturday: false, holidays: false, custom: parseClosedDays(text) });

test('会社の休み：毎年の日・期間・年またぎ・名前', () => {
  assert.equal(why('2027-08-13', '8/13'), '会社の休み');
  assert.equal(why('2028-08-13', '8月13日'), '日曜'); // 日曜に重なる日は、日曜として数える
  assert.equal(why('2029-08-14', '８月１３日〜１６日　お盆'), 'お盆');
  assert.equal(why('2026-08-17', '8/13〜8/16'), null);
  assert.equal(why('2026-12-31', '12/30～1/3'), '会社の休み');
  assert.equal(why('2027-01-02', '12/30-1/3'), '会社の休み');
  assert.equal(why('2026-06-01', '6/1(月) 創立100周年記念日'), '創立100周年記念日');
  assert.equal(why('2028-02-29', '2/29'), '会社の休み');
});

test('会社の休み：年を書くとその年だけ', () => {
  for (const t of ['2027/6/1', '2027-06-01', '2027年6月1日']) {
    assert.equal(why('2027-06-01', t), '会社の休み');
    assert.equal(why('2026-06-01', t), null);
  }
  assert.equal(why('2027-01-04', '2026/12/29〜1/4'), '会社の休み');
  assert.equal(why('2026-08-14', '2026-08-13 - 2026-08-16'), '会社の休み');
});

test('会社の休み：区切りと読めない書き方', () => {
  assert.equal(parseClosedDays('8/13、8/14, 8/15\n\n8/16').length, 4);
  assert.deepEqual(parseClosedDays('  '), []);
  for (const bad of ['8/13 8/14', 'お盆', '2/30', '13/1', '8/16〜13', '2027/6/2〜2027/6/1', '2027/2/29', '2026/1/1〜2028/1/1', '8/13〜2027/8/16']) {
    assert.throws(() => parseClosedDays(bad), /読み取れません/, bad);
  }
  assert.throws(() => parseClosedDays('8/1\n'.repeat(201)), /200件/);
});

test('会社の休み：営業日数に反映し、土日と二重に数えない', () => {
  const custom = parseClosedDays('8/13〜8/16');
  assert.equal(countBusinessDays(d('2026-08-01'), d('2026-08-31')).business, 20);
  assert.equal(countBusinessDays(d('2026-08-01'), d('2026-08-31'), { custom }).business, 18);
  assert.equal(formatISO(addBusinessDays(d('2026-08-12'), 1, { custom }).date), '2026-08-17');
});

test('会社の休み：1年中が休みなら止まらずにエラー', () => {
  const custom = parseClosedDays('1/1〜12/31');
  for (const n of [0, 1, -1]) assert.throws(() => addBusinessDays(d('2026-08-12'), n, { custom }), /営業日がほとんどありません/);
});

test('平均：区切りのカンマが後ろに付いても、桁区切りを分けない', () => {
  assert.deepEqual(parseNumbers('1,200, 1,500, 980'), [1200, 1500, 980]);
  assert.deepEqual(parseNumbers('1, 2, 3,'), [1, 2, 3]);
});

test('日付に空白なしで名前を続けて書ける', () => {
  assert.equal(parseClosedDays('8/13〜8/16お盆')[0].name, 'お盆');
  assert.equal(parseClosedDays('8月13日夏季休業')[0].name, '夏季休業');
  assert.equal(parseClosedDays('8/13(木)お盆')[0].name, 'お盆');
  // 期間や別の日らしい書き方は、黙って1日だけにせず止める
  for (const s of ['8/13〜お盆', '8/13から', '8/13と14日', '8/13・14', '8/13以降', '8/13より', '8月13日まで']) assert.throws(() => parseClosedDays(s), Error, s);
});

test('毎週の定休日と、日曜営業', () => {
  const a = d('2026-08-01'), b = d('2026-08-31');
  assert.equal(countBusinessDays(a, b, { saturday: false, sunday: false, holidays: false, weekly: [3] }).business, 27); // 水曜定休
  assert.equal(countBusinessDays(a, b, { saturday: false, weekly: [4] }).business, 21); // 日曜・祝日・木曜が休み
  assert.equal(countBusinessDays(a, b).business, 20);
  assert.equal(closedReason(d('2026-08-05'), { weekly: [3] }), '定休日（水曜）');
  assert.equal(closedReason(d('2026-08-09'), { sunday: false }), null);
  // 水曜定休で金曜の次の営業日は土曜。火曜の次は木曜
  const o = { saturday: false, sunday: false, holidays: false, weekly: [3] };
  assert.equal(formatISO(addBusinessDays(d('2026-08-04'), 1, o).date), '2026-08-06');
  assert.throws(() => addBusinessDays(a, 1, { weekly: [1, 2, 3, 4, 5] }), /営業日がほとんどありません/);
});
