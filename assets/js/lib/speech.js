// 原稿を読む時間と、時間に合う文字数。DOM に触らない純粋関数。
export const SPEEDS = { slow: ['ゆっくり（250字／分）', 250], mid: ['ふつう（300字／分）', 300], fast: ['速め（350字／分）', 350] };

/** 空白と改行を除いた文字数。絵文字や結合文字も1字と数える。 */
export function count(text) {
  const s = String(text).replace(/\s/g, '');
  return typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(s)].length : [...s].length;
}
const check = (speed) => { if (!(speed >= 50 && speed <= 1000)) throw new Error('速さは1分に50〜1,000字で入れてください'); };

/** 読む時間（秒）。pause は間を取る秒数の合計。 */
export function seconds(chars, speed, pause = 0) {
  check(speed);
  if (!(pause >= 0 && pause <= 36000)) throw new Error('間の時間を確認してください');
  return Math.round((chars / speed) * 60) + pause;
}
/** 決まった時間で読める文字数。 */
export function chars(sec, speed, pause = 0) {
  check(speed);
  if (!(sec > 0 && sec <= 36000)) throw new Error('時間は10時間までで入れてください');
  if (!(pause >= 0 && pause < sec)) throw new Error('間の時間が、全体の時間より長くなっています');
  return Math.floor(((sec - pause) * speed) / 60);
}
export const ms = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${h ? `${h}時間` : ''}${m ? `${m}分` : ''}${x || s === 0 ? `${x}秒` : ''}`; };
