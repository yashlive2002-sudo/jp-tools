// 時間の計算（勤務時間・足し算・分と小数の変換）。DOM に触らない純粋関数。時間はすべて「分」の整数で持つ。
// 休憩の決まり: 労働基準法第34条（6時間を超える場合は45分以上、8時間を超える場合は1時間以上）。

const normalize = (s) => String(s).normalize('NFKC').replace(/\s+/g, '').replace(/[−ー‐–—]/g, '-')
  .replace(/時間半/g, '時間30分').replace(/時半/g, '時30分');

/**
 * 時間の書き方を分にする。1:30 / 1時間30分 / 90分 / 1.5時間 / 1.5h / 前に - で引き算。読めなければ null。
 * 単位のない数だけ（90 など）は、分か時間かわからないので null。
 */
export function parseDuration(text) {
  let s = normalize(text), sign = 1;
  if (/^[+-]/.test(s)) { sign = s[0] === '-' ? -1 : 1; s = s.slice(1); }
  s = s.replace(/分間$/, '分').replace(/^(\d{1,3}),(\d{3})(?=分$)/, '$1$2'); // 「45分間」「1,200分」
  s = s.replace(/^(\d{1,5}(?:時間|h)[0-5]\d)$/i, '$1分'); // 「1時間30」
  // 表計算ソフトから貼り付けた「7:45:00」は、秒が00のときだけ読む
  let m = /^(\d{1,5}):([0-5]\d)(?::00)?$/.exec(s);
  if (m) return sign * (Number(m[1]) * 60 + Number(m[2]));
  m = /^(?:(\d{1,5}(?:\.\d+)?)(?:時間|h))?(?:(\d{1,6})(?:分|m|min))?$/i.exec(s);
  if (!m || (m[1] === undefined && m[2] === undefined)) return null;
  return sign * Math.round(Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0));
}

/** 時刻 9:00 / 0900 / 9時30分 を0時からの分にする。24時を超える書き方（25:30）は29:59まで。読めなければ null。 */
export function parseClock(text) {
  let s = normalize(text);
  // 「午後6時」のように午前・午後を付けた書き方は12時間表記として読む（午後0時・午後12時は12時、午前12時は0時）
  const half = /^(午前|午後)/.exec(s)?.[1];
  if (half) s = s.slice(2);
  const m = /^(\d{1,2}):([0-5]\d)(?::00)?$/.exec(s) ?? /^(\d{1,2})([0-5]\d)$/.exec(s) ?? /^(\d{1,2})時(?:([0-5]?\d)分)?$/.exec(s);
  if (!m) return null;
  let h = Number(m[1]);
  if (h > (half ? 12 : 29)) return null;
  if (half) h = (h % 12) + (half === '午後' ? 12 : 0);
  return h * 60 + Number(m[2] ?? 0);
}

/** 90 → 「1時間30分」。マイナスは前に − を付ける。 */
export function durationText(min) {
  const a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
  return `${min < 0 ? '−' : ''}${h || !m ? `${h}時間` : ''}${m ? `${m}分` : ''}`;
}
/** 90 → 「1:30」。 */
export const colonText = (min) => `${min < 0 ? '−' : ''}${Math.floor(Math.abs(min) / 60)}:${String(Math.abs(min) % 60).padStart(2, '0')}`;
/** 分を時間の小数にする（小数第2位まで、四捨五入）。exact は割り切れているか。 */
export const toDecimal = (min) => {
  const v = Math.sign(min) * Math.round((Math.abs(min) * 100) / 60) / 100 || 0;
  return { value: v, exact: (min * 100) % 60 === 0 };
};

/** 休憩を引いた勤務時間。終わりが始まりと同じか早いときは、翌日の時刻とみなす。 */
export function workTime({ start, end, rest = 0 }) {
  if (start === null) throw new Error('始まりの時刻を 9:00 のように入れてください');
  if (end === null) throw new Error('終わりの時刻を 18:00 のように入れてください');
  if (!Number.isInteger(rest) || rest < 0) throw new Error('休憩は0分以上の整数で入れてください');
  const overnight = end <= start;
  const stay = end - start + (overnight ? 1440 : 0);
  if (rest >= stay) throw new Error('休憩が、始まりから終わりまでの時間より長くなっています');
  const work = stay - rest;
  return { stay, work, overnight, restNeeded: work > 480 ? 60 : work > 360 ? 45 : 0, night: nightMinutes(start, start + stay) };
}

/** start から end（分。翌日は1440を足した値）のうち、22時〜5時にかかる分。休憩は考えない。 */
export function nightMinutes(start, end) {
  let total = 0;
  for (let d = -1; d <= 2; d += 1) total += Math.max(0, Math.min(end, d * 1440 + 1740) - Math.max(start, d * 1440 + 1320));
  return total;
}

/** 1行に1つ（または読点・カンマ区切り）の時間を合計する。 */
export function sumDurations(text) {
  // 「1,000分」の桁区切りはつなげる。表計算ソフトの横並び（タブ区切り）も1つずつ読む
  const items = String(text).replace(/(^|[^\d:：.])(\d{1,3})[,，](\d{3})(?=\s*分)/g, '$1$2$3').split(/[\n\t,、，]+/).map((t) => t.trim()).filter(Boolean).map((t) => ({ text: t, min: parseDuration(t) }));
  if (!items.length) throw new Error('時間を1行に1つずつ入れてください');
  if (items.length > 500) throw new Error('一度に計算できるのは500行までです');
  const bad = items.filter((i) => i.min === null);
  if (bad.length) throw new Error(`「${bad[0].text.slice(0, 20)}」を時間として読めません。1:30 や 1時間30分、90分 のように入れてください`);
  const total = items.reduce((s, i) => s + i.min, 0);
  return { count: items.length, total, average: Math.round(total / items.length) };
}
