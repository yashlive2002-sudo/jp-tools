// 月の出・南中・月の入りの時刻と方位。DOM に触らない純粋関数。日付は日本の日付（UTCの0時のミリ秒）。
// 月の位置は、一般に知られた近似式（Meeus "Astronomical Algorithms" 47章の主な項）。
// 定義は国立天文台と同じ（月の中心が地平線にかかる瞬間、大気差35分8秒、標高0m）。
// 国立天文台暦計算室「各地のこよみ」の2026・2027年の値と突き合わせて確認（tests/tsukide.test.mjs）。
import { deltaT } from './tsuki.js';
const DAY = 86400000, HOUR = DAY / 24, RAD = Math.PI / 180, J1970 = 2440587.5;
const sin = (d) => Math.sin((d % 360) * RAD), cos = (d) => Math.cos((d % 360) * RAD);
const asin = (x) => Math.asin(x) / RAD;
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

export const YEAR_FROM = 2024, YEAR_TO = 2032;

// 黄経（100万分の1度）と距離（m）の項：D, M, M', F の係数, 黄経, 距離
const LR = [[0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743], [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831], [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003], [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056], [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884]];
// 黄緯の項：D, M, M', F の係数, 黄緯
const B = [[0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794], [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475], [0, 1, 1, -1, -1410], [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107], [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833]];

/** 世界時のミリ秒 t の月の赤経・赤緯・地平視差（度）と恒星時。 */
function moon(t) {
  const jd = t / DAY + J1970, jde = jd + deltaT(new Date(t).getUTCFullYear()) / 86400, T = (jde - 2451545) / 36525;
  const L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T, D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T, m = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T, E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T, A3 = 313.45 + 481266.484 * T;
  let sl = 3958 * sin(A1) + 1962 * sin(L - F) + 318 * sin(A2), sr = 0;
  let sb = -2235 * sin(L) + 382 * sin(A3) + 175 * sin(A1 - F) + 175 * sin(A1 + F) + 127 * sin(L - m) - 115 * sin(L + m);
  const arg = (a) => a[0] * D + a[1] * M + a[2] * m + a[3] * F, ecc = (a) => (a[1] ? E ** Math.abs(a[1]) : 1);
  for (const a of LR) { sl += a[4] * ecc(a) * sin(arg(a)); sr += a[5] * ecc(a) * cos(arg(a)); }
  for (const a of B) sb += a[4] * ecc(a) * sin(arg(a));
  const O = 125.04452 - 1934.136261 * T, Ls = 280.4665 + 36000.7698 * T;
  const dPsi = (-17.2 * sin(O) - 1.32 * sin(2 * Ls)) / 3600;
  const eps = 23.439291 - 0.013004 * T + (9.2 * cos(O) + 0.57 * cos(2 * Ls)) / 3600;
  const lon = L + sl / 1e6 + dPsi, lat = sb / 1e6, dist = 385000.56 + sr / 1000;
  const u = (jd - 2451545) / 36525;
  return {
    ra: Math.atan2(sin(lon) * cos(eps) - Math.tan(lat * RAD) * sin(eps), cos(lon)) / RAD,
    dec: asin(sin(lat) * cos(eps) + cos(lat) * sin(eps) * sin(lon)),
    par: asin(6378.14 / dist),
    gst: 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * u * u + dPsi * cos(eps),
  };
}

/** 時角（度、−180〜180）、地心の高度、方位（北から東回り）。 */
function look(t, lat, lon) {
  const p = moon(t), H = wrap(p.gst + lon - p.ra);
  const alt = asin(sin(lat) * sin(p.dec) + cos(lat) * cos(p.dec) * cos(H));
  const az = (Math.atan2(sin(H), cos(H) * sin(lat) - Math.tan(p.dec * RAD) * cos(lat)) / RAD + 180 + 360) % 360;
  return { H, alt, az, par: p.par };
}

/** f(t) が 0 になる時刻を、a と b の間で二分法で求める。 */
function root(f, a, b) {
  const up = f(a) < 0;
  while (b - a > 500) { const c = (a + b) / 2; if ((f(c) < 0) === up) a = c; else b = c; }
  return (a + b) / 2;
}

/**
 * その日（日本の日付）の月の出・南中・月の入り。起こらない日は null。
 * 時刻は日本時間をそのまま UTC とみなしたミリ秒。altitude は南中の高度（地表から見た値、度）。
 */
export function moonTimes(date, lat, lon) {
  const y = new Date(date).getUTCFullYear();
  if (!Number.isFinite(date) || y < YEAR_FROM || y > YEAR_TO) throw new Error(`${YEAR_FROM}〜${YEAR_TO}年の日付を入れてください`);
  const start = Math.floor(date / DAY) * DAY - 9 * HOUR; // 日本時間の0時（世界時）
  const height = (t) => { const x = look(t, lat, lon); return x.alt - (x.par - (35 + 8 / 60) / 60); };
  const hour = (t) => look(t, lat, lon).H;
  const out = { rise: null, riseAz: null, south: null, altitude: null, set: null, setAz: null };
  // 23:59:30より後の時刻は、国立天文台と同じく、その日の「24:00」になる
  let t0 = start, h0 = height(t0), H0 = hour(t0);
  for (let i = 1; i <= 24; i++) {
    const t1 = start + i * HOUR, h1 = height(t1), H1 = hour(t1);
    if ((h0 < 0) !== (h1 < 0)) {
      const t = root(height, t0, t1), key = h0 < 0 ? 'rise' : 'set';
      out[key] = t + 9 * HOUR; out[`${key}Az`] = look(t, lat, lon).az;
    }
    if (H0 < 0 && H1 >= 0) {
      const t = root(hour, t0, t1), x = look(t, lat, lon);
      out.south = t + 9 * HOUR; out.altitude = x.alt - x.par * cos(x.alt);
    }
    t0 = t1; h0 = h1; H0 = H1;
  }
  return out;
}

const DIR = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'];
/** 方位の度（北が0、東回り）を16方位の名前にする。 */
export const direction = (deg) => DIR[Math.round(deg / 22.5) % 16];
