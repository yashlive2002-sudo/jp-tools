// 給料の源泉徴収票が2枚以上ある人の確定申告（2026年分）。DOM に触らない純粋関数。金額は円。
// 出典（2026年12月に原文を確認）: 国税庁 No.1900（申告が必要な人）、No.2520（主たる給与・従たる給与と、甲欄・乙欄）、No.2674（中途就職者の年末調整）、令和8年分 源泉徴収税額表（乙欄は月105,000円未満なら3.063%）。
import { kyuyoShotoku, haigushaKojo, FUYO } from './nenshu.js';
import { kiso, incomeTax, nenkinShotoku, choseiBoth } from './shotokuzei.js';
import { choseiKojo } from './kojo.js';
import { kyuyo as hantei, nenkin as nenkinHantei } from './shinkoku.js';
import { LIMIT, KOJO } from './kinrogakusei.js';

const yen = (v, name) => { if (!Number.isFinite(v) || v < 0 || v > 1e8) throw new Error(`${name}は0円〜1億円で入れてください`); return Math.floor(v); };

/**
 * slips：源泉徴収票（pay 支払金額、gensen 源泉徴収税額、shakai 社会保険料等の金額）。年末調整を受けた票があるときは1枚目に入れ、adjusted を true、kojo に「所得控除の額の合計額」、loan に「住宅借入金等特別控除の額」。
 * other：給料のほかの所得。more：票に入っていない保険料などの控除。med：医療費控除・寄附金控除の額。kinro：勤労学生控除（年末調整を受けていない人だけ）。
 * pension：公的年金の源泉徴収票（pay 支払金額、gensen、shakai 社会保険料の額、senior 65歳以上か）。給料と年金の両方がある人（No.1411・No.1600）。
 */
export function kakemochi({ slips, adjusted = true, kojo = 0, loan = 0, other = 0, more = 0, med = 0, spouse = false, general = 0, student = 0, kinro = false, pension = null }) {
  slips = slips.map((s, i) => ({ pay: yen(s.pay, `${i + 1}枚目の支払金額`), gensen: yen(s.gensen, `${i + 1}枚目の源泉徴収税額`), shakai: yen(s.shakai ?? 0, `${i + 1}枚目の社会保険料`) }));
  slips.forEach((s, i) => { if (s.gensen > s.pay) throw new Error(`${i + 1}枚目の「源泉徴収税額」が、支払金額より大きくなっています`); });
  if (!slips[0]?.pay) throw new Error('1枚目の「支払金額」を入れてください');
  kojo = yen(kojo, '所得控除の額の合計額'); loan = yen(loan, '住宅ローン控除の額'); other = yen(other, 'ほかの所得'); more = yen(more, '足す控除'); med = yen(med, '医療費・寄附の控除額');
  for (const n of [general, student]) if (!Number.isInteger(n) || n < 0 || n > 10) throw new Error('扶養の人数は0〜10人で入れてください');
  const add = (k, from = 0) => slips.slice(from).reduce((t, s) => t + s[k], 0), pay = add('pay');
  const n = { pay: yen(pension?.pay ?? 0, '年金の支払金額'), gensen: yen(pension?.gensen ?? 0, '年金の源泉徴収税額'), shakai: yen(pension?.shakai ?? 0, '年金の社会保険料の額') };
  if (pension && !n.pay) throw new Error('年金の「支払金額」を入れてください');
  if (n.gensen > n.pay) throw new Error('年金の「源泉徴収税額」が、支払金額より大きくなっています');
  const gensen = add('gensen') + n.gensen;
  const kyuyo = kyuyoShotoku(pay) - (adjusted ? 0 : choseiKojo(pay, student > 0)), zatsu = pension ? nenkinShotoku(n.pay, pension.senior, kyuyo + other) : 0, chosei = choseiBoth(kyuyo, zatsu);
  const shotoku = kyuyo - chosei + zatsu + other;
  if (shotoku > 24000000) throw new Error('所得が2,400万円を超える人の計算には対応していません');
  let own; // 基礎控除・医療費・寄附を除いた控除
  if (adjusted) {
    // 1枚目の基礎控除は、1枚目だけの所得で決まる額とみる。合わないときは、合計の所得で決まる額とみる
    own = [kiso(kyuyoShotoku(slips[0].pay)), kiso(shotoku)].map((k) => kojo - k).find((k) => k >= 0);
    if (own === undefined) throw new Error('「所得控除の額の合計額」は、基礎控除（104万円など）を含んだ額です。欄を確かめてください');
    own += add('shakai', 1) + n.shakai + more;
  } else own = add('shakai') + n.shakai + more + (spouse ? haigushaKojo(shotoku)[0] : 0) + general * FUYO.general[0] + student * FUYO.student[0];
  const kinroOk = !adjusted && kinro && shotoku <= LIMIT;
  if (kinroOk) own += KOJO[0];
  const t = incomeTax(Math.max(0, shotoku - kiso(shotoku) - own - med)), left = Math.max(0, t.base - (adjusted ? loan : 0)), tax = left + Math.floor((left * 21) / 1000);
  const refund = Math.max(0, gensen - tax), due = Math.floor(Math.max(0, tax - gensen) / 100) * 100;
  const unadj = pay - (adjusted ? slips[0].pay : 0), h1 = hantei({ pay, jobs: slips.length > 1 ? 2 : 1, unadj, other: zatsu + other, kojo: own });
  // 年金の人の「申告はいらない」決まりにも当てはまれば、いらない（給料の所得は、調整控除を引く前の額で見る）
  const h = h1.need && pension && !nenkinHantei({ pension: n.pay, other: kyuyo + other }).need ? { need: false, why: 'nenkin' } : h1;
  return { pay, gensen, kyuyo, zatsu, chosei, shotoku, unadj, kojo: own + med + kiso(shotoku), kazei: t.kazei, rate: t.rate, tax, refund, due, line: h.need, why: h.why, kinroOk, state: refund ? 'back' : !due ? 'even' : h.need ? 'must' : 'free' };
}

/** 早見表：本業の年収と、月いくらのかけもち（乙欄3.063%で引かれる）から、確定申告で納める額。本業は東京都の協会けんぽ・40歳未満・独身（shakai は本業の社会保険料）。 */
export function hayami(main, month, { shakai, tax }) {
  return kakemochi({ slips: [{ pay: main, gensen: tax }, { pay: month * 12, gensen: Math.floor((month * 3063) / 100000) * 12 }], kojo: shakai + kiso(kyuyoShotoku(main)) });
}
