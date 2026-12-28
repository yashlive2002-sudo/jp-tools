// 全ツール共通：数字の欄への貼り付けと、日本語入力での「5万」を正しい数にする（assets/js/lib/suji.js）。読めないときは、違う数を入れずに知らせる。
// 円と万円を入れまちがえたらしいときは、欄の下に、今の額と直すボタンを出す。
import { readNumber, readMonth, unitSlip } from './lib/suji.js';

const isNumber = (e) => e instanceof HTMLInputElement && e.type === 'number' && !e.readOnly && !e.disabled;
/** 欄のすぐ後ろに書いてある単位（「万円」「円」。ほかは ''）。 */
function unitOf(input) {
  for (let n = input.nextSibling ?? input.parentElement?.nextSibling; n; n = n.nextSibling) if (n.textContent.trim()) return /^\s*(万円?|円)/.exec(n.textContent)?.[1].replace(/^万$/, '万円') ?? '';
  return '';
}
const isMan = (input) => unitOf(input) === '万円';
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

// 年月の欄を選べないブラウザ（パソコンの Safari・Firefox）では、ふつうの文字の欄になる。書き方の例を出し、「2027年1月」なども読めるようにする。
for (const e of document.querySelectorAll('input[type=month]')) {
  if (e.type === 'month') continue;
  e.placeholder = '例：2027-01';
  e.addEventListener('change', () => {
    const v = readMonth(e.value);
    if (v && v !== e.value) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }
  });
}

let before = '';
document.addEventListener('compositionstart', (ev) => { if (isNumber(ev.target)) before = ev.target.value; });
document.addEventListener('compositionend', (ev) => {
  const input = ev.target;
  if (!isNumber(input) || !/[億万千]/.test(ev.data)) return;
  const v = readNumber(before + ev.data, { man: isMan(input) });
  setTimeout(() => { if (v === null) warn(input, before + ev.data); else put(input, v); });
});

// 打ちおわって少したってから確かめる（「300000」を打つ途中の「30」では出さない）
const hints = new WeakMap(), timers = new WeakMap();
function checkUnit(input) {
  hints.get(input)?.remove();
  const slip = input.value.trim() && unitSlip({ value: Number(input.value), unit: unitOf(input), usual: Number(input.defaultValue) });
  if (!slip) return;
  const p = document.createElement('p'), b = document.createElement('button');
  p.className = 'small unit-slip'; p.setAttribute('role', 'status');
  p.textContent = `いまは${slip.now}です。`;
  b.type = 'button'; b.className = 'link'; b.textContent = `${slip.to}に直す`;
  b.addEventListener('click', () => { p.remove(); put(input, slip.fix); input.focus(); });
  p.append(b);
  (input.closest('label') ?? input).after(p);
  hints.set(input, p);
}
document.addEventListener('input', (ev) => {
  const input = ev.target;
  if (!isNumber(input)) return;
  hints.get(input)?.remove(); clearTimeout(timers.get(input));
  timers.set(input, setTimeout(() => checkUnit(input), 900));
});
