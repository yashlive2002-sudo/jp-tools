// 湿度・水蒸気量・冷やしたときの水滴の計算（中2理科）。DOM に触らない純粋関数。
// 飽和水蒸気量の表は持たず、問題や教科書の表の値を入れてもらう。
const MAX = 1e6;

/** 「17.3g/m³」「５４％」を数にする。空欄は null。 */
export function parseNum(text, name) {
  const s = String(text).normalize('NFKC').replace(/[\s,]/g, '').toLowerCase().replace(/(g\/m\^?3|%|パーセント|m\^?3)$/, '');
  if (s === '') return null;
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) throw new Error(`${name}の「${String(text).slice(0, 16)}」が読めません。0以上の数字で入れてください`);
  const v = Number(s);
  if (v > MAX) throw new Error(`${name}が大きすぎます`);
  return v;
}

/** 浮動小数の誤差を消す。 */
const clean = (v) => Number(v.toPrecision(12));
const positive = (s, name) => { if (!(s > 0)) throw new Error(`${name}は0より大きい数で入れてください`); };

/** 湿度 h（%）＝ 水蒸気量 w ÷ 飽和水蒸気量 s × 100。w・s は g/m³。2つから残り1つを出す。 */
export function humidity({ w = null, s = null, h = null }) {
  const n = [w, s, h].filter((x) => x !== null).length;
  if (n < 2) throw new Error('水蒸気量・飽和水蒸気量・湿度のうち、2つを入れてください');
  if (n > 2) throw new Error('入れるのは2つだけです。求めたい欄は空にしてください');
  if (s !== null) positive(s, '飽和水蒸気量');
  if (h !== null && h > 100) throw new Error('湿度は100%までです');
  if (w !== null && s !== null && w > s) throw new Error('水蒸気量は飽和水蒸気量より多くなれません（超えた分は水滴になります。「冷やしたときの水滴」で計算します）');
  if (h === null) return { w, s, h: clean((w / s) * 100), found: 'h' };
  if (w === null) return { w: clean((s * h) / 100), s, h, found: 'w' };
  if (!(h > 0) || !(w > 0)) throw new Error('飽和水蒸気量を求めるには、水蒸気量と湿度を0より大きくしてください');
  return { w, s: clean((w / h) * 100), h, found: 's' };
}

/**
 * 1m³ に w（g）の水蒸気をふくむ空気を、飽和水蒸気量が s（g/m³）になる温度まで下げる。
 * drop = 1m³ あたりの水滴、total = 体積 volume（m³）全体の水滴、after = 残る水蒸気量、h = 冷やした後の湿度。
 */
export function cooling({ w = null, s = null, volume = null }) {
  if (w === null || s === null) throw new Error('今の水蒸気量と、冷やした温度の飽和水蒸気量を入れてください');
  positive(s, '飽和水蒸気量');
  const v = volume ?? 1;
  positive(v, '空気の体積');
  const drop = clean(Math.max(0, w - s)), after = Math.min(w, s);
  return { drop, total: clean(drop * v), after, h: clean((after / s) * 100), volume: v };
}

/**
 * 貼り付けた「気温と飽和水蒸気量の表」を読み、気温の低い順の [{t, s}] にする。
 * 1行に「気温 量」でも、教科書のように横並び（気温の行と量の行の組）でもよい。見出しの行は読み飛ばす。
 */
