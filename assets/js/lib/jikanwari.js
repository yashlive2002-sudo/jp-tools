// 時間割。DOM に触らない純粋関数。
export const DAYS = ['月', '火', '水', '木', '金', '土'];
/** 1行の「国語 算数 体育」を、時限ごとの配列にする。「-」「ー」「・」だけの所は空き。 */
export function parseDay(text, count) {
  const t = String(text).replace(/[、,，\/／]/g, ' ').trim();
  const list = t ? t.split(/[\s　]+/).map((s) => (/^[-－ー−―—–‐・]+$/.test(s) ? '' : s)) : [];
  if (list.length > count) throw new Error(`1日の時間数（${count}）より多く入っています：${text.trim()}`);
  return Array.from({ length: count }, (_, i) => list[i] ?? '');
}
const hm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
/**
 * 時限ごとの始まりと終わり。gap はふだんの休み時間、mid は2時間目のあと、lunch は4時間目のあとの休み（分）。
 * 休みは給食・そうじ・昼休みを合わせた長さ。
 */
export function periods({ start, len, gap, mid, lunch, count }) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(start); if (!m) throw new Error('1時間目の始まりを入れてください');
  for (const [v, name, lo, hi] of [[len, '授業の長さ', 5, 180], [gap, '休み時間', 0, 60], [mid, '2時間目のあとの休み', 0, 120], [lunch, '4時間目のあとの休み', 0, 180]]) {
    if (!Number.isInteger(v) || v < lo || v > hi) throw new Error(`${name}は${lo}〜${hi}分の整数で入れてください`);
  }
  let t = Number(m[1]) * 60 + Number(m[2]);
  const out = [];
  for (let i = 1; i <= count; i++) {
    if (t + len > 1440) throw new Error('時刻が夜の12時をこえます');
    out.push({ from: hm(t), to: hm(t + len) });
    t += len + (i === 2 ? mid : i === 4 ? lunch : gap);
  }
  return out;
}
/** 1週間の教科ごとの時間数。多い順、同じなら先に出てきた順。 */
export function totals(days) {
  const c = new Map();
  days.flat().filter(Boolean).forEach((s) => c.set(s, (c.get(s) ?? 0) + 1));
  return [...c].sort((a, b) => b[1] - a[1]);
}
