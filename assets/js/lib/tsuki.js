// 新月（朔）・満月（望）・二十四節気の時刻、旧暦、六曜。DOM に触らない純粋関数。日付は UTC のミリ秒（日本の日付をそのまま入れる）。
// 計算式は一般に知られた天文計算（月の位相の近似式と、太陽の黄経の級数）。
// 国立天文台「暦要項」（https://eco.mtk.nao.ac.jp/koyomi/yoko/）の2004〜2027年の値と突き合わせて確認（tests/tsuki.test.mjs）。
const DAY = 86400000, RAD = Math.PI / 180, JST = 9 / 24, J1970 = 2440587.5;
const sin = (d) => Math.sin((d % 360) * RAD);
/** 地球の自転の遅れ（秒）。2004〜2032年では64〜75秒ほど。 */
export const deltaT = (y) => (y < 2020 ? 62.92 + 0.32217 * (y - 2000) + 0.005589 * (y - 2000) ** 2 - (y > 2006 ? 0.0045 * (y - 2006) ** 2 : 0) : 69.4);

const ARG = [[299.77, 0.107408, 325], [251.88, 0.016321, 165], [251.83, 26.651886, 164], [349.42, 36.412478, 126], [84.66, 18.206239, 110], [141.74, 53.303771, 62], [207.14, 2.453732, 60], [154.84, 7.30686, 56], [34.52, 27.261239, 47], [207.19, 0.121824, 42], [291.34, 1.844379, 40], [161.72, 24.198154, 37], [239.56, 25.513099, 35], [331.55, 3.592518, 23]];
/** k番目の新月（kが整数）・満月（k＋0.5）の時刻。日本時間をそのまま UTC とみなしたミリ秒。 */
export function phase(k) {
  const T = k / 1236.85, E = 1 - 0.002516 * T, full = k % 1 !== 0;
  const M = 2.5534 + 29.1053567 * k, m = 201.5643 + 385.81693528 * k + 0.0107582 * T * T, F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T, O = 124.7746 - 1.56375588 * k;
  const c = full ? [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209] : [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208];
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T;
  jde += c[0] * sin(m) + c[1] * E * sin(M) + c[2] * sin(2 * m) + c[3] * sin(2 * F) + c[4] * E * sin(m - M) + c[5] * E * sin(m + M) + c[6] * E * E * sin(2 * M)
    - 0.00111 * sin(m - 2 * F) - 0.00057 * sin(m + 2 * F) + 0.00056 * E * sin(2 * m + M) - 0.00042 * sin(3 * m) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F) - 0.00024 * E * sin(2 * m - M) - 0.00017 * sin(O)
    - 0.00007 * sin(m + 2 * M) + 0.00004 * sin(2 * m - 2 * F) + 0.00004 * sin(3 * M) + 0.00003 * sin(m + M - 2 * F) + 0.00003 * sin(2 * m + 2 * F) - 0.00003 * sin(m + M + 2 * F) + 0.00003 * sin(m - M + 2 * F) - 0.00002 * sin(m - M - 2 * F) - 0.00002 * sin(3 * m + M) + 0.00002 * sin(4 * m);
  for (const [a, b, w] of ARG) jde += (w / 1e6) * sin(a + b * k);
  return (jde - deltaT(2000 + k / 12.3685) / 86400 + JST - J1970) * DAY;
}

const L0 = [[3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517], [3497, 2.7441, 5753.3849], [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715], [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097], [1324, 0.7425, 11506.7698], [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927], [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694], [753, 2.533, 5507.553], [505, 4.583, 18849.228], [492, 4.205, 775.523], [357, 2.92, 0.067], [317, 5.849, 11790.629], [284, 1.899, 796.298], [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314], [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299], [132, 3.411, 2942.463], [126, 1.083, 20.775], [115, 0.645, 0.98], [103, 0.636, 4694.003], [102, 0.976, 15720.839], [102, 4.267, 7.114]];
const L1 = [[206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517], [425, 1.59, 3.523], [119, 5.796, 26.298], [109, 2.966, 1577.344], [93, 2.59, 18849.23]];
/** 太陽の視黄経（度）。jde は力学時のユリウス日。 */
export function sunLon(jde) {
  const t = (jde - 2451545) / 365250, S = (l) => l.reduce((a, [A, B, C]) => a + A * Math.cos(B + C * t), 0);
  const L = (175347046 + S(L0) + (628331966747 + S(L1)) * t + (52919 + 8720 * Math.cos(1.0721 + 6283.0758 * t)) * t * t) / 1e8;
  const T = t * 10, O = 125.04452 - 1934.136261 * T, l = 280.4665 + 36000.7698 * T, g = 357.52911 + 35999.05029 * T;
  const nut = -17.2 * sin(O) - 1.32 * sin(2 * l) - 0.23 * sin(2 * (218.3165 + 481267.8813 * T)) + 0.21 * sin(2 * O);
  const R = 1.000001018 * (1 - 0.016708634 * Math.cos(g * RAD));
  return (((L / RAD + 180 + (nut - 20.4898 / R - 0.09033) / 3600) % 360) + 360) % 360;
}
/** year年に太陽が黄経 deg 度になる時刻（日本時間をそのまま UTC とみなしたミリ秒）。 */
export function solar(year, deg) {
  const dt = deltaT(year) / 86400; let jd = Date.UTC(year, 2, 20) / DAY + J1970 + ((deg > 285 || deg === 285 ? deg - 360 : deg) * 365.2422) / 360;
  for (let i = 0; i < 8; i++) { const d = ((deg - sunLon(jd + dt) + 540) % 360) - 180; jd += (d * 365.2422) / 360; if (Math.abs(d) < 1e-7) break; }
  return (jd + JST - J1970) * DAY;
}
export const SEKKI = ['小寒', '大寒', '立春', '雨水', '啓蟄', '春分', '清明', '穀雨', '立夏', '小満', '芒種', '夏至', '小暑', '大暑', '立秋', '処暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'];
/** その年の二十四節気 { name, deg, at }。 */
export const sekki = (year) => SEKKI.map((name, i) => { const deg = (285 + i * 15) % 360; return { name, deg, at: solar(year, deg) }; });
export const dayOf = (t) => Math.floor(t / DAY) * DAY;

