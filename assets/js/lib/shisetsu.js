// 介護施設（特養・老健・介護医療院）とショートステイの、食費と部屋代。2026年8月〜2027年7月。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）：1日の額・段階・預貯金の条件＝厚生労働省 介護保険最新情報 Vol.1506、65歳未満の条件＝西宮市・中野区、
// 特養の1日の単位＝厚生労働省「介護報酬の算定構造」（2024年4月。2026年の改定は処遇改善加算と食費だけで、基本の単位は同じ＝「令和8年度介護報酬改定の概要」）、
// 2027年8月の予定＝社会保障審議会介護保険部会「介護保険制度の見直しに関する意見」（2026年12月24日）。

/** 食費の1日の額。[標準の額, 第1, 第2, 第3①, 第3②] */
export const FOOD = { stay: [1545, 300, 390, 680, 1420], short: [1545, 300, 600, 1030, 1360] };
/** 部屋代の1日の額。kind → room → [標準の額, 第1, 第2, 第3①, 第3②] */
const UNIT = { semi: [1728, 550, 550, 1370, 1470], unit: [2066, 880, 880, 1370, 1470] };
export const ROOM = {
  tokuyo: { tasho: [915, 0, 430, 430, 530], koshitsu: [1231, 380, 480, 880, 980], ...UNIT },
  roken: { tasho: [437, 0, 430, 430, 430], tashoPay: [697, 0, 430, 430, 530], koshitsu: [1728, 550, 550, 1370, 1470], ...UNIT },
};
export const ROOM_NAMES = { tasho: '多床室（相部屋）', tashoPay: '多床室（室料をとる所）', koshitsu: '従来型個室', semi: 'ユニット型個室的多床室', unit: 'ユニット型個室' };
export const STAGES = ['第4段階（軽減なし）', '第1段階', '第2段階', '第3段階①', '第3段階②'];
/** 預貯金などの上限（1人）。夫婦は1,000万円を足す。 */
export const SAVINGS = [null, null, 6500000, 5500000, 5000000];
/** 特養の1日の単位（要介護1〜5）。 */
export const TOKUYO = { old: [589, 659, 732, 802, 871], unit: [670, 740, 815, 886, 955] };
/** 介護サービスの自己負担の、月の上限（本人だけがサービスを使う場合） */
const CAP = [44400, 15000, 15000, 24600, 24600];

const need = (v, name, max) => { if (!Number.isFinite(v) || v < 0 || v > max) throw new Error(`${name}は、0〜${max.toLocaleString('ja-JP')}で入れてください`); return v; };

/** 段階。home は 'seiho'（生活保護）|'hikazei'（世帯全員と配偶者が住民税非課税）|'kazei'。income は年金（遺族・障害年金も）＋そのほかの所得、savings は預貯金など（夫婦は2人分）。 */
export function stage({ home, income = 0, savings = 0, couple = false, senior = true }) {
  if (!['seiho', 'hikazei', 'kazei'].includes(home)) throw new Error('世帯の税金の区分を選んでください');
  if (home === 'seiho') return { stage: 1, limit: null, by: null };
  if (home === 'kazei') return { stage: 0, limit: null, by: 'tax' };
  need(income, '年金などの収入', 1e9); need(savings, '預貯金', 1e12);
  const st = income <= 826500 ? 2 : income <= 1200000 ? 3 : 4, limit = (senior ? SAVINGS[st] : 10000000) + (couple ? 10000000 : 0);
  return savings <= limit ? { stage: st, limit, by: null } : { stage: 0, limit, by: 'savings', would: st };
}

/** use は 'stay'（入所）|'short'（ショートステイ）、days は日数、level は要介護度（1〜5。特養の入所だけサービスの分も出す）、rate は 1〜3割。 */
export function shisetsu({ use = 'stay', kind, room, days = 30, level = 3, rate = 1, ...who }) {
  if (!FOOD[use]) throw new Error('入所かショートステイかを選んでください');
  const r = ROOM[kind] && Object.hasOwn(ROOM[kind], room) ? ROOM[kind][room] : null; if (!r) throw new Error('施設と部屋を選んでください');
  if (!Number.isInteger(days) || days < 1 || days > 31) throw new Error('日数は1〜31日の整数で入れてください');
  if (![1, 2, 3, 4, 5].includes(level) || ![1, 2, 3].includes(rate)) throw new Error('要介護度と割合を選んでください');
  const s = stage(who), st = s.stage, f = FOOD[use], day = { food: f[st], room: r[st], fullFood: f[0], fullRoom: r[0] };
  const food = day.food * days, rent = day.room * days, sum = food + rent, full = (f[0] + r[0]) * days;
  let service = null;
  if (use === 'stay' && kind === 'tokuyo') {
    // 介護サービスの割合と月の上限は、住民税で決まる。預貯金が多くて食費が安くならない人も、非課税の世帯なら1割で、上限も低いまま
    const tax = s.by === 'savings' ? s.would : st, cost = TOKUYO[room === 'unit' || room === 'semi' ? 'unit' : 'old'][level - 1] * days * 10, wari = tax ? 1 : rate, raw = (cost * wari) / 10;
    service = { raw, pay: Math.min(raw, CAP[tax]), cap: CAP[tax] };
  }
  // 2027年8月からの案（月の額）。100万円超120万円以下は食費、140万円超は部屋代。標準の額が安い多床室（437円）は額が示されていないので出さない
  const inc = who.income ?? 0;
  const plan = st === 3 && inc > 1000000 ? { what: '食費', up: use === 'stay' ? 12000 : 5000 } : st === 4 && inc > 1400000 && !(kind === 'roken' && room === 'tasho') ? { what: '部屋代', up: kind === 'roken' && room === 'tashoPay' ? 5000 : 7000 } : null;
  return { ...s, day, food, rent, sum, full, saved: full - sum, service, total: sum + (service?.pay ?? 0), plan };
}
