// トップページの絞り込みと「最近使ったツール」。ひらがな・カタカナ、全角・半角の違いは無視する。
const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const input = document.querySelector('#find');
const groups = [...document.querySelectorAll('main section, .scenes')].map((el) => ({
  el, items: [...el.querySelectorAll('li')].map((c) => ({ el: c, title: norm((c.querySelector('strong') ?? c).textContent), text: norm(`${el.querySelector('h2').textContent} ${c.textContent} ${c.dataset.k ?? ''}`) })),
}));
const recent = document.querySelector('#recent');
let hasRecent = false;
try {
  const list = JSON.parse(localStorage.getItem('recent') ?? '[]');
  for (const slug of list) {
    const card = [...document.querySelectorAll('main section .card')].find((c) => c.dataset.slug === slug);
    if (!card) continue;
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = card.querySelector('a').href; a.textContent = card.querySelector('strong').textContent;
    li.append(a); recent.querySelector('ul').append(li); hasRecent = true;
  }
} catch { /* 保存できない設定のブラウザでは出さない */ }
recent.querySelector('button').addEventListener('click', () => { try { localStorage.removeItem('recent'); } catch { /* 何もしない */ } hasRecent = false; recent.hidden = true; });
function run() {
  const words = norm(input.value).split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const s of groups) {
    let n = 0, hits = 0;
    for (const c of s.items) {
      c.el.hidden = !words.every((w) => c.text.includes(w));
      const hit = words.length > 0 && !c.el.hidden && words.every((w) => c.title.includes(w)); // 題名に入っているものを先に出す
      c.el.style.order = words.length && !hit ? 1 : 0;
      if (hit) hits += 1;
      if (!c.el.hidden) n += 1;
    }
    s.el.style.order = words.length ? (s.el.className === 'scenes' ? 200 : 100 - hits) : 0;
    s.el.hidden = n === 0;
    shown += n;
  }
  document.body.classList.toggle('searching', words.length > 0);
  document.querySelector('#cats').hidden = words.length > 0;
  recent.hidden = !hasRecent || words.length > 0;
  document.querySelector('#none').hidden = shown > 0;
}
for (const b of document.querySelectorAll('.more')) b.addEventListener('click', () => { b.parentElement.classList.add('open'); b.parentElement.querySelectorAll('.card a')[8].focus(); });
for (const a of document.querySelectorAll('#cats a')) a.addEventListener('click', () => document.querySelector(a.hash).classList.add('open'));
input.addEventListener('input', run);
run(); // 「戻る」で入力が残っている場合
