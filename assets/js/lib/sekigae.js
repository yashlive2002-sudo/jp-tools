// 席替え。DOM に触らない純粋関数。rand(n) は 0〜n-1 のかたよりのない整数を返す関数。
import { secureInt, shuffle } from './kuji.js';
// 表計算ソフトから「出席番号・名前」の2列を貼ると行が「1[タブ]佐藤」になるので、先頭の番号は外す。
export function parseList(text) { return String(text).replace(/^[ 　]*[0-9０-９]+[ 　]*\t[ 　]*(?=[^\t\n]*[^\s0-9０-９])/gm, '').split(/[\n,、，\t]+/).map((s) => s.trim()).filter(Boolean); }
/**
 * rows×cols の席に names を並べる。front は前から frontRows 列目までにする人、empty は使わない席（"行-列"、1から数える）。
 * 前の席の人を先に前のほうへ、残りの人を残りの席へ、どちらもかたよりなく置く。人数が少ないときは後ろの席から空ける。
 * 戻り値は rows 行 cols 列の名前（空席は null、使わない席は undefined）。
 */
export function sekigae({ names, rows, cols, front = [], frontRows = 2, empty = [] }, rand = secureInt) {
  if (![rows, cols].every((v) => Number.isInteger(v) && v >= 1 && v <= 12)) throw new Error('席の数は、たて・よことも1〜12で入れてください');
  if (names.length < 2) throw new Error('名前を2人以上入れてください');
  const dup = names.find((x, i) => names.indexOf(x) !== i); if (dup) throw new Error(`同じ名前が2回入っています：${dup}`);
  const off = new Set(empty.map((s) => {
    const m = /^(\d+)-(\d+)$/.exec(s.normalize('NFKC')); if (!m || m[1] < 1 || m[2] < 1 || +m[1] > rows || +m[2] > cols) throw new Error(`使わない席の書き方が違います：${s}（例：5-1）`);
    return `${+m[1]}-${+m[2]}`;
  }));
  const seats = []; for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) if (!off.has(`${r}-${c}`)) seats.push([r, c]);
  if (names.length > seats.length) throw new Error(`席が${names.length - seats.length}つ足りません（${names.length}人に対して${seats.length}席）`);
  const use = seats.slice(0, names.length); // 余った席は後ろから空ける
  const first = [...new Set(front)]; const none = first.find((x) => !names.includes(x)); if (none) throw new Error(`前の席の人が、名前の一覧にありません：${none}`);
  const near = shuffle(use.filter(([r]) => r <= frontRows), rand);
  if (first.length > near.length) throw new Error(`前から${frontRows}列目までに、${first.length}人は入りません（${near.length}席）`);
  const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (off.has(`${r + 1}-${c + 1}`) ? undefined : null)));
  first.forEach((x, i) => { const [r, c] = near[i]; grid[r - 1][c - 1] = x; });
  const rest = shuffle(names.filter((x) => !first.includes(x)), rand);
  for (const [r, c] of use) if (grid[r - 1][c - 1] === null) grid[r - 1][c - 1] = rest.pop();
  return grid;
}
