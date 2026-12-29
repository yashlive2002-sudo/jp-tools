// 力の合成と分解（中3理科）。DOM に触らない純粋関数。力は N、角度は度。
import { sin, cos } from './sankaku.js';

const ZERO = 1e-9;
export const fmt = (v) => v.toLocaleString('ja-JP', { maximumSignificantDigits: 4 });

/** 「30」「30°」「30度」を度の数にする。空欄は null。 */
export function parseAngle(text) {
  const s = String(text).normalize('NFKC').replace(/\s/g, '').replace(/(度|°)$/, '');
  if (s === '') return null;
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) throw new Error(`角度の「${s.slice(0, 12)}」が読めません。度の数字で入れてください（例：60、120度）`);
  return Number(s);
}

/** 力 f1 と、それから angle 度の向きの力 f2 の合力。direction は f1 の向きからの角度（合力が0なら null）。 */
export function compose(f1, f2, angle) {
  if (!(angle >= 0 && angle <= 180)) throw new Error('2つの力の間の角は、0度から180度で入れてください');
  const x = f1 + f2 * cos(angle), y = f2 * sin(angle);
  let force = Math.hypot(x, y);
  if (force <= (f1 + f2) * ZERO) force = 0;
  return { force, x: force ? x : 0, y: force ? y : 0, direction: force ? Math.atan2(y, x) * 180 / Math.PI : null };
}

/**
 * 斜面に置いた物体の重力 weight を、斜面に平行な分力と、斜面に垂直な分力に分ける。
 * 傾きは { angle } か { height, length }（斜面の長さ）か { height, base }（底辺）。
 */
export function slopeSplit(weight, { angle, height, base, length }) {
  let s, c;
  if (angle !== undefined) {
    if (!(angle > 0 && angle < 90)) throw new Error('斜面の角度は、0度より大きく90度より小さい数で入れてください');
    [s, c] = [sin(angle), cos(angle)];
  } else if (length !== undefined) {
    if (!(height < length)) throw new Error('斜面の長さは、高さより長くしてください');
    s = height / length;
    c = Math.sqrt((1 - s) * (1 + s));
  } else {
    const l = Math.hypot(height, base);
    [s, c] = [height / l, base / l];
  }
  return { along: weight * s, normal: weight * c, angle: Math.atan2(s, c) * 180 / Math.PI };
}

/**
 * 重さ weight のおもりを2本の糸でつるす。a・b は、左の糸・右の糸が鉛直線（真上）となす角。
 * 90度は水平な糸。両方が90度だと、おもりを支えられない。
 */
export function strings(weight, a, b) {
  for (const v of [a, b]) if (!(v > 0 && v <= 90)) throw new Error('糸の角度は、0度より大きく90度以下で入れてください');
  if (a + b >= 180) throw new Error('2本とも水平では、おもりを支えられません。どちらかを90度より小さくしてください');
  const d = sin(a + b);
  return { left: weight * sin(b) / d, right: weight * sin(a) / d };
}

/**
 * 力の矢印の図（SVG）。座標は力の大きさの単位で、y は上が正。
 * arrows は { from, to, color, label, dash }、lines は { pts, color, dash }（矢じりなし）。
 */
export function figure({ arrows, lines = [], title }) {
  const W = 320, H = 240, PAD = 34;
  const pts = [...arrows.flatMap((a) => [a.from, a.to]), ...lines.flatMap((l) => l.pts)];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((W - PAD * 2) / Math.max(maxX - minX, 1e-12), (H - PAD * 2) / Math.max(maxY - minY, 1e-12));
  const P = ([x, y]) => [W / 2 + (x - (minX + maxX) / 2) * k, H / 2 - (y - (minY + maxY) / 2) * k];
  const n = (v) => v.toFixed(1);
  const path = (list, color, width, dash) => `<path d="M${list.map((p) => P(p).map(n).join(' ')).join('L')}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ' stroke-dasharray="5 4"' : ''}/>`;
  let body = lines.map((l) => path(l.pts, l.color ?? '#9aa5a1', 1.5, l.dash)).join('');
  let text = '';
  for (const a of arrows) {
    const [x1, y1] = P(a.from), [x2, y2] = P(a.to), len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 1) continue;
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len, h = Math.min(10, len);
    body += path([a.from, a.to], a.color, 2.5, a.dash);
    body += `<path fill="${a.color}" d="M${n(x2)} ${n(y2)}L${n(x2 - ux * h - uy * h / 2)} ${n(y2 - uy * h + ux * h / 2)}L${n(x2 - ux * h + uy * h / 2)} ${n(y2 - uy * h - ux * h / 2)}z"/>`;
    // 文字は矢じりの先に置き、図の外に出ないように寄せる
    const half = [...a.label].length * 6;
    const tx = Math.min(W - half - 2, Math.max(half + 2, x2 + ux * 14)), ty = Math.min(H - 4, Math.max(12, y2 + uy * 14 + 4));
    text += `<text x="${n(tx)}" y="${n(ty)}" fill="${a.color}" stroke="#fff" stroke-width="3" paint-order="stroke">${a.label}</text>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}" font-size="12" text-anchor="middle">${body}${text}</svg>`;
}
