// 平均・中央値・最頻値・標準偏差と加重平均。DOM に触らない純粋関数。
import { readNumber } from './suji.js';
const MAX = 5000;
const toNum = (s) => { const v = Number(s); if (!Number.isFinite(v) || Math.abs(v) > 1e12) throw new Error(`「${s.slice(0, 20)}」を数字として読めません`); return v; };

// 数字の後ろに付いていてもよい単位（長いものを先に書く）
const UNIT = '(?:cm|mm|km|kg|mg|ml|mL|m|g|L|円|点|人|個|歳|才|回|本|枚|件|冊|台|分|秒|度|%)';

/** 「1万4000円」「1.8万」を、単位を付けたまま数字に直す。読めないものはそのまま返す（後で「読めません」と止まる）。 */
const man = (p) => {
  if (!new RegExp(`^[-+]?¥?[\\d,.億万千]*[億万千][\\d,.億万千]*${UNIT}?$`).test(p)) return p;
  const v = readNumber(p); return v === null ? p : `${v}${/円$|¥/.test(p) ? '円' : (new RegExp(`${UNIT}$`).exec(p)?.[0] ?? '')}`;
};

/** 「①42 ②55」の丸数字は項目の番号。NFKC にすると「142」になってしまうので、先に外す。 */
export const dropMaru = (text) => String(text).replace(/[①-⑳]\s*(?=[-−－¥￥]?[0-9０-９])/g, ' ');

/** 表計算ソフトから「番号・値」の2列を貼ったとき、左の列が 1、2、3…と続いていれば番号とみなして外す。
 * 値の列が空の行（欠席など）は数えない。見出しの行は読み飛ばす。当てはまらなければ、そのまま返す。 */
export function dropSerialColumn(text) {
  const src = dropMaru(text);
  // 「1. 42」「1) 42」「1番 42点」のように、行の頭に 1、2、3…と番号が続くときは、番号を外す
  const rows = src.split(/\r\n?|\n/).filter((l) => l.trim()).map((l) => l.normalize('NFKC').trim().match(/^\(?(\d{1,4})(?:\)|番[:\s]*|\.(?=\s))\s*(\S.*)$/));
  if (rows.length >= 3 && rows.every((m, i) => m && m[1] === String(i + 1))) return { text: rows.map((m) => m[2]).join('\n'), numbered: rows.length };
  const lines = src.normalize('NFKC').split(/\r\n?|\n/).filter((l) => l.trim());
  if (lines.length > 1 && !/\d/.test(lines[0]) && lines[0].includes('\t')) lines.shift();
  const cells = lines.map((l) => l.split('\t').map((c) => c.trim()));
  if (cells.length < 3 || !cells.every((c, i) => c.length === 2 && c[0] === String(i + 1))) return { text: src, numbered: 0 };
  return { text: cells.map((c) => c[1]).join('\n'), numbered: cells.length };
}
/** 番号の列を外したときに、画面で知らせる一文。 */
export function serialNote(text) {
  const n = dropSerialColumn(text).numbered;
  return n ? `行の先頭の 1〜${n} は番号とみなして外しました。` : '';
}

/** 改行・空白・読点・カンマで区切る。「1,200」のような桁区切りも、3桁ごとなら1つの数として読む。
 * 表から貼り付けた「65点」「¥1,200」は単位を外して読む。「1m 50cm」のように単位がまざるときは、取り違えないように止める。 */
export function parseNumbers(text) {
  // 「1,200, 1,500」のように区切りのカンマが後ろに付いても、桁区切りはそのまま読めるように、前後のカンマは先に落とす
  const parts = dropSerialColumn(text).text.normalize('NFKC').replaceAll('−', '-').replace(new RegExp(`([\\d億万千]${UNIT})`, 'g'), '$1 ')
    .split(/[\s、;]+/).map((p) => p.replace(/^,+|,+$/g, '')).filter(Boolean)
    .map(man).flatMap((p) => (new RegExp(`^[-+]?¥?\\d{1,3}(,\\d{3})+(\\.\\d+)?${UNIT}?$`).test(p) ? [p.replaceAll(',', '')] : p.split(',').filter(Boolean).map(man)));
  if (!parts.length) throw new Error('数字を入れてください');
  if (parts.length > MAX) throw new Error(`一度に計算できるのは${MAX.toLocaleString('ja-JP')}個までです`);
  const units = new Set();
  const xs = parts.map((p) => {
    const m = p.match(new RegExp(`^([-+]?)(¥?)(\\d*\\.?\\d+)(${UNIT}?)$`));
    if (!m) return toNum(p);
    const unit = m[2] ? '円' : m[4];
    if (unit) units.add(unit === '才' ? '歳' : unit);
    return toNum(m[1] + m[3]);
  });
  if (units.size > 1) throw new Error(`単位がまざっています（${[...units].slice(0, 3).join('と')}）。1つの単位にそろえてください`);
  return xs;
}

export function stats(xs) {
  const n = xs.length, sum = xs.reduce((a, b) => a + b, 0), mean = sum / n;
  const s = [...xs].sort((a, b) => a - b);
  const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const ss = s[0] === s[n - 1] ? 0 : xs.reduce((a, b) => a + (b - mean) ** 2, 0);
  const count = new Map();
  for (const x of xs) count.set(x, (count.get(x) ?? 0) + 1);
  const top = Math.max(...count.values());
  // すべて1回ずつなら最頻値はなしとする
  const modes = top === 1 ? [] : [...count].filter(([, c]) => c === top).map(([x]) => x).sort((a, b) => a - b);
  return { n, sum, mean, median, modes, modeCount: top, min: s[0], max: s[n - 1], range: s[n - 1] - s[0], sdP: Math.sqrt(ss / n), sdS: n > 1 ? Math.sqrt(ss / (n - 1)) : null };
}

/** 1行に「値 重み」。加重平均 ＝ Σ(値×重み) ÷ Σ重み。 */
export function weighted(text) {
  const rows = dropMaru(text).normalize('NFKC').split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
    // 「85点 2単位」のように単位を付けて貼り付けても読む
    const p = l.split(/[\s、×x*]+/).filter(Boolean).map((c) => toNum(c.replaceAll(',', '').replace(/^¥?([-+]?\d*\.?\d+)(?:単位|点|円|個|人|本|枚|kg|g|%)?$/, '$1')));
    if (p.length !== 2) throw new Error(`${i + 1}行目は「値 重み」の2つの数字にしてください`);
    if (p[1] < 0) throw new Error(`${i + 1}行目の重みは0以上にしてください`);
    return p;
  });
  if (!rows.length) throw new Error('1行に「値 重み」の形で入れてください');
  if (rows.length > MAX) throw new Error(`一度に計算できるのは${MAX.toLocaleString('ja-JP')}行までです`);
  const weight = rows.reduce((a, [, w]) => a + w, 0);
  if (weight === 0) throw new Error('重みの合計が0です');
  const total = rows.reduce((a, [v, w]) => a + v * w, 0);
  return { n: rows.length, weight, total, mean: total / weight, simple: rows.reduce((a, [v]) => a + v, 0) / rows.length };
}
