// 扶養の「年収の壁」の判定。DOM に触らない純粋関数。金額は円。給与の収入だけの人が対象。
// 税金は2026年分・2027年分（住民税は2027・2028年度）、社会保険は2026年10月以降の決まり。
//
// 出典（2026年12月に確認）:
// - 給与所得控除: 国税庁 No.1410 ／ 基礎控除: No.1199 ／ 扶養控除: No.1180 ／ 配偶者控除: No.1191 ／ 配偶者特別控除: No.1195 ／ 特定親族特別控除: No.1177
// - 被扶養者の収入要件: 日本年金機構の被扶養者の手続き、厚生労働省の通知（19歳以上23歳未満は150万円未満）
// - 短時間労働者の加入要件（2026年10月に賃金の要件がなくなった）: 日本年金機構
// - 住民税の非課税の基準: 自治体の案内を検索で確認（1級地の額。地域で違うため目安）
import { kyuyoShotoku } from './nenshu.js';
import { haigushaTokubetsu } from './kojo.js';
import { calcTedori } from './tedori.js';

/** 所得税がかからない給与の上限（給与所得控除74万円＋基礎控除104万円）。 */
export const SHOTOKUZEI_LIMIT = 1780000;
/** 住民税がかからない給与の上限（扶養する人がいない大人。1級地）と、未成年者の上限。 */
export const JUMINZEI_LIMIT = 1190000;
export const JUMINZEI_MINOR_LIMIT = 2090000;
/** 扶養控除・配偶者控除の対象になる給与の上限（合計所得62万円）。 */
export const FUYO_LIMIT = 1360000;

// 特定親族特別控除（所得税）。[親族の合計所得の上限, 控除額]
const TOKUTEI = [
  [850000, 630000], [900000, 610000], [950000, 510000], [1000000, 410000], [1050000, 310000],
  [1100000, 210000], [1150000, 110000], [1200000, 60000], [1230000, 30000],
];

/** 扶養している人（合計所得900万円以下）が、所得税で受けられる控除。relation は 'spouse' か 'parent'（配偶者以外の家族）。 */
export function fuyoKojo({ pay, age, relation }) {
  const s = kyuyoShotoku(pay);
  if (relation === 'spouse') {
    if (pay <= FUYO_LIMIT) return { name: '配偶者控除', amount: age >= 70 ? 480000 : 380000 };
    const amount = haigushaTokubetsu(0, s)[0];
    return { name: amount ? '配偶者特別控除' : null, amount };
  }
  if (pay <= FUYO_LIMIT) {
    if (age < 16) return { name: null, amount: 0 };
    if (age >= 19 && age <= 22) return { name: '特定扶養控除', amount: 630000 };
    return age >= 70 ? { name: '老人扶養控除', amount: 480000 } : { name: '扶養控除', amount: 380000 };
  }
  const row = age >= 19 && age <= 22 ? TOKUTEI.find(([top]) => s <= top) : null;
  return { name: row ? '特定親族特別控除' : null, amount: row ? row[1] : 0 };
}

/** 社会保険の扶養（被扶養者）に入るための年収の基準（この額「未満」）。 */
export const dependentLimit = ({ age, relation }) => (age >= 60 ? 1800000 : relation === 'parent' && age >= 19 && age <= 22 ? 1500000 : 1300000);

/** 勤め先の健康保険・厚生年金に自分で入るか。hours は 'short'（週20時間未満）・'mid'（20時間以上で4分の3未満）・'long'（4分の3以上）。 */
export const joinsOwn = ({ hours, big, student }) => hours === 'long' || (hours === 'mid' && big && !student);

/** 自分で入る場合の、健康保険（介護・子ども子育て支援金を含む）と厚生年金の年間の保険料の目安。東京都・令和8年度。 */
export function premium({ pay, commute = 0, age }) {
  const r = calcTedori({ pay: Math.floor((pay + commute) / 12), commute: 0, pref: '東京都', age: age < 40 ? 'under40' : age < 65 ? '40to64' : age < 70 ? '65to69' : '70over', year: 2026 });
  return (r.kenko + r.shienkin + r.nenkinPremium) * 12;
}

