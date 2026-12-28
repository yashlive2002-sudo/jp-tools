// 題名の問い（いくら？いつから？）に、最初の説明文で答えている。その数字が、早見表（ツールの計算）と同じか確かめる。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generators as G } from '../scripts/generators.mjs';

const plain = (s) => s.replace(/<[^>]+>/g, '');
/** 早見表より前の説明文。 */
const intro = (slug) => plain(readFileSync(new URL(`../pages/${slug}.html`, import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('<p>')).join('\n'));
/** 表を、行ごとの文字の配列にする。 */
const rows = (name) => [...G[name]().matchAll(/<tr>(.*?)<\/tr>/gs)].map((m) => [...m[1].matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/gs)].map((c) => plain(c[1]).trim()));
const row = (name, head) => { const r = rows(name).find((x) => x[0].replaceAll(' ', '') === head); assert.ok(r, `${name} に「${head}」の行がない`); return r; };
const has = (slug, text) => assert.ok(intro(slug).includes(text), `${slug}: 「${text}」が説明文にない`);
const num = (s) => Number(s.replace(/[^\d.]/g, ''));
const yen = (n) => n.toLocaleString('ja-JP');

test('答えの文: 非課税世帯の年収', () => {
  has('hikazei', `給与の年収${row('hikazei-kyuyo', 'なし')[1]}まで`); has('hikazei', `年金だけなら年${row('hikazei-nenkin', 'なし')[1]}まで`);
});
test('答えの文: 相続税がかかり始める額', () => {
  for (const [who, heirs] of [['子1人', 2], ['子2人', 3]]) has('sozoku', `${who}なら${yen(3000 + 600 * heirs)}万円`);
});
test('答えの文: 欠勤・医療費・iDeCo・社会保険・介護休業・借入可能額', () => {
  has('kekkin', `約${yen(Math.round(num(row('kekkin-table', '25万円')[1]) / 100) * 100)}円`);
  has('iryohi', `約${row('iryohi-table', '20万円')[3]}`);
  has('ideco', `約${row('ideco-table', '500万円')[2]}円`);
  const s = row('shakaihoken-table', '30万円'); has('shakaihoken', `本人が約${s[2]}円、会社が約${s[3]}円`);
  has('kaigo', `約${Math.round(num(row('kaigo-table', '30万円')[2]) / 10000)}万円`);
  const k = row('kariire-table', '500'); has('kariire', `約${num(k[3].split('（')[0]).toLocaleString('ja-JP')}万円`); has('kariire', `約${k[2]}万円`);
  has('koyokeizoku', `${row('koyokeizoku-table', '30万円')[2]}円`);
});
test('答えの文: 歩数・スピーチ・純アルコール', () => {
  const h = row('hosu-table', '10,000歩'); has('hosu', `1万歩は約${h[1]}、${h[2]}ほど`);
  has('speech', `3分で約${row('speech-table', '3分')[2]}`); has('speech', `1分で約${row('speech-table', '1分')[2]}`);
});
