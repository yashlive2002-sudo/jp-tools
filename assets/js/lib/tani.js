// インチ・ポンド・華氏などの単位換算。DOM に触らない純粋関数。
// 1インチ=2.54cm、1ポンド=0.45359237kg、1米ガロン=231立方インチ、1マイル=5,280フィート（いずれも定義で決まっている値）。
// 1合=2401/13310リットル（1升=2401/1331リットル、尺=10/33m から）。

const IN = 0.0254, LB = 0.45359237, GAL = 3.785411784;
/** 種類ごとに { キー: [名前, 基準の単位に直す係数] } */
export const UNITS = {
  length: { label: '長さ', from: 'in', units: { in: ['インチ', IN], ft: ['フィート', IN * 12], yd: ['ヤード', IN * 36], mi: ['マイル', IN * 63360], nmi: ['海里', 1852], mm: ['mm', 0.001], cm: ['cm', 0.01], m: ['m', 1], km: ['km', 1000] } },
  weight: { label: '重さ', from: 'lb', units: { oz: ['オンス', LB / 16], lb: ['ポンド', LB], g: ['g', 0.001], kg: ['kg', 1], t: ['トン', 1000], kan: ['貫', 3.75], momme: ['匁', 0.00375] } },
  temp: { label: '温度', from: 'f', units: { f: ['華氏（°F）'], c: ['摂氏（°C）'] } },
  volume: { label: '容量', from: 'floz', units: { floz: ['液量オンス（米）', GAL / 128], cup: ['カップ（米）', GAL / 16], pt: ['パイント（米）', GAL / 8], gal: ['ガロン（米）', GAL], go: ['合', 2401 / 13310], sho: ['升', 2401 / 1331], ml: ['mL', 0.001], l: ['L', 1] } },
  speed: { label: '速さ', from: 'mph', units: { mph: ['マイル毎時（mph）', 1.609344], kn: ['ノット', 1.852], kmh: ['km/h', 1], ms: ['m/s', 3.6] } },
};
export function convert(kind, value, from) {
  const k = UNITS[kind];
  if (!k?.units[from]) throw new Error('単位を選んでください');
  if (!Number.isFinite(value) || Math.abs(value) > 1e12) throw new Error('数字を入れてください');
  if (kind === 'temp') {
    const c = from === 'c' ? value : ((value - 32) * 5) / 9;
    if (c < -273.15 - 1e-9) throw new Error('絶対零度（−273.15°C、−459.67°F）より低い温度はありません');
    return { f: from === 'f' ? value : (c * 9) / 5 + 32, c };
  }
  if (value < 0) throw new Error('0以上の数字を入れてください');
  return Object.fromEntries(Object.entries(k.units).map(([key, [, f]]) => [key, key === from ? value : (value * k.units[from][1]) / f]));
}
/** フィートとインチの組（例：5フィート7インチ）をcmに。 */
export const feetInches = (ft, inch) => (ft * 12 + inch) * 2.54;
/** cm を「何フィート何インチ」に（インチは0.1単位で丸める）。 */
export function toFeetInches(cm) {
  const tenths = Math.round((cm / 2.54) * 10);
  return { ft: Math.floor(tenths / 120), inch: (tenths % 120) / 10 };
}
/** 有効数字6桁くらいで見やすく。 */
export function show(x) {
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a < 0.0001) return x.toPrecision(3).replace(/e([-+]\d+)/, '×10^$1');
  return x.toLocaleString('ja-JP', { maximumFractionDigits: a >= 1000 ? 1 : a >= 10 ? 2 : a >= 0.1 ? 4 : 6 });
}
