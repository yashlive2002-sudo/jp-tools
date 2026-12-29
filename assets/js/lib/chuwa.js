// 中和（塩酸と水酸化ナトリウム水溶液）の体積の計算。中学3年の理科。DOM に触らない純粋関数。体積は cm³。
const MAX = 1e6, EPS = 1e-9;

/** 四捨五入して有効数字4けたまで。 */
export const fmt = (v) => v.toLocaleString('ja-JP', { maximumSignificantDigits: 4 });

/** 「10」「１０cm³」「10mL」を数にする。空欄は null。 */
export function parseVolume(text, label, unit = 'volume') {
  // 欄の単位と違う単位（体積の欄の「10g」など）は読まずに知らせる
  const tail = { volume: /(cm\^?3|ml|cc|立方センチメートル|ミリリットル)$/i, gram: /(g|グラム)$/i, times: /倍$/ }[unit];
  let s = String(text).normalize('NFKC').replace(/\s/g, '').replace(tail, '');
  // 濃さは「1/2倍」のような分数でも書く（分母が0のときは、読めないままにする）
  const frac = unit === 'times' && s.match(/^(\d+)\/(\d+)$/);
  if (frac && Number(frac[2]) > 0) s = String(Number(frac[1]) / Number(frac[2]));
  if (s === '') return null;
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) throw new Error(`${label}の「${s.slice(0, 16)}」が読めません。数字で入れてください（例：10）`);
  const v = Number(s);
  if (!(v >= 0) || v > MAX) throw new Error(`${label}は、0から100万までの数で入れてください`);
  return v;
}

/**
 * 「塩酸 a cm³ と水酸化ナトリウム水溶液 b cm³ でちょうど中和する」組をもとに、
 * 塩酸 x cm³ と水酸化ナトリウム水溶液 y cm³ を混ぜた液を調べる。
 * ka・kb は、混ぜる液の濃さが、もとの液の何倍か（空欄は1）。salt は、もとの組でできる塩化ナトリウムの g（任意）。
 * ions は、もとの塩酸 a cm³ の中の水素イオンの数を n としたときの、混ぜた液の中のイオンの数（何 n か）。
 */
export function neutralize({ a, b, salt = null }, x, y, ka = null, kb = null) {
  if (a === null || b === null) throw new Error('ちょうど中和する塩酸と水酸化ナトリウム水溶液の体積を入れてください');
  if (x === null || y === null) throw new Error('混ぜる塩酸と水酸化ナトリウム水溶液の体積を入れてください（入れない液は0）');
  const p = ka ?? 1, q = kb ?? 1;
  if (!(a > 0 && b > 0 && p > 0 && q > 0)) throw new Error('ちょうど中和する体積と濃さは、0より大きい数で入れてください');
  if (x === 0 && y === 0) throw new Error('混ぜる量が両方0です');
  if (salt !== null && !(salt > 0)) throw new Error('塩化ナトリウムの質量は、0より大きい数で入れるか、空欄にしてください');
  const acid = x * p / a, alkali = y * q / b; // もとの組の何回分か
  const same = Math.abs(acid - alkali) <= Math.max(acid, alkali) * EPS;
  const made = same ? acid : Math.min(acid, alkali);
  const restAcid = same ? 0 : Math.max(0, acid - alkali), restAlkali = same ? 0 : Math.max(0, alkali - acid);
  return {
    nature: same ? 'neutral' : acid > alkali ? 'acid' : 'alkali',
    restAcid: restAcid * a / p, restAlkali: restAlkali * b / q,
    moreAlkali: restAcid * b / q, moreAcid: restAlkali * a / p,
    salt: salt === null ? null : salt * made,
    ions: { H: restAcid, Cl: acid, Na: alkali, OH: restAlkali },
  };
}
