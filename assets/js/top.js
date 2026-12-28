// トップページの絞り込みと「最近使ったツール」。探し方は lib/sagasu.js。
import { entry, search } from './lib/sagasu.js';
const input = document.querySelector('#find');
const groups = [...document.querySelectorAll('main section, .scenes')].map((el) => ({
  el, items: [...el.querySelectorAll('li')].map((c) => ({ el: c, e: entry({ title: (c.querySelector('strong') ?? c).textContent, keys: c.dataset.k ?? '', text: `${el.querySelector('h2').textContent} ${c.textContent}` }) })),
}));
const entries = groups.flatMap((g) => g.items.map((c) => c.e));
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
  const words = input.value.trim() !== '', { scores, near } = search(entries, input.value);
  let shown = 0, i = 0;
  for (const s of groups) {
    let n = 0, top = 0;
    for (const c of s.items) {
      const p = scores[i++];
      c.el.hidden = p === 0;
      c.el.style.order = words ? 1000 - p * 4 : 0; // よく合うものを先に出す
      if (p > 0) n += 1;
      top = Math.max(top, p);
    }
    s.el.style.order = words ? (s.el.className === 'scenes' ? 2000 : 1000 - top * 4) : 0;
    s.el.hidden = n === 0;
    shown += n;
  }
  document.body.classList.toggle('searching', words);
  document.querySelector('#cats').hidden = words;
  document.querySelector('#season').hidden = words;
  recent.hidden = !hasRecent || words;
  document.querySelector('#none').hidden = shown > 0;
  document.querySelector('#near').hidden = !near;
}
for (const b of document.querySelectorAll('.more')) b.addEventListener('click', () => { b.parentElement.classList.add('open'); b.parentElement.querySelectorAll('.card a')[8].focus(); });
for (const a of document.querySelectorAll('#cats a')) a.addEventListener('click', () => document.querySelector(a.hash).classList.add('open'));
input.addEventListener('input', run);
run(); // 「戻る」で入力が残っている場合
