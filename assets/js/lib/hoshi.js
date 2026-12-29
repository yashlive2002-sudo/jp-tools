// 星の日周運動と年周運動（中学3年の理科）。DOM に触らない純粋関数。
// 同じ星が、1時間に15°（日周運動）、同じ時刻なら1か月に30°（年周運動）、同じ向きに動くとする学習上の値を使う。

/** 「20」「20時」「午後8時」「8時半」「20:30」を、0以上24未満の時（小数）にする。空欄は null。 */
export function parseHour(text, label) {
  const s = String(text).normalize('NFKC').replace(/\s/g, '').replace(/ごろ|頃/g, '');
  if (s === '') return null;
  if (s === '正午') return 12;
  if (s === '真夜中') return 0;
  const bad = () => new Error(`${label}の「${s.slice(0, 12)}」が読めません。20、午後8時、20:30 のように入れてください`);
  // 「夜の8時」「夕方6時」「明け方4時」など、問題文の言い方も読む
  const m = s.match(/^(午前|午後|真夜中|夜中|深夜|夜|夕方|明け方|朝)?の?(\d{1,2})(?:(?::|時)(半|\d{1,2})?分?)?$/);
  if (!m || (m[0].includes(':') && !/^\d{2}$/.test(m[3] ?? ''))) throw bad();
  const word = m[1];
  let h = Number(m[2]);
  const min = m[3] === '半' ? 30 : Number(m[3] ?? 0);
  if (min > 59 || h > 24 || (h === 24 && min > 0) || (word && h > 12)) throw bad();
  if (word === '午後') h = (h % 12) + 12;
  else if (word === '午前') h %= 12;
  else if (word === '朝' || word === '明け方') { if (h > 11) throw bad(); }
  else if (word === '夕方') { if (h < 4 || h > 7) throw bad(); h += 12; }
  else if (word) { // 夜・夜中・深夜：12時と0時は真夜中、1〜4時は日付が変わったあと、5〜11時は午後
    h %= 12;
    if (h >= 5) h += 12;
  }
  return (h + min / 60) % 24;
}

/** 「30」「30°」「30度」を数にする。空欄は null。 */
export function parseAngle(text) {
  // º や ゜ は、NFKC で別の文字になるので、先に ° にそろえる
  const s = String(text).replace(/[º˚゜]/g, '°').normalize('NFKC').replace(/\s/g, '').replace(/^約/, '').replace(/(°|度)$/, '');
  if (s === '') return null;
  if (!/^\d+(\.\d+)?$/.test(s) || Number(s) > 360) throw new Error(`角度の「${s.slice(0, 12)}」が読めません。0から360までの数で入れてください`);
  return Number(s);
}

const wrap = (v, n) => ((v % n) + n) % n;

/** 何か月後か（0〜11）。 */
export const monthsAfter = (from, to) => wrap(to - from, 12);

/** 時刻 h1 の位置から、months か月後の時刻 h2 までに動く角度（日周運動の向きが正。−180より大きく180以下）。 */
export function movedAngle(months, h1, h2) {
  const a = wrap(15 * (h2 - h1) + 30 * months, 360);
  return a > 180 ? a - 360 : a;
}

/** months か月後に、もとの位置から angle°（日周運動の向きが正）の位置に見える時刻（0以上24未満）。 */
export function hourAt(months, h1, angle) {
  const h = wrap(h1 + (angle - 30 * months) / 15, 24);
  return Math.abs(h - 24) < 1e-9 ? 0 : h;
}

/** 時（小数）を「午後8時」のように書く。 */
export function hourText(h) {
  const total = Math.round(h * 60) % 1440, hh = Math.floor(total / 60), mm = total % 60;
  const min = mm ? `${mm}分` : '';
  if (hh === 0) return `午前0時${min}（真夜中）`;
  if (hh === 12) return `正午${min}`;
  return `${hh < 12 ? '午前' : '午後'}${hh % 12}時${min}${hh > 12 ? `（${hh}時）` : ''}`;
}

/** 星が見えない昼間の時刻かどうか（季節で変わるので、おおよそ午前6時〜午後5時）。 */
export const isDaytime = (h) => h > 6 && h < 17;
