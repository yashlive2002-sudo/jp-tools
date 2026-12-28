// 全ツール共通：入力をURLの # 以降に入れたリンクを作り、開いたときに元に戻す。# 以降はサーバーに送られない。
// 開いたらすぐ、入力内容を URL から history.state に移す（scripts/build.mjs の hideInput）。読み直しても入力は残る。
// あわせて「最近使ったツール」のために、開いたツールの名前（slug）だけをこのブラウザに保存する。
const PREFIX = '#s=';
const tools = [...document.querySelectorAll('.tool')];
const controls = () => tools.flatMap((t) => [...t.querySelectorAll('input,select,textarea')]).filter((e) => !e.readOnly && !['file', 'button', 'submit'].includes(e.type));
const tabButtons = () => tools.flatMap((t) => [...t.querySelectorAll('[data-tab]')]);
const keyOf = (e, i) => e.id || `n${i}`;
const isBox = (e) => e.type === 'checkbox' || e.type === 'radio';

function capture() {
  const p = new URLSearchParams();
  tabButtons().forEach((b) => { if (b.getAttribute('aria-selected') === 'true') p.append('tab', b.dataset.tab); });
  controls().forEach((e, i) => { if (!e.closest('[hidden]')) p.append(`_${keyOf(e, i)}`, isBox(e) ? (e.checked ? '1' : '0') : e.value); });
  return PREFIX + p.toString();
}
const fire = (e) => { for (const type of ['input', 'change']) e.dispatchEvent(new Event(type, { bubbles: true })); };
function restore() {
  const saved = history.state?.s;
  if (typeof saved !== 'string' || !saved.startsWith(PREFIX)) return;
  const p = new URLSearchParams(saved.slice(PREFIX.length)), tabs = p.getAll('tab');
  tabButtons().forEach((b) => { if (tabs.includes(b.dataset.tab)) b.click(); });
  // 選ぶと入力欄が増えるツールがあるので、番号や名前で毎回探し直しながら順に入れる
  // 後から入れた値が、先に入れた値を書き換えるツールもあるので、2周して合わせる
  for (const [k, v] of [...p, ...p]) {
    if (!k.startsWith('_')) continue;
    const e = controls().find((x, i) => `_${keyOf(x, i)}` === k);
    if (!e || (e.type === 'radio' && v !== '1')) continue; // ラジオボタンは、選ばれているものだけを入れる
    if (isBox(e)) { if (e.checked === (v === '1')) continue; e.checked = v === '1'; }
    else { if (e.value === v) continue; if (e.tagName === 'SELECT' && ![...e.options].some((o) => o.value === v)) continue; e.value = v; }
    fire(e);
  }
}
const button = document.querySelector('#share');
button?.addEventListener('click', async () => {
  const page = location.href.split('#')[0], s = capture();
  try {
    await navigator.clipboard.writeText(page + s);
    history.replaceState({ s }, '', page);
    button.textContent = 'リンクをコピーしました';
  } catch {
    history.replaceState({ s }, '', page + s); // コピーできないブラウザでは、アドレス欄から写してもらう
    button.textContent = '上のURLをコピーしてください';
  }
  setTimeout(() => { button.textContent = 'この入力のリンクをコピー'; }, 2500);
});
if (button) {
  restore();
  // 同じページを開いたまま、別の共有リンクを開いたとき
  addEventListener('hashchange', () => {
    if (!location.hash.startsWith(PREFIX)) return;
    history.replaceState({ s: location.hash }, '', location.href.split('#')[0]);
    restore();
  });
}

try {
  const slug = document.body.dataset.tool, list = JSON.parse(localStorage.getItem('recent') ?? '[]').filter((s) => typeof s === 'string' && s !== slug);
  localStorage.setItem('recent', JSON.stringify([slug, ...list].slice(0, 6)));
} catch { /* 保存できない設定のブラウザでは、最近使ったツールを出さない */ }
