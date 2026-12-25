// 壁紙・ペンキ・床材の必要量。長さは m、mm の端数で切り上げを間違えないよう、内部は mm の整数で計算する。DOM に触らない純粋関数。
const mm = (m, name, lo, hi) => {
  if (!Number.isFinite(m) || m < lo || m > hi) throw new Error(`${name}は${lo}〜${hi}mで入れてください`);
  return Math.round(m * 1000);
};
const ratio = (v, name, hi) => { if (!Number.isFinite(v) || v < 0 || v > hi) throw new Error(`${name}は0〜${hi}で入れてください`); return v; };
/**
 * 壁紙。width は柄を合わせて貼れる幅（有効幅）、repeat は柄のくり返し（0なら無地）、spare は上下の切りしろの合計。
 * 縦に貼る枚数 × 1枚の長さ。窓やドアの分は引かない。
 */
export function wallpaper({ around, height, width = 0.9, repeat = 0, spare = 0.1 }) {
  const a = mm(around, '壁の長さ', 0.1, 200), h = mm(height, '高さ', 0.3, 10), w = mm(width, '壁紙の幅', 0.3, 2), r = mm(repeat, '柄のくり返し', 0, 2), s = mm(spare, '切りしろ', 0, 1);
  const sheets = Math.ceil(a / w), each = r ? Math.ceil((h + s) / r) * r : h + s;
  return { sheets, each: each / 1000, total: sheets * each / 1000 };
}
/** ペンキ。canArea は1缶で塗れる面積（缶に書いてある、必要な回数を塗ったときの㎡）。open は窓やドアの面積。 */
export function paint({ around, height, open = 0, ceiling = 0, canArea }) {
  const wall = mm(around, '壁の長さ', 0.1, 200) * mm(height, '高さ', 0.3, 10) / 1e6;
  ratio(open, '窓やドアの面積', 500); ratio(ceiling, '天井の面積', 500);
  const area = Math.round((wall - open + ceiling) * 1e6) / 1e6;
  if (area <= 0) throw new Error('窓やドアの面積が、壁より大きくなっています');
  if (!Number.isFinite(canArea) || canArea < 0.1 || canArea > 1000) throw new Error('1缶で塗れる面積は0.1〜1000㎡で入れてください');
  return { area, cans: Math.ceil(area / canArea - 1e-9) };
}
/** 床。並べたときの縦横の枚数（端は切って使う）に、予備を足す。 */
export function floor({ w, d, tw, td, spare = 5, box = 1 }) {
  const a = [mm(w, '部屋の幅', 0.1, 100), mm(d, '部屋の奥行き', 0.1, 100)], t = [mm(tw, '床材の幅', 0.02, 5), mm(td, '床材の長さ', 0.02, 5)];
  ratio(spare, '予備', 50); if (!Number.isInteger(box) || box < 1 || box > 1000) throw new Error('1箱の枚数は1〜1000の整数で入れてください');
  const cols = Math.ceil(a[0] / t[0]), rows = Math.ceil(a[1] / t[1]), grid = cols * rows;
  const need = Math.ceil(Math.round(grid * (100 + spare)) / 100);
  return { area: a[0] * a[1] / 1e6, cols, rows, grid, need, boxes: Math.ceil(need / box) };
}
