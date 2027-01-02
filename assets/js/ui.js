// ページ共通の小さな部品。
export const $ = (sel, el = document) => el.querySelector(sel);
export const num = (v) => (v === '' || v === null ? NaN : Number(String(v).replace(/[,，\s]/g, '')));
// 最後に 0 を足すのは、「-0円」と出さないため
export const yen = (n) => `${(Math.round(n) + 0).toLocaleString('ja-JP')}円`;
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function showError(el, msg) { el.innerHTML = `<span class="error">${esc(msg)}</span>`; }
/** タブ切り替え。[data-tab] ボタンと [data-panel] を対応させる。data-panel="a b" なら a と b の両方で表示。 */
export function tabs(root) {
  const btns = [...root.querySelectorAll('[data-tab]')];
  // 読み上げソフトに「タブ」と伝える。左右の矢印キーでも移れる
  btns.forEach((b, i) => {
    if (!b.closest('[role=tablist]')) return;
    b.setAttribute('role', 'tab');
    b.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); const n = btns[(i + d + btns.length) % btns.length]; n.focus(); n.click(); }
    });
  });
  const select = (name) => {
    btns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    root.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = !p.dataset.panel.split(' ').includes(name); });
  };
  btns.forEach((b) => b.addEventListener('click', () => select(b.dataset.tab)));
  select(btns[0].dataset.tab);
}

/** 共通の扶養・控除の入力欄（gen:kojo-inputs）を calcNenshu の引数にする。空欄は0。 */
export const KOJO_IDS = ['#child', '#teen', '#student', '#general', '#elder', '#elderHome', '#spouseOld', '#spousePay', '#lifeGeneral', '#lifeCare', '#lifePension', '#lifeOldGeneral', '#lifeOldPension', '#kidsElsewhere'];
export function readKojo() {
  const v = (s) => ($(s).value.trim() === '' ? 0 : num($(s).value));
  return {
    kidsElsewhere: $('#kidsElsewhere').checked,
    child: v('#child'), teen: v('#teen'), student: v('#student'), general: v('#general'), elder: v('#elder'), elderHome: v('#elderHome'),
    // 「配偶者は70歳以上」だけを選んだ場合も、配偶者を扶養しているものとして扱う（呼ぶ側の spouse より後に展開する）
    ...($('#spouseOld').checked ? { spouse: true, spouseOld: true } : {}),
    spousePay: $('#spousePay').value.trim() === '' ? undefined : Math.round(v('#spousePay') * 10000),
    life: { general: v('#lifeGeneral'), care: v('#lifeCare'), pension: v('#lifePension'), oldGeneral: v('#lifeOldGeneral'), oldPension: v('#lifeOldPension') },
  };
}

/** 最初に入っている例の数字が、別の欄に入れた人の答えに足されないようにする。
 *  triggers のどれかに0より大きい数が入ったら、まださわっていない examples の欄を空にする。
 *  計算をする input の受け口より先に呼ぶこと（欄についたものは、登録した順に動く）。 */
export function clearExamples(examples, triggers, root = document) {
  const touched = new Set();
  examples.forEach((s) => $(s, root).addEventListener('input', () => touched.add(s)));
  triggers.forEach((t) => $(t, root).addEventListener('input', () => {
    if (!(num($(t, root).value) > 0)) return;
    examples.forEach((s) => { if (s !== t && !touched.has(s)) $(s, root).value = ''; });
  }));
}

/** 行を並べる欄の例の行が、自分で入れた行に足されないようにする。
 *  rows は1行ぶんの欄の並び。どれかの欄に0より大きい数が入ったら、まださわっていない行を空にする。
 *  例が1つの欄に自分の数字を入れても、同じ行のほかの欄（人数など）は残る。 */
export function clearExampleRows(rows, root = document) {
  const touched = new Set();
  rows.forEach((row, i) => row.forEach((s) => $(s, root).addEventListener('input', () => {
    if (!(num($(s, root).value) > 0)) return;
    touched.add(i);
    rows.forEach((other, j) => { if (!touched.has(j)) other.forEach((x) => { $(x, root).value = ''; }); });
  })));
}

/** はじめに入っている例の数字のままの欄を返す。{ left: その欄, all: 全部が例のままか }。
 *  全部の欄がいる計算では例を空にできないので、例のまま計算していることを結果に書くために使う。
 *  入れた操作ではなく値で見る（共有リンクを開いたときも同じ表示になる）。使っていない欄（active が false）は数えない。 */
export function examplesLeft(examples, active = () => true, root = document) {
  const used = examples.filter((s) => active(s)), left = used.filter((s) => $(s, root).value === $(s, root).defaultValue);
  return { left, all: left.length === used.length };
}

/** 例の数字のままの欄があれば、結果のすぐ下に書く1行を返す（なければ空文字）。
 *  fields は [欄, 名前, 単位] の並び。例がいくつもあると、入れ忘れた欄の例が自分の答えに混じるため。 */
export function exampleNote(fields, active = () => true, root = document) {
  const { left, all } = examplesLeft(fields.map((f) => f[0]), active, root);
  if (!left.length) return '';
  const names = fields.filter((f) => left.includes(f[0])).map(([s, name, unit = '']) => `${name}（${$(s, root).defaultValue}${unit}）`);
  const text = all ? 'いまは例の数字で計算しています。自分の数字に書き換えてください。' : `${names.join('、')}は、例の数字のままです。合っていれば、そのままで大丈夫です。`;
  return `<p class="small" style="margin:8px 0 0"><strong>${text}</strong></p>`;
}
