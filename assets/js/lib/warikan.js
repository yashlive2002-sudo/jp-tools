// 割り勘の計算。金額はすべて円（整数）。

/**
 * total を people 人で割る。unit 円単位で切り上げた額を全員が払い、
 * 余りを返す方式（集めすぎた分は幹事が返す／次回に回す）。
 */
export function splitRoundUp(total, people, unit = 1) {
  check(total, people, unit);
  const each = Math.ceil(total / people / unit) * unit;
  return { each, collected: each * people, surplus: each * people - total };
}

/**
 * unit 円単位で切り捨てた額を参加者が払い、足りない分を幹事が多く払う方式。
 * 幹事も参加者の1人として数える。
 */
export function splitOrganizerPaysRest(total, people, unit = 1) {
  check(total, people, unit);
  const each = Math.floor(total / people / unit) * unit;
  const organizer = total - each * (people - 1);
  return { each, organizer };
}

/**
 * 傾斜をつけた割り勘。groups は [{ count, weight }]。
 * weight の比で負担し、各グループの1人あたり額を unit 円単位で切り上げる。
 */
export function splitWeighted(total, groups, unit = 1) {
  if (!Array.isArray(groups) || groups.length === 0) throw new Error('グループがありません');
  if (groups.some((g) => !Number.isInteger(g.count) || g.count < 1 || g.count > 100000)) throw new Error('グループの人数は1〜10万の整数で入れてください');
  if (groups.some((g) => !Number.isFinite(g.weight) || g.weight < 0)) throw new Error('比率は0以上の数で入れてください');
  const people = groups.reduce((a, g) => a + g.count, 0);
  check(total, people, unit);
  const weightSum = groups.reduce((a, g) => a + g.count * g.weight, 0);
  if (!(weightSum > 0)) throw new Error('比率が正しくありません');
  const rows = groups.map((g) => {
    const each = ceil((total * g.weight) / weightSum / unit) * unit;
    return { ...g, each, subtotal: each * g.count };
  });
  const collected = rows.reduce((a, r) => a + r.subtotal, 0);
  return { rows, collected, surplus: collected - total };
}

// 比率が 0.1 などの小数だと、割り切れるはずの値が 300.00000000000006 のようになり、1単位多く切り上がるのを防ぐ。
function ceil(x) {
  return Math.ceil(x * (1 - 1e-12));
}

function check(total, people, unit) {
  if (!Number.isFinite(total) || total < 0) throw new Error('合計の金額を0円以上で入れてください');
  if (!Number.isInteger(people) || people < 1 || people > 100000) throw new Error('人数は1〜10万の整数で入れてください');
  if (!Number.isInteger(unit) || unit < 1) throw new Error('端数の単位が正しくありません');
}
