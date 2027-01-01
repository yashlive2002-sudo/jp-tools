// お年玉付き年賀はがきの番号の照合。DOM に触らない純粋関数。当せん番号は利用者が発表を見て入れる。
export const MAX_CARDS = 3000;
const norm = (s) => String(s).normalize('NFKC');
/**
 * 貼り付けた文から6けたのくじ番号を取り出す。「A1234組」のような組の表示は番号にしない。
 * 6けたにならない数字がある行は bad に入れて、打ち間違いに気づけるようにする。
 */
export function parseCards(text) {
  const cards = [], bad = [], lines = []; // lines[i] は cards[i] が書かれていた行
  norm(text).split(/\n/).forEach((line, i) => {
    // 組の番号は5けたまで。6けたの後ろに「組合の田中」のように続いても、番号は消さない
    const s = line.replace(/[A-Za-z]?\s*(\d+)\s*組/g, (m, d) => (d.length > 5 ? m : ' '));
    const runs = s.match(/\d+/g) || [];
    const ok = runs.filter((r) => r.length === 6);
    cards.push(...ok);
    lines.push(...ok.map(() => line.trim()));
    if (runs.some((r) => r.length !== 6 && r.length >= 4) || (!ok.length && runs.length)) bad.push({ line: i + 1, text: line.trim() });
  });
  if (cards.length > MAX_CARDS) throw new Error(`一度に調べられるのは${MAX_CARDS.toLocaleString('ja-JP')}枚までです`);
  return { cards, bad, lines };
}
/** 当せん番号の欄。空白・「、」などで区切って何個でも。けた数は入れた数字のとおり（2〜6けた）。 */
export function parseWinning(text) {
  const s = norm(text).replace(/下\s*\d\s*(けた|桁|ケタ)/g, ' ').replace(/[1-3]\s*等/g, ' ');
  const list = s.match(/\d+/g) || [];
  const wrong = list.find((n) => n.length < 2 || n.length > 6);
  if (wrong) throw new Error(`当せん番号は2〜6けたで入れてください（「${wrong}」は読めません）`);
  return [...new Set(list)];
}
/** grades は [1等の番号の配列, 2等…, 3等…]。1枚が複数の等に合うときは上の等にする。 */
export function check(cards, grades) {
  if (!grades.some((g) => g.length)) return null;
  const hits = [];
  cards.forEach((card, index) => {
    const g = grades.findIndex((list) => list.some((n) => card.endsWith(n)));
    if (g >= 0) hits.push({ card, index, grade: g + 1 });
  });
  hits.sort((a, b) => a.grade - b.grade || a.index - b.index);
  return { hits, count: grades.map((_, i) => hits.filter((h) => h.grade === i + 1).length) };
}
