// 寄附金控除（所得控除）と、寄附金特別控除（税額控除）の比較。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に確認）: 国税庁 No.1150・1260・1263・1266、公益社団法人等寄附金特別控除額の計算明細書
import { incomeTax } from './shotokuzei.js';

/** 税額控除を選べる寄附。計算の順（公益 → NPO → 政党）に並べる。公益とNPOは、合わせて所得税の25%まで。政党は別に25%まで。 */
export const KINDS = [
  { key: 'koeki', name: '公益法人・学校・社会福祉法人など', rate: 40, cap: 0 },
  { key: 'npo', name: '認定NPO法人', rate: 40, cap: 0 },
  { key: 'seito', name: '政党・政治資金団体', rate: 30, cap: 1 },
];
const floor100 = (n) => Math.floor(n / 100) * 100;
const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(v > 1e10 ? `${name}が大きすぎます。単位を確かめてください` : `${name}は0円以上で入れてください`); return Math.floor(v); };

/** 1つの選び方の結果。credit は税額控除を選ぶ寄附の key の配列。 */
export function plan({ shotoku, kojo, other = 0, gifts = {}, credit = [] }) {
  const limit = Math.floor((shotoku * 40) / 100), g = (k) => gifts[k] ?? 0;
  const deducted = KINDS.reduce((t, k) => t + (credit.includes(k.key) ? 0 : g(k.key)), other);
  const deduction = Math.max(0, Math.min(deducted, limit) - 2000);
  const t = incomeTax(Math.max(0, shotoku - kojo - deduction)), caps = [floor100(t.base / 4), floor100(t.base / 4)];
  let before = deducted;
  const credits = {};
  for (const k of KINDS) {
    if (!credit.includes(k.key) || !g(k.key)) continue;
    const base = Math.max(0, Math.min(g(k.key), Math.max(0, limit - before)) - Math.max(0, 2000 - before));
    credits[k.key] = Math.min(floor100(Math.floor((base * k.rate) / 100)), caps[k.cap]);
    caps[k.cap] -= credits[k.key];
    before += g(k.key);
  }
  const left = Math.max(0, t.base - Object.values(credits).reduce((a, b) => a + b, 0));
  return { credit, deduction, credits, rate: t.rate, base: t.base, kazei: t.kazei, tax: floor100(left + Math.floor((left * 21) / 1000)) };
}

/**
 * どれを税額控除にすると所得税がいちばん少ないか。shotoku は所得の合計額、kojo は寄附金控除のほかの所得控除の合計、
 * other は所得控除だけの寄附（ふるさと納税・日赤・共同募金など）、gifts は税額控除を選べる寄附。
 */
export function kifu({ shotoku, kojo, other = 0, gifts = {} }) {
  const p = { shotoku: yen(shotoku, '所得の合計額'), kojo: yen(kojo, '所得控除の合計'), other: yen(other, 'ふるさと納税などの額'), gifts: Object.fromEntries(KINDS.map((k) => [k.key, yen(gifts[k.key] ?? 0, `${k.name}への寄附`)])) };
  const have = KINDS.filter((k) => p.gifts[k.key] > 0).map((k) => k.key);
  const none = incomeTax(Math.max(0, p.shotoku - p.kojo)).total;
  const plans = Array.from({ length: 2 ** have.length }, (_, i) => plan({ ...p, credit: have.filter((_, j) => (i >> j) & 1) })).map((x) => ({ ...x, saved: none - x.tax }));
  const best = plans.reduce((a, b) => (b.saved > a.saved ? b : a));
  const total = have.reduce((t, k) => t + p.gifts[k], p.other);
  return { none, best, allDeduct: plans[0], allCredit: plans.at(-1), have, total, overLimit: total > Math.floor((p.shotoku * 40) / 100) };
}
