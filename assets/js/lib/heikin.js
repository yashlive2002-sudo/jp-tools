// 平均・中央値・最頻値・標準偏差と加重平均。DOM に触らない純粋関数。
const MAX = 5000;
const toNum = (s) => { const v = Number(s); if (!Number.isFinite(v) || Math.abs(v) > 1e12) throw new Error(`「${s.slice(0, 20)}」を数字として読めません`); return v; };

/** 改行・空白・読点・カンマで区切る。「1,200」のような桁区切りも、3桁ごとなら1つの数として読む。 */
export function parseNumbers(text) {
  // 「1,200, 1,500」のように区切りのカンマが後ろに付いても、桁区切りはそのまま読めるように、前後のカンマは先に落とす
  const parts = String(text).normalize('NFKC').split(/[\s、;]+/).map((p) => p.replace(/^,+|,+$/g, '')).filter(Boolean)
    .flatMap((p) => (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(p) ? [p.replaceAll(',', '')] : p.split(',').filter(Boolean)));
  if (!parts.length) throw new Error('数字を入れてください');
  if (parts.length > MAX) throw new Error(`一度に計算できるのは${MAX.toLocaleString('ja-JP')}個までです`);
  return parts.map(toNum);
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
  const rows = String(text).normalize('NFKC').split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
    const p = l.split(/[\s、×x*]+/).filter(Boolean).map((c) => toNum(c.replaceAll(',', '')));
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
