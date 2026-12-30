// 住民税の申告が必要か、どこに出すかの判定。DOM に触らない純粋関数。
// 出典（2026年12月に原文を確認）: 西宮市「令和9年度(令和8年分)市民税・県民税の申告」とフローチャート、
// 中野区「所得税の確定申告と住民税の申告について」「税の申告受付について」「収入がなくても申告が必要ですか？」。

export const KINDS = { kyuyo: '給料（1か所。年末調整あり）', kyuyo2: '給料（2か所以上、または年末調整なし）', nenkin: '公的年金（年400万円以下）', nenkin4: '公的年金（年400万円を超える）', jigyo: '事業・家賃などの収入', none: '収入がない・遺族年金や障害年金だけ' };
export const OTHER = { no: 'ない', small: 'ある（合計20万円以下）', big: 'ある（合計20万円を超える）' };

/**
 * filed：所得税の確定申告をする。other：給料・年金のほかの所得。add：源泉徴収票に入っていない控除を足したい。
 * gensen：引かれた所得税がある。tax：（事業など）納める所得税がある。
 * to は none（いらない）/ city（市区町村へ）/ zei（税務署へ）/ either（税金が戻るなら税務署、戻らないなら市区町村）/ check（税務署が必要か確かめる）。
 */
export function juminshinkoku({ kind, filed = false, other = 'no', add = false, gensen = true, tax = false }) {
  if (!(kind in KINDS) || !(other in OTHER)) throw new Error('収入の種類を選んでください');
  if (filed) return { to: 'none', why: 'filed' };
  if (kind === 'none') return { to: 'city', why: 'none' };
  if (kind === 'jigyo') return tax ? { to: 'zei', why: 'tax' } : { to: 'city', why: 'jigyo' };
  if (kind === 'nenkin4') return { to: 'zei', why: 'nenkin4' };
  if (other === 'big') return { to: 'zei', why: 'big' };
  if (kind === 'kyuyo2') return { to: 'check', why: 'kyuyo2' };
  if (other === 'small') return add && gensen ? { to: 'either', why: 'small' } : { to: 'city', why: 'small' };
  if (add) return gensen ? { to: 'either', why: 'add' } : { to: 'city', why: 'add' };
  return { to: 'none', why: kind };
}
