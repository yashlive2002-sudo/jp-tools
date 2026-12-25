// 運動・家事の消費カロリー。DOM に触らない純粋関数。
//
// 出典（2026年12月に確認）: 厚生労働省「健康づくりのための身体活動・運動ガイド2023」
// - 消費量(kcal) ＝ メッツ × 時間(h) × 体重(kg)。例：3メッツ・30分・50kg → 75kcal
// - 活動ごとのメッツは、参考資料の「生活活動のメッツ表」「運動のメッツ表」
// - 体脂肪1kgを減らすのに必要なエネルギーは約7,000kcal

export const FAT_KCAL = 7000;
/** [キー, 名前, メッツ] */
export const ACTIVITIES = {
  '歩く・走る・自転車': [
    ['walk', '歩く（ふつう・分速67m）', 3.0], ['walk2', '歩く（ほどほど・分速75〜85m）', 3.5], ['walk3', 'やや速歩き（分速93m）', 4.3], ['walk4', '速歩き（分速107m）', 5.0],
    ['slowjog', 'ゆっくりしたジョギング', 6.0], ['jog', 'ジョギング', 7.0], ['run', 'ランニング（分速134m・時速約8km）', 8.3], ['run2', 'ランニング（分速161m・時速約9.7km）', 9.8], ['run3', 'ランニング（分速188m・時速約11.3km）', 11.0],
    ['bike', '自転車（時速16km未満・通勤など）', 4.0], ['cycling', 'サイクリング（時速約20km）', 8.0], ['stairs', '階段を上る（ゆっくり）', 4.0], ['stairs2', '階段を上る（速く）', 8.8], ['down', '階段を下りる', 3.5],
  ],
  '運動・スポーツ': [
    ['stretch', 'ストレッチ', 2.3], ['yoga', 'ヨガ', 2.5], ['radio1', 'ラジオ体操第1', 4.0], ['radio2', 'ラジオ体操第2', 4.5], ['kin', '筋トレ（腕立て・腹筋、ほどほど）', 3.8], ['squat', '筋トレ（スクワット）', 5.0], ['kin2', '筋トレ（腕立て・腹筋、激しい）', 8.0],
    ['swim', '水泳（のんびり泳ぐ）', 6.0], ['crawl', '水泳（クロール・ふつう）', 8.3], ['aquawalk', '水中歩行', 4.5], ['aerobics', 'エアロビクス', 7.3], ['tabletennis', '卓球', 4.0], ['badminton', 'バドミントン', 5.5],
    ['tennis2', 'テニス（ダブルス）', 4.5], ['tennis', 'テニス（シングルス）', 7.3], ['baseball', '野球・ソフトボール', 5.0], ['basket', 'バスケットボール', 6.0], ['soccer', 'サッカー', 7.0], ['golf', 'ゴルフ（手引きカート）', 3.5], ['mountain', '登山（荷物4kgまで）', 6.5], ['ski', 'スキー', 7.0],
  ],
  '家事・日常の動き': [
    ['cook', '料理・洗濯', 2.0], ['dish', '皿洗い', 1.8], ['vacuum', '掃除機がけ', 3.3], ['mop', '床磨き・風呂掃除', 3.5], ['weed', '草むしり', 3.5], ['kids', '子どもと活発に遊ぶ', 5.8], ['care', '介護（身支度・入浴など）', 4.0],
    ['snow', '雪かき（スコップ）', 6.0], ['roof', '屋根の雪下ろし', 4.0], ['furniture', '家具の移動・運搬', 5.8],
  ],
};
export const byKey = (key) => {
  const a = Object.values(ACTIVITIES).flat().find(([k]) => k === key);
  if (!a) throw new Error('活動を選んでください');
  return { name: a[1], mets: a[2] };
};
const range = (v, lo, hi, name, unit) => { if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`${name}は${lo.toLocaleString('ja-JP')}〜${hi.toLocaleString('ja-JP')}${unit}で入れてください`); };

/** total は安静時を含む消費量、extra は安静時（1メッツ）を引いた、動いたことで増えた分。 */
export function burn({ mets, weight, minutes }) {
  range(weight, 10, 300, '体重', 'kg'); range(minutes, 1, 1440, '時間', '分');
  const h = minutes / 60;
  return { total: mets * h * weight, extra: (mets - 1) * h * weight };
}
/** 体脂肪 fat kg を days 日で減らすとき、食事を変えずに1日に必要な分数。 */
export function minutesForFat({ mets, weight, fat, days }) {
  range(weight, 10, 300, '体重', 'kg'); range(fat, 0.1, 50, '減らしたい体脂肪', 'kg'); range(days, 1, 1000, '日数', '日');
  const kcal = fat * FAT_KCAL;
  return { kcal, perDay: kcal / days, minutes: (kcal / days / ((mets - 1) * weight)) * 60 };
}
