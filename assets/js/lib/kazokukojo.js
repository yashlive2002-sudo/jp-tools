// 家族の状況で受けられる控除（配偶者・扶養・ひとり親・寡婦・障害者）と、減る税金。2026年分（令和8年分）・給与だけの人。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：国税庁 No.1160（障害者）・No.1170（寡婦）・No.1171（ひとり親）・No.1180（扶養）・No.1191（配偶者）・No.1411（所得金額調整控除）、
// 西宮市「所得控除」「住民税と所得税の人的控除額の差」「住民税の非課税基準」（住民税の額・調整控除のもとの差・本人が障害者などの135万円）。
import { FUYO, MAX_INCOME, haigushaKojo, juminzei, kyuyoShotoku, rojinHaigusha } from './nenshu.js';
import { fromShotoku } from './shotokuzei.js';
import { choseiKojo } from './kojo.js';
import { SPECIAL } from './hikazei.js';

/** 障害者控除（1人あたり）。[所得税, 住民税, 人的控除額の差] */
export const SHOGAI = { normal: [270000, 260000, 10000], special: [400000, 300000, 100000], together: [750000, 530000, 220000] };
/** ひとり親控除・寡婦控除。[所得税, 住民税, 人的控除額の差]（ひとり親の差は、母と父で違う） */
export const SINGLE = { mother: [350000, 300000, 50000], father: [350000, 300000, 10000], kafu: [270000, 260000, 10000] };
export const SINGLE_LIMIT = 5000000;
const NAMES = { teen: '扶養控除（16〜18歳）', student: '扶養控除（19〜22歳）', adult: '扶養控除（23〜69歳）', elder: '扶養控除（70歳以上）', elderHome: '扶養控除（70歳以上・同居の親など）' };
const KIND = { teen: FUYO.general, student: FUYO.student, adult: FUYO.general, elder: FUYO.elder, elderHome: FUYO.elderHome };

/**
 * spouse は配偶者（'none' | 'young' 70歳未満 | 'old' 70歳以上。所得62万円以下の人）、child は16歳未満の人数、
 * single は 'none' | 'mother' | 'father' | 'kafu'、self は本人の障害（'none' | 'normal' | 'special'）、
 * normal・special・together は家族のうち障害者・特別障害者・同居の特別障害者の人数。shakai を省くと年収の15%とみなす。
 */
export function kazokukojo({ income, shakai = null, spouse = 'none', child = 0, teen = 0, student = 0, adult = 0, elder = 0, elderHome = 0, single = 'none', self = 'none', normal = 0, special = 0, together = 0 }) {
  if (!Number.isFinite(income) || income < 0) throw new Error('年収は0円以上で入れてください');
  if (income > MAX_INCOME) throw new Error('年収は2,000万円までで計算します');
  if (shakai !== null && (!Number.isFinite(shakai) || shakai < 0)) throw new Error('社会保険料は0円以上で入れてください');
  if (!['none', 'young', 'old'].includes(spouse)) throw new Error('配偶者を選んでください');
  if (single !== 'none' && !Object.hasOwn(SINGLE, single)) throw new Error('ひとり親・寡婦を選んでください');
  if (!['none', 'normal', 'special'].includes(self)) throw new Error('本人の障害を選んでください');
  const n = { child, teen, student, adult, elder, elderHome };
  for (const v of [...Object.values(n), normal, special, together]) if (!Number.isInteger(v) || v < 0 || v > 10) throw new Error('人数は0〜10人の整数で入れてください');
  const hasSpouse = spouse !== 'none', people = Object.values(n).reduce((a, b) => a + b, 0) + (hasSpouse ? 1 : 0);
  if (normal + special + together > people) throw new Error('障害のある家族の人数が、扶養している家族の人数より多くなっています');
  if (single !== 'none' && hasSpouse) throw new Error('配偶者がいる人は、ひとり親控除・寡婦控除を使えません');
  if ((single === 'mother' || single === 'father') && child + teen + student + adult === 0) throw new Error('ひとり親控除には、養っている子が必要です。子の人数を入れてください');

  const premium = Math.round(shakai ?? income * 0.15), base = kyuyoShotoku(income);
  const shotoku = base - choseiKojo(income, child + teen + student > 0 || self === 'special' || special + together > 0);
  const items = [], over = single !== 'none' && shotoku > SINGLE_LIMIT;
  const add = (name, k, count = 1) => { if (count > 0 && k[0] > 0) items.push({ name: count > 1 ? `${name}×${count}人` : name, shotoku: k[0] * count, jumin: k[1] * count, diff: k[2] * count }); };
  if (hasSpouse) add('配偶者控除', spouse === 'old' ? rojinHaigusha(shotoku) : haigushaKojo(shotoku));
  for (const key of Object.keys(NAMES)) add(NAMES[key], KIND[key], n[key]);
  if (single !== 'none' && !over) add(single === 'kafu' ? '寡婦控除' : 'ひとり親控除', SINGLE[single]);
  if (self !== 'none') add(self === 'special' ? '障害者控除（本人・特別）' : '障害者控除（本人）', SHOGAI[self]);
  add('障害者控除（家族）', SHOGAI.normal, normal);
  add('障害者控除（家族・特別）', SHOGAI.special, special);
  add('障害者控除（家族・同居の特別）', SHOGAI.together, together);
  const sum = (k) => items.reduce((a, x) => a + x[k], 0), kojo = [sum('shotoku'), sum('jumin')];

  const b1 = fromShotoku(base, premium).total, a1 = fromShotoku(shotoku, premium + kojo[0]).total;
  const b2 = juminzei({ shotoku: base, kojo: 430000 + premium, diff: 50000, people: 0 }).total;
  const free = shotoku <= SPECIAL && (self !== 'none' || (single !== 'none' && !over));
  const a2 = free ? 0 : juminzei({ shotoku, kojo: 430000 + premium + kojo[1], diff: 50000 + sum('diff'), people }).total;
  return { shotoku, premium, items, kojo, over, spouseOver: hasSpouse && shotoku > 10000000, shotokuzei: [b1, a1], juminzei: [b2, a2], juminFree: b2 > 0 && a2 === 0, saved: b1 - a1 + b2 - a2 };
}
