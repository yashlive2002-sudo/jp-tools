// 全ツール共通：画面からはみ出して横に動く表を、キーボードでも動かせるようにする（はみ出しているときだけ、Tab で選べる場所にする）。
const name = (e) => {
  let h = null;
  for (const x of document.querySelectorAll('main h1,main h2,main h3')) if (x.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) h = x;
  return `「${h?.textContent.trim() ?? 'このページ'}」の表。横に動かせます`;
};
function mark() {
  for (const e of document.querySelectorAll('.table-wrap')) {
    const wide = e.scrollWidth > e.clientWidth + 1 && !e.querySelector('a[href],button,input,select');
    if (wide && !e.hasAttribute('tabindex')) { e.tabIndex = 0; e.setAttribute('role', 'region'); e.setAttribute('aria-label', name(e)); }
    else if (!wide && e.hasAttribute('tabindex')) for (const a of ['tabindex', 'role', 'aria-label']) e.removeAttribute(a);
  }
}
let queued = false;
const soon = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; mark(); }); } };
addEventListener('resize', soon);
document.addEventListener('toggle', soon, true);
for (const e of document.querySelectorAll('.tool')) new MutationObserver(soon).observe(e, { childList: true, subtree: true });
soon();
