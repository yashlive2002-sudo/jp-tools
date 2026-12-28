// 中学理科の地震の計算（P波・S波、初期微動継続時間、震源距離、緊急地震速報）。DOM に触らない純粋関数。
// 速さは km/s、距離は km、時間は秒。速さの値は問題文のものを使い、ここでは決め打ちしない。
const MAX = 100000;

/** 小数第2位まで。丸めたときは「約」を付ける。 */
export function fmt(v) {
  const r = Math.round(v * 100) / 100 || 0;
  return `${Math.abs(r - v) > 1e-9 ? '約' : ''}${r.toLocaleString('ja-JP', { maximumFractionDigits: 2 })}`;
}

/** 「120」「120km」「6km/s」「秒速6km」「20秒」を数にする。空欄は null。 */
export function parseNumber(text, name) {
  const s = String(text).normalize('NFKC').replace(/\s/g, '').toLowerCase();
  if (s === '') return null;
  const m = /^(?:秒速)?(\d+(?:\.\d*)?|\.\d+)(?:km\/s|km\/秒|km|秒間|秒後|秒|s)?$/.exec(s.replace(/(\d),(?=\d{3})/g, '$1'));
  if (!m) throw new Error(`${name}の「${s.slice(0, 16)}」が読めません。数字で入れてください`);
  const v = Number(m[1]);
  if (v > MAX) throw new Error(`${name}が大きすぎます`);
  return v;
}

const need = (v, name, zeroOk = false) => {
  if (v === null) throw new Error(`${name}を入れてください`);
  if (!(zeroOk ? v >= 0 : v > 0)) throw new Error(`${name}は0より大きい数で入れてください`);
  return v;
};
function speeds(vp, vs) {
  need(vp, 'P波の速さ'); need(vs, 'S波の速さ');
  if (vp <= vs) throw new Error('P波はS波より速い波です。P波の速さを、S波より大きい数にしてください');
}

/** 震源距離 d か初期微動継続時間 T の片方から、もう片方を求める。k は「d ＝ k × T」の係数。 */
export function basic({ vp, vs, d = null, T = null }) {
  speeds(vp, vs);
  if ((d === null) === (T === null)) throw new Error('震源距離と初期微動継続時間の、どちらか片方だけを入れてください');
  const k = (vp * vs) / (vp - vs);
  const found = d === null ? 'd' : 'T';
  const dist = d === null ? need(T, '初期微動継続時間') * k : need(d, '震源距離');
  return { found, d: dist, T: dist / vs - dist / vp, p: dist / vp, s: dist / vs, k };
}

/** 「7時30分15秒」「7:30:15」「午後2時15分30秒」「30分15秒」「15秒」を秒にする。読めなければ null。hours は時の指定があったか。 */
export function parseTime(text) {
  let s = String(text).normalize('NFKC').replace(/\s/g, '');
  const half = /^午[前後]/.exec(s)?.[0];
  s = s.replace(/^午[前後]/, '');
  let m = /^(\d{1,2}):([0-5]?\d):([0-5]?\d(?:\.\d+)?)$/.exec(s) ?? /^(\d{1,2})時([0-5]?\d)分([0-5]?\d(?:\.\d+)?)秒?$/.exec(s);
  if (m) {
    let h = Number(m[1]);
    if (half && h > 12) return null;
    if (half === '午後' && h < 12) h += 12;
    return h < 24 ? { sec: h * 3600 + m[2] * 60 + Number(m[3]), hours: true } : null;
  }
  if (half) return null;
  m = /^(?:([0-5]?\d)分)?([0-5]?\d(?:\.\d+)?)秒$/.exec(s) ?? /^()(\d{1,4}(?:\.\d+)?)$/.exec(s);
  return m ? { sec: Number(m[1] || 0) * 60 + Number(m[2]), hours: false } : null;
}

/** 秒を「7時30分0秒」の形にする。時の指定がない入力なら「分・秒」にする。 */
export function timeText(sec, hours) {
  const t = Math.round(sec * 100) / 100;
  const a = ((t % 86400) + 86400) % 86400;
  const h = Math.floor(a / 3600), m = Math.floor(a / 60) % 60, s = Math.round((a % 60) * 100) / 100;
  if (hours) return `${h}時${m}分${s}秒`;
  if (t < 0) return `0秒の${fmt(-t)}秒前`;
  return `${Math.floor(t / 60) ? `${Math.floor(t / 60)}分` : ''}${s}秒`;
}

/**
 * 2つの地点の観測データ（震源距離 d、P波の到着時刻 p、S波の到着時刻 s）から、波の速さと地震発生時刻を求める。
 * 時刻は parseTime の戻り値。extra（震源距離）を入れると、その地点の到着時刻も出す。
 */
export function observe({ a, b, extra = null }) {
  const pts = [['地点A', a], ['地点B', b]];
  for (const [name, x] of pts) {
    need(x.d, `${name}の震源距離`);
    if (!x.p || !x.s) throw new Error(`${name}の到着時刻を、7時30分15秒 か 7:30:15 のように入れてください`);
  }
  if (a.d === b.d) throw new Error('2つの地点の震源距離は、違う値にしてください');
  const base = a.p.sec, hours = [a.p, a.s, b.p, b.s].some((t) => t.hours);
  // 0時をまたぐ観測は、地点AのP波の時刻に近い側として読む
  const near = (t) => base + ((((t.sec - base + 43200) % 86400) + 86400) % 86400) - 43200;
  const A = { d: a.d, p: base, s: near(a.s) }, B = { d: b.d, p: near(b.p), s: near(b.s) };
  for (const [name, x] of [['地点A', A], ['地点B', B]]) if (!(x.s > x.p)) throw new Error(`${name}は、S波の到着がP波より後になるように入れてください`);
  const [near1, far] = A.d < B.d ? [A, B] : [B, A];
  if (!(far.p > near1.p && far.s > near1.s)) throw new Error('震源から遠い地点ほど、波はおそく届きます。時刻と距離の組み合わせを確かめてください');
  const vp = (far.d - near1.d) / (far.p - near1.p), vs = (far.d - near1.d) / (far.s - near1.s);
  if (!(vp > vs)) throw new Error('P波がS波より速くなりません。時刻を確かめてください');
  const origin = near1.p - near1.d / vp, originS = near1.s - near1.d / vs;
  const result = { vp, vs, origin, hours, mismatch: Math.abs(origin - originS) > 0.5, T: { a: A.s - A.p, b: B.s - B.p }, k: (vp * vs) / (vp - vs), extra: null };
  if (extra !== null) {
    need(extra, '調べたい地点の震源距離');
    result.extra = { d: extra, p: origin + extra / vp, s: origin + extra / vs, T: extra / vs - extra / vp };
  }
  return result;
}

/** 緊急地震速報の問題。d1 の地震計がP波を感知してから delay 秒後に発表。d2 の地点にS波が届くまでの残り時間 left。 */
export function alert({ vp, vs, d1, delay, d2 }) {
  speeds(vp, vs);
  need(d1, '地震計の震源距離'); need(delay, '発表までの時間', true); need(d2, '調べたい地点の震源距離');
  const detect = d1 / vp, issued = detect + delay, arrive = d2 / vs;
  return { detect, issued, arrive, left: arrive - issued };
}
