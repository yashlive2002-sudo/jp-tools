// 全ツール共通：数字の欄への貼り付けと、日本語入力での「5万」を正しい数にする（assets/js/lib/suji.js）。読めないときは、違う数を入れずに知らせる。
import { readNumber } from './lib/suji.js';

const isNumber = (e) => e instanceof HTMLInputElement && e.type === 'number' && !e.readOnly && !e.disabled;
/** 欄のすぐ後ろに書いてある単位が「万円」か。 */
function isMan(input) {
  for (let n = input.nextSibling ?? input.parentElement?.nextSibling; n; n = n.nextSibling) if (n.textContent.trim()) return /^\s*万/.test(n.textContent);
  return false;
}
function put(input, v) {
  input.value = String(v);
  for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
}
function warn(input, text) {
  input.setCustomValidity(`「${text.trim().slice(0, 20)}」は1つの数として読めません。数字だけを入れてください。`);
  input.reportValidity();
  input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
  setTimeout(() => input.setCustomValidity(''), 4000);
}

document.addEventListener('paste', (ev) => {
  const input = ev.target, text = ev.clipboardData?.getData('text/plain') ?? '';
  if (!isNumber(input) || !text.trim()) return;
  ev.preventDefault();
  const v = readNumber(text, { man: isMan(input) });
  if (v === null) warn(input, text); else put(input, v);
});

let before = '';
document.addEventListener('compositionstart', (ev) => { if (isNumber(ev.target)) before = ev.target.value; });
document.addEventListener('compositionend', (ev) => {
  const input = ev.target;
  if (!isNumber(input) || !/[億万千]/.test(ev.data)) return;
  const v = readNumber(before + ev.data, { man: isMan(input) });
  setTimeout(() => { if (v === null) warn(input, before + ev.data); else put(input, v); });
});
