// トップページの絞り込み。ひらがな・カタカナ、全角・半角の違いは無視する。
const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const input = document.querySelector('#find');
const sections = [...document.querySelectorAll('main section')].map((el) => ({
  el, cards: [...el.querySelectorAll('.card')].map((c) => ({ el: c, text: norm(`${el.querySelector('h2').textContent} ${c.textContent}`) })),
}));
function run() {
  const words = norm(input.value).split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const s of sections) {
    let n = 0;
    for (const c of s.cards) {
      const ok = words.every((w) => c.text.includes(w));
      c.el.hidden = !ok;
      if (ok) n += 1;
    }
    s.el.hidden = n === 0;
    shown += n;
  }
  for (const el of document.querySelectorAll('.jump, .scenes')) el.hidden = words.length > 0;
  document.querySelector('#none').hidden = shown > 0;
}
input.addEventListener('input', run);
run(); // 「戻る」で入力が残っている場合
