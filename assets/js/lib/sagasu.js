// トップページの「ツールを探す」。DOM に触らない純粋関数。
// ①全部の言葉に合うもの → ②数字や「いくら」などを外して合うもの → ③一部の言葉に合うもの（近いもの）の順に試す。
/** ひらがな・カタカナ、全角・半角、大文字・小文字の違いをなくす。 */
export const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** 検索のもとになる形にする。keys は空白で区切った言葉、text は説明なども含む全部の文。 */
export const entry = ({ title, keys = '', text = '' }) => {
  const t = norm(title), k = norm(keys);
  return { title: t, parts: t.split(/[\s・、,/（）()?？]+/).filter(Boolean), keys: k.split(/\s+/).filter(Boolean), text: norm(`${title} ${keys} ${text}`) };
};

const FILLER = /お金|いくら(?:まで|から)?|いつ(?:まで|から)?|計算(?:機|式|方法)?|早見表|やり方|仕方|出し方|求め方|調べ方|どのくらい|どれくらい|もらえる|とは|について|したい|ですか|何|[?？!！。、]/g;
/** 数字と、探すときに意味のない言葉を外す。「月給20万」→「月給」、「3割引」→「割引」、「税抜き」→「税抜」。 */
export function simplify(words) {
  return words.flatMap((w) => w.replace(/を/g, ' ').split(' ')).map((w) => {
    const s = w.replace(/[\d.,]+(?:万円|万|円|年|月|日|歳|才|%|kg|g|人|か月|ヶ月|時間)?/g, '').replace(FILLER, '');
    const stem = s.replace(/[ぁ-ん]+$/, '');
    return stem.length >= 2 && s.length - stem.length <= 2 ? stem : s;
  }).filter(Boolean);
}

// 題名の先頭 > 題名の途中の区切りの先頭 > 題名の中。keywords にそのまま書いた言葉は足す（先頭の言葉はさらに足す）
const point = (e, w) => {
  if (!e.text.includes(w)) return 0;
  const title = e.title.startsWith(w) ? 3 : e.parts.some((p) => p.startsWith(w)) ? 2.5 : e.title.includes(w) ? 2 : 0;
  const at = e.keys.indexOf(w), key = at === 0 ? 3 : at > 0 ? 2 : e.keys.some((k) => k.includes(w)) ? 1 : 0;
  return title + key || 0.5;
};

/** 点数の一覧（0は合わない）。near は、全部には合わず、近いものを出しているとき。 */
export function search(entries, query) {
  const typed = norm(query).split(/\s+/).filter(Boolean), main = typed.filter((w) => w.replace(FILLER, ''));
  const words = main.length ? main : typed; // 「住民税 いくら」の「いくら」は外して探す
  if (!words.length) return { scores: entries.map(() => 1), near: false };
  const all = (ws) => entries.map((e) => { const p = ws.map((w) => point(e, w)); return p.every(Boolean) ? p.reduce((a, b) => a + b, 0) : 0; });
  const hit = (s) => s.some((x) => x > 0);
  let scores = all(words);
  if (hit(scores)) return { scores, near: false };
  const easy = simplify(words);
  if (!easy.length) return { scores, near: false };
  scores = all(easy);
  if (hit(scores)) return { scores, near: false };
  if (easy.length > 1) {
    // 合うものが少ない言葉ほど、探しているものに近い
    const rare = easy.map((w) => { const n = entries.filter((e) => e.text.includes(w)).length; return n ? 1 / n : 0; });
    const best = rare.indexOf(Math.max(...rare));
    if (rare[best] > 0) scores = entries.map((e) => point(e, easy[best]));
  }
  return { scores, near: hit(scores) };
}
