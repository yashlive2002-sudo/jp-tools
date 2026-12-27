// 暗号資産（仮想通貨）の所得と、増える税金の目安。2026年分。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：国税庁「暗号資産等に関する税務上の取扱いについて（FAQ）」令和8年12月（総平均法・雑所得・損失・取得価額5%）、
// No.1900（年末調整を受けた給与所得者は、ほかの所得が20万円以下なら所得税の確定申告が原則不要）。
import { extraTax } from './gold.js';

const chk = (v, name, max = 1e11) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}は0以上の数で入れてください`); return v; };

/**
 * 1種類の通貨の、その年の所得（総平均法）。cost・qty は、前の年から持ち越した分と、その年に買った分の合計。
 * unknown は買った値段がわからないとき（売った金額の5%を取得価額にする）。fee は売却の手数料などの経費。
 */
export function shotokuOf({ sold, soldQty = 0, cost = 0, qty = 0, fee = 0, unknown = false }) {
  chk(sold, '売った金額'); chk(fee, '経費');
  let basis;
  if (unknown) basis = Math.floor(sold * 0.05);
  else {
    chk(cost, '買った金額の合計'); chk(qty, '買った数量の合計'); chk(soldQty, '売った数量');
    if (soldQty > 0 && qty === 0) throw new Error('買った数量の合計を入れてください');
    if (sold > 0 && soldQty === 0) throw new Error('売った数量を入れてください');
    if (soldQty > qty * (1 + 1e-9)) throw new Error('売った数量が、買った数量の合計より多くなっています');
    basis = soldQty === 0 ? 0 : Math.round((cost * Math.min(soldQty, qty)) / qty);
  }
  return { basis, gain: Math.floor(sold) - basis - Math.floor(fee) };
}

/** other はそのほかの雑所得（副業の利益やほかの通貨の損益。赤字はマイナス）。pay は給与の年収（なければ0）。 */
export function angoshisan({ pay = 0, other = 0, ...o }) {
  chk(pay, '給与の年収');
  if (!Number.isFinite(other) || Math.abs(other) > 1e11) throw new Error('そのほかの雑所得を数で入れてください');
  const r = shotokuOf(o), sum = r.gain + Math.floor(other), taxable = Math.max(0, sum);
  const t = extraTax({ pay, taxable });
  // 年末調整を受けた1か所の給与の人は、20万円以下なら所得税の確定申告が原則いらない（住民税の申告は必要）
  const small = pay > 0 && pay <= 20000000 && taxable > 0 && taxable <= 200000;
  return { ...r, sum, taxable, loss: Math.max(0, -sum), small, shotokuzei: t.shotoku, jumin: t.jumin, total: t.total, rate: t.rate };
}