/**
 * 年収の壁を判定する。
 * @param {object} p
 * @param {number} p.pay 給与の年収（非課税の交通費を除く）
 * @param {number} [p.commute] 交通費の年額（社会保険の収入には入る）
 * @param {number} p.age 12月31日の年齢（15〜74）
 * @param {'spouse'|'parent'|'none'} p.relation 誰の扶養に入っているか（入りたいか）
 * @param {boolean} [p.insured] 扶養する人が、会社などの健康保険に入っているか
 * @param {boolean} [p.student] 昼間の学生
 * @param {'short'|'mid'|'long'} [p.hours]
 * @param {boolean} [p.big] 勤め先の厚生年金の加入者が51人以上
 */
export function judge({ pay, commute = 0, age, relation, insured = true, student = false, hours = 'short', big = false }) {
  if (!(Number.isFinite(pay) && pay >= 0 && pay <= 1e8)) throw new Error('年収は0円以上、1億円以下で入れてください');
  if (!(Number.isFinite(commute) && commute >= 0 && commute <= 1e7)) throw new Error('交通費は0円以上、1,000万円以下で入れてください');
  if (!(Number.isInteger(age) && age >= 15 && age <= 74)) throw new Error('年齢は15〜74歳で入れてください');
  if (!['spouse', 'parent', 'none'].includes(relation)) throw new Error('扶養の関係を選んでください');
  if (!['short', 'mid', 'long'].includes(hours)) throw new Error('週の働く時間を選んでください');
  const juminLimit = age < 18 ? JUMINZEI_MINOR_LIMIT : JUMINZEI_LIMIT;
  const jumin = { limit: juminLimit, free: pay <= juminLimit };
  const shotoku = { limit: SHOTOKUZEI_LIMIT, free: pay <= SHOTOKUZEI_LIMIT };
  const kojo = relation === 'none' ? null : fuyoKojo({ pay, age, relation });

  const counted = pay + commute;
  let shaho;
  if (joinsOwn({ hours, big, student })) shaho = { status: 'join', counted, premium: premium({ pay, commute, age }) };
  else if (relation === 'none' || !insured) shaho = { status: 'self', counted };
  else {
    const limit = dependentLimit({ age, relation });
    shaho = { status: counted < limit ? 'dependent' : 'out', counted, limit };
  }

  // これから超える可能性のある壁のうち、いちばん近いもの（room は、超えずに増やせる額）
  const walls = [];
  if (jumin.free) walls.push({ name: '住民税がかかり始める', limit: juminLimit, room: juminLimit - pay });
  if (shotoku.free) walls.push({ name: '所得税がかかり始める', limit: SHOTOKUZEI_LIMIT, room: SHOTOKUZEI_LIMIT - pay });
  if (shaho.status === 'dependent') walls.push({ name: '社会保険の扶養を外れる', limit: shaho.limit, room: shaho.limit - 1 - counted });
  if (kojo?.amount) {
    // 控除の額が今より減り始める年収
    const edges = relation === 'spouse' ? [FUYO_LIMIT, 1690000, 1740000, 1790000, 1840000, 1890000, 1940000, 1990000, 2040000, 2070000]
      : age >= 19 && age <= 22 ? TOKUTEI.map(([top]) => top + 740000) : [FUYO_LIMIT];
    const edge = edges.find((e) => e >= pay && fuyoKojo({ pay: e + 1, age, relation }).amount < kojo.amount);
    if (edge) walls.push({ name: '扶養する人の控除が減る', limit: edge, room: edge - pay });
  }
  walls.sort((a, b) => a.room - b.room);
  return { jumin, shotoku, kojo, shaho, next: walls[0] ?? null };
}