/** その年の新月と満月 { full, at }（古い順）。 */
export function phases(year) {
  const out = []; let k = Math.floor((year - 2000) * 12.3685) - 1;
  for (; ; k += 0.5) { const at = phase(k), y = new Date(at).getUTCFullYear(); if (y > year) break; if (y === year) out.push({ full: k % 1 !== 0, at }); }
  return out;
}

export const YEAR_FROM = 2024, YEAR_TO = 2032; // 2033〜2034年は旧暦の月の名前が決まらない（2033年問題）ので、その前まで
const cache = new Map();
/** 冬至を含む月（旧11月）から次の冬至の前までの、旧暦の月 { start, month, leap, end }。year は次の冬至の年。 */
function lunarMonths(year) {
  if (cache.has(year)) return cache.get(year);
  const from = dayOf(solar(year - 1, 270)), to = dayOf(solar(year, 270));
  const starts = []; let k = Math.floor((year - 1 - 2000) * 12.3685) + 9;
  for (; ; k++) { const d = dayOf(phase(k)); starts.push(d); if (d > to) break; }
  while (starts[1] <= from) starts.shift();          // 先頭が冬至を含む月
  while (starts[starts.length - 2] > to) starts.pop();
  const n = starts.length - 2;                        // 次の旧11月までの月の数（12か13）
  const mid = [year - 1, year].flatMap((y) => sekki(y).filter((s) => s.deg % 30 === 0).map((s) => dayOf(s.at)));
  const list = []; let month = 11, used = false;
  for (let i = 0; i < n; i++) {
    const start = starts[i], end = starts[i + 1], leap = n === 13 && !used && i > 0 && !mid.some((d) => d >= start && d < end);
    if (leap) used = true; else if (i > 0) month = (month % 12) + 1;
    list.push({ start, end, month, leap });
  }
  cache.set(year, list); return list;
}
/** 旧暦の日付 { month, day, leap }。t は日本の日付（UTCの0時）。 */
export function kyureki(t) {
  const y = new Date(t).getUTCFullYear();
  if (!Number.isFinite(t) || y < YEAR_FROM - 20 || y > YEAR_TO) throw new Error(`${YEAR_FROM}〜${YEAR_TO}年の日付を入れてください`);
  const m = [y, y + 1].flatMap(lunarMonths).find((v) => t >= v.start && t < v.end);
  return { month: m.month, day: Math.round((t - m.start) / DAY) + 1, leap: m.leap };
}
export const ROKUYO = ['大安', '赤口', '先勝', '友引', '先負', '仏滅'];
/** 六曜。旧暦の「月＋日」を6で割った余りで決まる。 */
export const rokuyo = (t) => { const k = kyureki(t); return ROKUYO[(k.month + k.day) % 6]; };
/** その日の正午の月齢（直前の新月からの日数）。 */
export function moonAge(t) { const noon = t + DAY / 2; let k = Math.floor((noon / DAY - 10962) / 29.530588861) + 2; while (phase(k) > noon) k--; return (noon - phase(k)) / DAY; }
/** 旧暦の month 月 day 日が、その年の何月何日か（うるう月は除く）。 */
export function fromKyureki(year, month, day) { const m = [year, year + 1].flatMap(lunarMonths).find((v) => v.month === month && !v.leap && new Date(v.start).getUTCFullYear() === year); return m.start + (day - 1) * DAY; }
