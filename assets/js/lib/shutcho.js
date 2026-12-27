// 出張の旅費の精算。DOM に触らない純粋関数。金額は円。
import { readNumber } from './suji.js';
const MAX = 100000000;
const ok = (v, name, max = MAX) => { if (!(v >= 0 && v <= max)) throw new Error(`${name}は0〜${max.toLocaleString('ja-JP')}で入れてください`); };
// 金額は「14,000」「14000」のほか「1万4000」「1.8万」も読む。単位の付いた部分も金額に含める
const NUM = '(?:\\d{1,3}(?:,\\d{3})+|\\d+)';
const AMOUNT = `(?:${NUM}(?:\\.\\d+)?[万千])+${NUM}?|${NUM}`;
const LINE = new RegExp(`^(.*?)[\\s:]*[¥\\\\]?(${AMOUNT})\\s*円?\\s*(?:[×xX*]\\s*(\\d+)\\s*(?:回|枚|人|泊|日|本)?)?$`);
/** 1行に「名前 金額」。「14,000×2」のような回数も読む。 */
export function parseItems(text) {
  const out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const s = raw.normalize('NFKC').trim(); if (!s) continue;
    const m = s.match(LINE), value = m ? readNumber(m[2]) : null;
    // 名前の終わりに「1万」などが残るときは、金額の一部を名前と取り違えているので読まない
    if (value === null || !Number.isInteger(value) || /[-−.,]$|\d\s*[億万千百]\s*$/.test(m[1])) throw new Error(`「${s.slice(0, 20)}」の金額が読めません。「新幹線 14,000」のように入れてください`);
    const yen = value * (m[3] ? Number(m[3]) : 1);
    ok(yen, '金額'); out.push({ name: m[1].trim() || '（名前なし）', yen });
  }
  return out;
}
/** days は0.5日きざみ。diff がプラスなら会社から受け取る、マイナスなら返す。 */
export function settle({ days = 0, daily = 0, nights = 0, hotel = 0, km = 0, kmYen = 0, items = [], advance = 0 }) {
  ok(days, '日数', 366); ok(nights, '泊数', 366); ok(daily, '日当', 1000000); ok(hotel, '1泊の宿泊費', 1000000); ok(km, '距離', 100000); ok(kmYen, '1kmの額', 1000); ok(advance, '仮払い');
  if (!Number.isInteger(days * 2)) throw new Error('日数は0.5日きざみで入れてください');
  if (!Number.isInteger(nights)) throw new Error('泊数は整数で入れてください');
  const r = { daily: Math.round(days * daily), hotel: Math.round(nights * hotel), car: Math.round(km * kmYen), items: items.reduce((a, x) => a + x.yen, 0) };
  const total = r.daily + r.hotel + r.car + r.items;
  return { ...r, total, diff: total - advance };
}
