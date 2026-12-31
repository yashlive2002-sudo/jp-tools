// あみだくじ。DOM に触らない純粋関数。rand(n) は 0〜n-1 のかたよりのない整数を返す関数。
import { secureInt, shuffle, dropNumberColumn } from './kuji.js';
export const MAX = 20;
/** 1行に1つ。1行だけのときは「、」やカンマで区切った並びとして読む。 */
export function parseLines(text) {
  const lines = dropNumberColumn(text).split(/\n/).map((s) => s.trim()).filter(Boolean);
  return lines.length === 1 ? lines[0].split(/[、,，]/).map((s) => s.trim()).filter(Boolean) : lines;
}
/** 行き先を人数にそろえる。足りない分は「はずれ」。 */
export function fillGoals(count, goals) {
  if (count < 2 || count > MAX) throw new Error(`名前は2〜${MAX}人で入れてください`);
  if (goals.length > count) throw new Error(`行き先が${goals.length}個あり、人数（${count}人）より多くなっています`);
  return [...goals, ...Array(count - goals.length).fill('はずれ')];
}
/**
 * 横線を段ごとに決める。戻り値は段の配列で、各段は「i 番目と i+1 番目の間」の番号の配列。
 * 同じ段でとなり合う線は引かない（たどる向きが決まらなくなるため）。どの間にも2本以上引く。
 */
export function rungs(count, rand = secureInt) {
  const rows = [], used = Array(count - 1).fill(0), depth = count + 6;
  while (rows.length < depth || used.some((u) => u < 2)) {
    const row = []; let last = -2;
    for (let i = 0; i < count - 1; i++) if (i - last > 1 && rand(5) < 2) { row.push(i); used[i]++; last = i; }
    if (row.length) rows.push(row);
  }
  return rows;
}
/** 上の start 番目からたどった道。戻り値は段ごとの縦線の番号（先頭が start、最後が行き先）。 */
export function trace(rows, start) {
  const path = [start];
  for (const row of rows) { const c = path.at(-1); path.push(row.includes(c) ? c + 1 : row.includes(c - 1) ? c - 1 : c); }
  return path;
}
/** 行き先の並びを先にかたよりなく混ぜるので、横線の引き方に関係なく、だれがどこに当たる確率も同じになる。 */
export function amida(names, goals, rand = secureInt) {
  const bottom = shuffle(fillGoals(names.length, goals), rand), rows = rungs(names.length, rand);
  return { rows, bottom, result: names.map((name, i) => ({ name, goal: bottom[trace(rows, i).at(-1)] })) };
}
