// 睡眠時間の逆算。DOM に触らない純粋関数。時刻は0時からの分。
//
// 出典（2026年12月に原文を確認）: 厚生労働省「健康づくりのための睡眠ガイド2023」
//   https://www.mhlw.go.jp/content/001305530.pdf
//   成人は6時間以上を目安（おおよそ6〜8時間）、小学生は9〜12時間、中学・高校生は8〜10時間。
//   1〜2歳児11〜14時間・3〜5歳児10〜13時間は、同ガイドが紹介する米国睡眠医学会の推奨。
//   高齢者は、床上時間（寝床にいる時間）が8時間以上にならないことを目安にする。

export const GROUPS = {
  adult: { label: '成人', min: 6, max: 8, text: '6時間以上（おおよそ6〜8時間）' },
  senior: { label: '高齢者', min: 6, max: Infinity, bed: 8, text: '6時間以上（寝床にいる時間は8時間未満）' },
  teen: { label: '中学生・高校生', min: 8, max: 10 },
  child: { label: '小学生', min: 9, max: 12 },
  infant: { label: '3〜5歳', min: 10, max: 13 },
  toddler: { label: '1〜2歳', min: 11, max: 14 },
};

const DAY = 1440;
const mod = (m) => ((m % DAY) + DAY) % DAY;

export function parseTime(s) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)/.exec(s ?? '');
  if (!m) throw new Error('時刻を入れてください');
  return Number(m[1]) * 60 + Number(m[2]);
}
export const clock = (m) => `${Math.floor(mod(m) / 60)}:${String(mod(m) % 60).padStart(2, '0')}`;

const checkLatency = (x) => { if (!Number.isInteger(x) || x < 0 || x > 180) throw new Error('寝つくまでの時間は0〜180分で入れてください'); };

/** 起きる時刻から、布団に入る時刻を逆算する。hours は眠る時間。 */
export function bedtime(wake, hours, latency = 0) {
  checkLatency(latency);
  return mod(wake - hours * 60 - latency);
}
/** 布団に入る時刻から、起きる時刻を出す。 */
export function waketime(bed, hours, latency = 0) {
  checkLatency(latency);
  return mod(bed + latency + hours * 60);
}

/** 眠った時間。bed と wake は時刻（日をまたいでもよい）、awake は途中で起きていた分。 */
export function slept(bed, wake, latency = 0, awake = 0) {
  checkLatency(latency);
  if (!Number.isInteger(awake) || awake < 0) throw new Error('途中で起きていた時間を確認してください');
  const inBed = mod(wake - bed);
  if (inBed === 0) throw new Error('布団に入った時刻と起きた時刻が同じです');
  const sleep = inBed - latency - awake;
  if (sleep <= 0) throw new Error('寝つくまでの時間と起きていた時間が、布団にいた時間より長くなっています');
  return { inBed, sleep };
}

/** 目安の文。 */
export const guideText = (g) => GROUPS[g].text ?? `${GROUPS[g].min}〜${GROUPS[g].max}時間`;
/** 目安に合う、いちばん長い眠り（時間、30分きざみ）。高齢者は寝床にいる時間が8時間未満になる長さ。 */
export const longest = (g, latency = 0) => (GROUPS[g].bed ? Math.max(GROUPS[g].min, Math.ceil((GROUPS[g].bed * 60 - latency) / 30 - 1) / 2) : GROUPS[g].max);

/** 眠る時間（時間）が目安に入っているか。 */
export const judge = (hours, group) => (hours < GROUPS[group].min ? 'short' : hours > GROUPS[group].max ? 'long' : 'ok');
