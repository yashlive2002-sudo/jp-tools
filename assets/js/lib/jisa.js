// 時差と世界の時刻。DOM に触らない純粋関数。夏時間は、ブラウザ（Node）に入っているタイムゾーンのデータで判定する。
export const CITIES = [
  ['Asia/Tokyo', '日本（東京）'], ['Asia/Seoul', '韓国（ソウル）'], ['Asia/Shanghai', '中国（北京・上海）'], ['Asia/Hong_Kong', '香港'], ['Asia/Taipei', '台湾（台北）'], ['Asia/Manila', 'フィリピン（マニラ）'], ['Asia/Singapore', 'シンガポール'], ['Asia/Bangkok', 'タイ（バンコク）'], ['Asia/Ho_Chi_Minh', 'ベトナム（ホーチミン）'], ['Asia/Jakarta', 'インドネシア（ジャカルタ）'], ['Asia/Kolkata', 'インド'], ['Asia/Dubai', 'アラブ首長国連邦（ドバイ）'], ['Europe/Istanbul', 'トルコ（イスタンブール）'],
  ['Europe/London', 'イギリス（ロンドン）'], ['Europe/Paris', 'フランス（パリ）'], ['Europe/Berlin', 'ドイツ（ベルリン）'], ['Europe/Rome', 'イタリア（ローマ）'], ['Europe/Madrid', 'スペイン（マドリード）'], ['Europe/Helsinki', 'フィンランド（ヘルシンキ）'], ['Africa/Cairo', 'エジプト（カイロ）'],
  ['America/New_York', 'ニューヨーク・ワシントン'], ['America/Chicago', 'シカゴ'], ['America/Denver', 'デンバー'], ['America/Los_Angeles', 'ロサンゼルス・サンフランシスコ'], ['America/Vancouver', 'バンクーバー'], ['America/Toronto', 'トロント'], ['Pacific/Honolulu', 'ハワイ（ホノルル）'], ['America/Sao_Paulo', 'ブラジル（サンパウロ）'],
  ['Australia/Sydney', 'オーストラリア（シドニー）'], ['Australia/Perth', 'オーストラリア（パース）'], ['Pacific/Auckland', 'ニュージーランド（オークランド）'], ['Pacific/Guam', 'グアム'], ['UTC', '協定世界時（UTC）'],
];
const cache = {};
const fmt = (tz) => (cache[tz] ??= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
/** UTC との差（分）。 */
export function offset(tz, ms) {
  const p = Object.fromEntries(fmt(tz).formatToParts(ms).map((x) => [x.type, Number(x.value)]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / 60000);
}
/** tz の時計で 'YYYY-MM-DD' 'HH:MM' の瞬間（ms）。夏時間への切り替えで存在しない時刻は、1時間進めた時刻として扱う。 */
export function instant(tz, date, time) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(wall)) throw new Error('日付と時刻を入れてください');
  const guess = wall - offset(tz, wall) * 60000, t = wall - offset(tz, guess) * 60000;
  return offset(tz, t) === offset(tz, guess) ? t : Math.max(t, guess);
}
export function local(tz, ms) {
  const d = new Date(ms + offset(tz, ms) * 60000), p = (n) => String(n).padStart(2, '0');
  return { month: d.getUTCMonth() + 1, day: d.getUTCDate(), weekday: '日月火水木金土'[d.getUTCDay()], time: `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`, dayNo: Math.floor(d.getTime() / 86400000) };
}
/** b は a より何分進んでいるか。 */
export const diff = (a, b, ms) => offset(b, ms) - offset(a, ms);
export function diffText(min) { if (!min) return '時差なし'; const a = Math.abs(min), h = Math.floor(a / 60); return `${h}時間${a % 60 ? `${a % 60}分` : ''}${min > 0 ? '進んでいる' : '遅れている'}`; }
