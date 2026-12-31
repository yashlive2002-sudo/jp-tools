// 抽選・順番決め・乱数。DOM に触らない純粋関数。rand(n) は 0〜n-1 のかたよりのない整数を返す関数（テストで差し替えられる）。
export function secureInt(n) {
  if (!Number.isInteger(n) || n < 1 || n > 2 ** 32) throw new Error('範囲が広すぎます');
  const buf = new Uint32Array(1), limit = Math.floor(2 ** 32 / n) * n; // 余りの分を捨てて、どの数も同じ確率にする
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}
/** 表計算ソフトから「番号・名前」の2列を貼ると行が「1[タブ]佐藤」になるので、先頭の番号は外す。 */
export const dropNumberColumn = (text) => String(text).replace(/^[ 　]*[0-9０-９]+[ 　]*\t[ 　]*(?=[^\t\n]*[^\s0-9０-９])/gm, '');
/** 1行に1つ。空の行は無視。「、」「,」区切りも使える。 */
export function parseNames(text) {
  const list = dropNumberColumn(text).split(/[\n,、，\t]+/).map((s) => s.trim()).filter(Boolean);
  if (list.length < 2) throw new Error('名前を2つ以上入れてください');
  if (list.length > 1000) throw new Error('1,000個までにしてください');
  return list;
}
export function shuffle(list, rand = secureInt) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function pick(list, count, rand = secureInt) {
  if (!Number.isInteger(count) || count < 1 || count > list.length) throw new Error(`当たりの数は1〜${list.length}で入れてください`);
  return shuffle(list, rand).slice(0, count);
}
/** 人数の差が1人までになるように分ける。 */
export function teams(list, count, rand = secureInt) {
  if (!Number.isInteger(count) || count < 2 || count > list.length) throw new Error(`組の数は2〜${list.length}で入れてください`);
  const out = Array.from({ length: count }, () => []);
  shuffle(list, rand).forEach((x, i) => out[i % count].push(x));
  return out;
}
export function numbers({ min, max, count, unique = true }, rand = secureInt) {
  if (![min, max].every((v) => Number.isInteger(v) && Math.abs(v) <= 1e9)) throw new Error('範囲は−10億〜10億の整数で入れてください');
  const size = max - min + 1;
  if (size < 1) throw new Error('最大は、最小より大きい数にしてください');
  if (!Number.isInteger(count) || count < 1 || count > 1000) throw new Error('個数は1〜1,000で入れてください');
  if (unique && count > size) throw new Error(`重複なしで選べるのは${size}個までです`);
  if (!unique) return Array.from({ length: count }, () => min + rand(size));
  const seen = new Set();
  // 範囲が狭いときは並べ替え、広いときは引き直し
  if (size <= 10000) return shuffle(Array.from({ length: size }, (_, i) => min + i), rand).slice(0, count);
  while (seen.size < count) seen.add(min + rand(size));
  return [...seen];
}
