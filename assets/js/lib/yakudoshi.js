// 厄年と長寿祝いの計算。DOM に触らない純粋関数。
// 年齢は数え年（生まれた年を1歳とし、元日ごとに1歳を足す）で、生まれ年だけから決まる。
// 厄年の年齢は法令などで決まったものではなく、寺社によって違う。ここでは広く使われる年齢にそろえる。
//   男性 25・42・61歳、女性 19・33・37歳。女性の61歳は含める寺社と含めない寺社があるので optional とする。

export const YAKU = {
  male: [{ kazoe: 25 }, { kazoe: 42, big: true }, { kazoe: 61 }],
  female: [{ kazoe: 19 }, { kazoe: 33, big: true }, { kazoe: 37 }, { kazoe: 61, optional: true }],
};
const KINDS = [[-1, '前厄'], [0, '本厄'], [1, '後厄']];

/** year 年の数え年。 */
export const kazoeIn = (birthYear, year) => year - birthYear + 1;

/** 数え年 kazoe が厄年にあたるか。あたらなければ null。 */
export function yakuOf(kazoe, sex) {
  for (const y of YAKU[sex]) {
    for (const [d, kind] of KINDS) if (kazoe === y.kazoe + d) return { kind, honyaku: y.kazoe, big: !!y.big, optional: !!y.optional };
  }
  return null;
}

/** 生まれ年から、一生の厄年の年（西暦）を並べる。 */
export function yakuSchedule(birthYear, sex) {
  return YAKU[sex].map((y) => {
    const hon = birthYear + y.kazoe - 1;
    return { kazoe: y.kazoe, big: !!y.big, optional: !!y.optional, mae: hon - 1, hon, ato: hon + 1 };
  });
}

/** year 年に厄年にあたる人の生まれ年。 */
export function yakuTable(year, sex) {
  return YAKU[sex].map((y) => {
    const hon = year - y.kazoe + 1;
    return { kazoe: y.kazoe, big: !!y.big, optional: !!y.optional, mae: hon + 1, hon, ato: hon - 1 };
  });
}

/** 長寿祝い。age は祝う年齢。還暦だけは「数え61歳＝満60歳」で、どちらで数えても同じ年になる。 */
export const CHOJU = [
  { name: '還暦', yomi: 'かんれき', kazoe: 61, man: 60, why: '60年で干支が一回りし、生まれた年の干支に戻る' },
  { name: '古希（古稀）', yomi: 'こき', kazoe: 70, man: 70, why: '杜甫の詩の「人生七十古来稀なり」から' },
  { name: '喜寿', yomi: 'きじゅ', kazoe: 77, man: 77, why: '「喜」の草書体が「七十七」に見える' },
  { name: '傘寿', yomi: 'さんじゅ', kazoe: 80, man: 80, why: '「傘」の略字が「八十」に見える' },
  { name: '米寿', yomi: 'べいじゅ', kazoe: 88, man: 88, why: '「米」を分けると「八十八」になる' },
  { name: '卒寿', yomi: 'そつじゅ', kazoe: 90, man: 90, why: '「卒」の略字「卆」が「九十」と読める' },
  { name: '白寿', yomi: 'はくじゅ', kazoe: 99, man: 99, why: '「百」から「一」を取ると「白」になる' },
  { name: '百寿', yomi: 'ひゃくじゅ', kazoe: 100, man: 100, why: '100歳。「ももじゅ」とも読む' },
];

/** 生まれ年から、長寿祝いの年（西暦）を並べる。byMan は満年齢で祝う年、byKazoe は数え年で祝う年。 */
export function chojuSchedule(birthYear) {
  return CHOJU.map((c) => ({ ...c, byKazoe: birthYear + c.kazoe - 1, byMan: birthYear + c.man }));
}

/** year 年に長寿祝いを迎える人の生まれ年。 */
export function chojuTable(year) {
  return CHOJU.map((c) => ({ ...c, byKazoe: year - c.kazoe + 1, byMan: year - c.man }));
}
