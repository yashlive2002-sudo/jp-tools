// パスワード作成。DOM に触らない純粋関数。乱数は kuji.js の secureInt（crypto.getRandomValues）を使う。
import { secureInt, shuffle } from './kuji.js';
export const SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digit: '0123456789' };
const CONFUSING = /[Il1O0o|]/g;
/** use は使う種類、symbols は使う記号。どの種類も1文字以上入る。 */
export function password({ length, use, symbols = '', easy = false }, rand = secureInt) {
  if (!Number.isInteger(length) || length < 4 || length > 128) throw new Error('長さは4〜128文字で入れてください');
  let sets = use.map((k) => SETS[k]);
  const sym = [...new Set(symbols)].join('');
  if (/[^!-/:-@[-`{-~]/.test(sym)) throw new Error('記号は、半角の記号だけを入れてください');
  if (sym) sets.push(sym);
  if (easy) sets = sets.map((s) => s.replace(CONFUSING, '')).filter(Boolean);
  if (!sets.length) throw new Error('使う文字を1つ以上選んでください');
  const all = sets.join(''), out = sets.map((s) => s[rand(s.length)]);
  while (out.length < length) out.push(all[rand(all.length)]);
  return { text: shuffle(out, rand).join(''), kinds: all.length, bits: Math.floor(length * Math.log2(all.length)) };
}
