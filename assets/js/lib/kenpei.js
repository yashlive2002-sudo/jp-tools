// 建ぺい率・容積率。DOM に触らない純粋関数。面積は㎡、率は%。
const area = (v, name) => { if (!(v > 0 && v <= 1e7)) throw new Error(`${name}を0より大きい数で入れてください（1,000万㎡まで）`); return v; };
const rate = (v, name, max) => { if (!(v > 0 && v <= max)) throw new Error(`${name}は、0より大きく${max.toLocaleString('ja-JP')}以下で入れてください`); return v; };
/** 小数第2位まで。上限なので切り捨てる（浮動小数の誤差は無視する）。 */
const floor2 = (v) => Math.floor(v * 100 + 1e-6) / 100;

/** 敷地に建てられる大きさの上限。each は、上限の建築面積いっぱいに建てたときに必要な階数の目安。 */
export function limits({ site, ken, yo }) {
  area(site, '敷地面積'); rate(ken, '建ぺい率', 100); rate(yo, '容積率', 1300);
  const foot = floor2((site * ken) / 100), floor = floor2((site * yo) / 100);
  return { foot, floor, open: Math.round((site - foot) * 100) / 100, stories: yo / ken };
}

/** 今の建物の率。上限を入れたときは、超えているかと、あと何㎡まで建てられるか。 */
export function check({ site, foot, floor, ken = null, yo = null }) {
  area(site, '敷地面積'); area(foot, '建築面積'); area(floor, '延べ床面積');
  if (foot > site) throw new Error('建築面積が、敷地面積より大きくなっています');
  const max = ken !== null && yo !== null ? limits({ site, ken, yo }) : null;
  return {
    ken: (foot / site) * 100, yo: (floor / site) * 100, max,
    footLeft: max && Math.round((max.foot - foot) * 100) / 100, floorLeft: max && Math.round((max.floor - floor) * 100) / 100,
  };
}
