import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lastYear } from '../assets/js/lib/sakanobori.js';

const page = (s) => readFileSync(new URL(`../pages/${s}.html`, import.meta.url), 'utf8');

test('還付申告の書類の一覧と、そこへのリンクがある', () => {
  assert.match(page('kanpu'), /id="shorui"/);
  assert.match(page('iryomeisai'), /kanpu\/#shorui/);
  assert.equal(lastYear(2022), 2027);
  assert.match(page('kanpu'), /2022年分は2027年12月31日まで/);
});

test('過ぎた期限（2021年分の2026年12月31日）を、これからの期限のように書かない', () => {
  for (const s of ['iryohi', 'tochu']) assert.doesNotMatch(page(s), /2026年12月31日までです/);
});