export function parseTable(text) {
  const rows = [];
  for (const line of String(text).split(/\r?\n/)) {
    const clean = line.normalize('NFKC').replace(/[−‐–—]/g, '-')
      .replace(/g\s*\/\s*m\^?3/gi, ' ').replace(/\([^)]*\)/g, ' ').replace(/°C|度|g/gi, ' ');
    const nums = clean.match(/-?\d+(\.\d+)?/g);
    if (nums) rows.push({ nums: nums.map(Number), head: /^\s*\|?\s*(気温|温度)/.test(line), line: line.trim().slice(0, 20) });
    if (rows.length > 200) throw new Error('表は200行までにしてください');
  }
  if (!rows.length) throw new Error('「気温と飽和水蒸気量の表」を貼ってください');
  const wide = (rows[0].head && rows[0].nums.length >= 2) || rows.some((r) => r.nums.length > 2);
  const pairs = [];
  if (wide) {
    for (let i = 0; i < rows.length; i += 2) {
      const a = rows[i], b = rows[i + 1];
      if (!b || a.nums.length !== b.nums.length) throw new Error(`横並びの表は、気温の行と飽和水蒸気量の行の数をそろえてください（「${a.line}」のあたり）`);
      a.nums.forEach((t, j) => pairs.push({ t, s: b.nums[j] }));
    }
  } else {
    for (const r of rows) {
      if (r.nums.length !== 2) throw new Error(`「${r.line}」が読めません。1行に気温と飽和水蒸気量の2つを入れてください`);
      pairs.push({ t: r.nums[0], s: r.nums[1] });
    }
  }
  pairs.sort((a, b) => a.t - b.t);
  if (pairs.length < 2) throw new Error('表は2つ以上の気温を入れてください');
  if (pairs.length > 200) throw new Error('表は200個までにしてください');
  pairs.forEach((p, i) => {
    if (p.t < -60 || p.t > 100) throw new Error(`気温の${p.t}が大きすぎるか小さすぎます。気温と量の順番を確かめてください`);
    if (!(p.s > 0) || p.s > 1000) throw new Error(`${p.t}℃の飽和水蒸気量を確かめてください`);
    if (i && p.t === pairs[i - 1].t) throw new Error(`${p.t}℃が2回出てきます`);
    if (i && p.s <= pairs[i - 1].s) throw new Error(`${p.t}℃の量が、低い気温の量以下になっています。表の数字を確かめてください`);
  });
  return pairs;
}

/** 気温の欄。「-5℃」のようなマイナスも読む。空欄は null。 */
export function parseTemp(text) {
  const s = String(text).normalize('NFKC').replace(/[−‐–—]/g, '-').replace(/\s/g, '').replace(/(°C|度)$/i, '');
  if (s === '') return null;
  if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Error(`気温の「${String(text).slice(0, 16)}」が読めません`);
  return Number(s);
}

/**
 * 表から露点を求める。水蒸気量 w（g/m³）か、気温 temp と湿度 h（%）を入れる。
 * 表の値にぴったりなら dew、間のときは low・high と直線で補った dew（目安）を返す。
 * 表の範囲の外は dew が null で、out が 'low' か 'high'。
 */
export function dewPoint({ table, w = null, temp = null, h = null }) {
  if (w !== null && h !== null) throw new Error('水蒸気量と湿度は、どちらか片方だけ入れてください');
  let s = null;
  if (temp !== null) {
    const row = table.find((p) => p.t === temp);
    if (!row && h !== null) throw new Error(`表に${temp}℃がありません。表にある気温を入れるか、水蒸気量を入れてください`);
    s = row?.s ?? null;
  }
  if (w === null) {
    if (temp === null || h === null) throw new Error('水蒸気量か、「今の気温と湿度」を入れてください');
    if (h > 100) throw new Error('湿度は100%までです');
    w = clean((s * h) / 100);
  } else if (s !== null && w > s) throw new Error(`水蒸気量が${temp}℃の飽和水蒸気量（${s} g/m³）より多くなっています`);
  const humid = s === null ? null : clean((w / s) * 100);
  const base = { w, temp, s, h: humid };
  const hit = table.find((p) => Math.abs(p.s - w) < 1e-9);
  if (hit) return { ...base, dew: hit.t, exact: true };
  if (w < table[0].s) return { ...base, dew: null, out: 'low', edge: table[0] };
  if (w > table.at(-1).s) return { ...base, dew: null, out: 'high', edge: table.at(-1) };
  const i = table.findIndex((p) => p.s > w), low = table[i - 1], high = table[i];
  return { ...base, dew: low.t + ((w - low.s) / (high.s - low.s)) * (high.t - low.t), exact: false, low, high };
}
