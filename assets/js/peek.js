// 全ツール共通：入力欄が多く、答えが画面の外にあるときに、下（キーボードの上）に答えの1行を出す。押すと答えの所へ動く。
// 読み上げは、もとの結果欄（aria-live）が受け持つので、この帯は読み上げの対象から外す。
const out = document.querySelector('.tool .result');
if (out) {
  const bar = document.createElement('button'), text = document.createElement('span'), go = document.createElement('span');
  bar.type = 'button'; bar.id = 'peek'; bar.hidden = true; bar.tabIndex = -1; bar.setAttribute('aria-hidden', 'true');
  go.textContent = '結果へ ↓'; bar.append(text, go); document.body.append(bar);
  let used = false, queued = false;
  const view = () => { const v = window.visualViewport; return v ? { top: v.offsetTop, bottom: v.offsetTop + v.height } : { top: 0, bottom: innerHeight }; };
  function update() {
    queued = false;
    const main = out.querySelector('.big, .error'), v = view();
    if (!used || !main?.textContent.trim() || main.getBoundingClientRect().bottom <= v.bottom) { bar.hidden = true; return; }
    text.textContent = main.textContent.trim();
    bar.hidden = false;
    // 入力中の欄に重なるときは、画面の上に出す
    const h = bar.offsetHeight, focus = document.activeElement?.closest?.('.tool') ? document.activeElement.getBoundingClientRect() : null;
    bar.style.top = `${focus && focus.bottom > v.bottom - h && focus.top < v.bottom ? v.top : v.bottom - h}px`;
  }
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  document.querySelectorAll('.tool').forEach((t) => ['input', 'change', 'click'].forEach((type) => t.addEventListener(type, (e) => { if (e.isTrusted) used = true; soon(); })));
  new MutationObserver(soon).observe(out, { childList: true, subtree: true, characterData: true });
  for (const x of [window, window.visualViewport]) ['scroll', 'resize'].forEach((type) => x?.addEventListener(type, soon, { passive: true }));
  bar.addEventListener('click', () => {
    document.activeElement?.blur();
    out.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}
