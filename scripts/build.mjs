// pages/ の本文と site.config.mjs から _site/ に静的サイトを書き出す。依存パッケージなし。
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, categories, tools, related, keywords, noShare, picks, months } from '../site.config.mjs';
import { guides } from '../guides.config.mjs';
import { generators } from './generators.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '_site');
const base = new URL(site.baseUrl.endsWith('/') ? site.baseUrl : site.baseUrl + '/');
const basePath = base.pathname; // 例: /jp-tools/

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const abs = (p) => new URL(p.replace(/^\//, ''), base).href;
const rel = (p) => basePath + p.replace(/^\//, '');

// 共有リンクで開いたとき、入力内容（# より後ろ）をURLから外して履歴の情報に移す。
// 広告などの外部のプログラムがURLを読む前に終わるように、head の中で ads より先に置く。続きは assets/js/share.js
const hideInput = "<script>if(location.hash.startsWith('#s='))history.replaceState({s:location.hash},'',location.pathname+location.search)</script>";

// title は検索結果に出る題名。name は画像の説明などに使う短い名前（ツールと場面のページだけ、題名に見出しを使う）
function layout({ path, title, name = title, description, body, jsonLd = [], scripts = '', ogp = 'top', tool = '', share = false }) {
  const fullTitle = path === '' ? `${site.name}｜${site.tagline}` : `${title}｜${site.name}`;
  const ads = site.adsenseClient
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(site.adsenseClient)}" crossorigin="anonymous"></script>`
    : '';
  const verify = site.googleSiteVerification
    ? `<meta name="google-site-verification" content="${esc(site.googleSiteVerification)}">`
    : '';
  const ld = jsonLd.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n');
  const nav = categories
    .map((c) => {
      const items = tools.filter((t) => t.category === c.id)
        .map((t) => `<li><a href="${rel(`${t.slug}/`)}">${esc(t.title)}</a></li>`).join('');
      return `<div><h2>${esc(c.name)}</h2><ul>${items}</ul></div>`;
    }).join('');
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${abs(path)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(path)}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:image" content="${abs(`assets/ogp/${ogp}.png`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(path === '' ? site.name : name)}">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1f6f5c">
<link rel="icon" href="${rel('assets/favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${rel('assets/style.css')}">
${verify}
${share ? hideInput : ''}
${ads}
${ld}
</head>
<body${path === '' ? ' class="top"' : ''}${tool ? ` data-tool="${tool}"` : ''}>
<header class="site-header"><a class="logo" href="${rel('')}">${esc(site.name)}</a></header>
<main>
${body}
</main>
<footer class="site-footer">
<nav class="footer-nav" aria-label="ほかのツールと場面"><div><h2>場面から探す</h2><ul>${guides.map((g) => `<li><a href="${rel(`guide/${g.slug}/`)}">${esc(g.title)}</a></li>`).join('')}</ul></div>${nav}</nav>
<p><a href="${rel('about/')}">このサイトについて</a> ・ <a href="${rel('privacy/')}">プライバシーポリシー</a></p>
<p class="small">計算結果は目安です。大切な手続きでは、必ず公式の情報でご確認ください。</p>
</footer>
${scripts}
</body>
</html>
`;
}

function write(path, html) {
  const dir = join(out, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

/** pages/<name>.html を本文と <script> に分ける。 */
function readPage(name) {
  const src = readFileSync(join(root, 'pages', `${name}.html`), 'utf8');
  const scripts = [...src.matchAll(/<script\b[\s\S]*?<\/script>/g)].map((m) => m[0]).join('\n');
  const body = src.replace(/<script\b[\s\S]*?<\/script>/g, '').trim();
  // <!--gen:名前--> をビルド時に生成したHTMLで置き換える（scripts/generators.mjs）。
  const filled = body.replace(/<!--gen:([\w-]+)-->/g, (_, k) => {
    if (!generators[k]) throw new Error(`unknown generator: ${k} in pages/${name}.html`);
    return generators[k]();
  });
  return { body: filled.replaceAll('{{base}}', basePath), scripts: scripts.replaceAll('{{base}}', basePath) };
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, 'assets'), join(out, 'assets'), { recursive: true });

const orgLd = { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: abs('') };

// トップページ
// 残りが2個以下なら、折りたたまずに全部出す。
// 月ごとのおすすめ。JSが動かないときはビルドした月を出し、動くときは表示の前に見る人の月へ替える（あとから動いて画面がずれないように、すぐ下で実行する）。
// <script> の中の日付は、作る側ではなく見る人の画面の時計なので、世界標準時のずれは関係しない。
const nowMonth = new Date(Date.now() + 9 * 3600000).getUTCMonth();
const seasonal = `<div id="season">${months.map((list, i) => `<div data-m="${i}"${i === nowMonth ? '' : ' hidden'}><h2>${i + 1}月に役立つ計算</h2><ul class="jump">${list.map(([slug, name]) => `<li><a href="${rel(`${slug}/`)}">${esc(name)}</a></li>`).join('')}</ul></div>`).join('')}</div>
<script>(function(){var d=new Date,m=d.getMonth(),l=document.querySelectorAll('#season>div');for(var i=0;i<l.length;i++)l[i].hidden=i!==m})()</script>`;
const SHOW = 8, rank = (t) => (picks.includes(t.slug) ? picks.indexOf(t.slug) : 999);
const cards = categories.map((c) => {
  const list = tools.filter((t) => t.category === c.id).sort((a, b) => rank(a) - rank(b));
  const items = list.map((t) =>
    `<li class="card" data-slug="${t.slug}" data-k="${esc(keywords[t.slug] ?? '')}"><a href="${rel(`${t.slug}/`)}"><strong>${esc(t.title)}</strong><span>${esc(t.description)}</span></a></li>`).join('');
  return items ? `<section id="${c.id}"${list.length > SHOW + 2 ? '' : ' class="open"'}><h2>${esc(c.name)}</h2><ul class="cards">${items}</ul>${list.length > SHOW + 2 ? `<button type="button" class="link more">ほか${list.length - SHOW}個を表示</button>` : ''}</section>` : '';
}).join('');
write('', layout({
  path: '',
  title: site.name,
  // 全ツール名を並べると長すぎて検索結果で切れるので、代表的なものだけ書く。
  description: `${site.tagline}。給料の手取り、年金・給付金、住宅ローン、消費税、日付・年齢など、暮らしの計算が${tools.length}種類。`,
  body: `<h1>${esc(site.name)}</h1><p class="lead">${esc(site.tagline)}。</p>
<div class="find"><input type="search" id="find" placeholder="${tools.length}個から探す（例: 手取り、育休、坪）" aria-label="ツールを探す" autocomplete="off"></div>
<div id="recent" hidden><h2>最近使ったツール</h2><ul class="jump"></ul><p class="small">このブラウザにだけ保存しています。<button type="button" class="link">消す</button></p></div>
<ul class="jump" id="cats">${categories.filter((c) => tools.some((t) => t.category === c.id)).map((c) => `<li><a href="#${c.id}">${esc(c.name)}</a></li>`).join('')}</ul>
${seasonal}
<div class="scenes"><h2>場面から探す</h2><ul class="jump">${guides.map((g) => `<li><a href="${rel(`guide/${g.slug}/`)}">${esc(g.short)}</a></li>`).join('')}</ul></div>
<p id="near" role="status" hidden>ぴったり合うものがないので、近いものを出しています。</p>
<p id="none" role="status" hidden>見つかりませんでした。「残業」「年金」のように、短い言葉でお試しください。</p>
${cards}`,
  jsonLd: [orgLd],
  scripts: `<script type="module" src="${rel('assets/js/top.js')}"></script>`,
}));

// そのツールを使う場面のまとめページへのリンク（最大3つ）
function guideLinks(slug) {
  const hit = guides.filter((g) => g.steps.some((s) => s.use.some(([u]) => u === slug))).slice(0, 3);
  return hit.length ? `<h2>場面から探す</h2><ul class="jump">${hit.map((g) => `<li><a href="${rel(`guide/${g.slug}/`)}">${esc(g.title)}</a></li>`).join('')}</ul>` : '';
}

// 最後の入力欄のかたまりの下に、入力をリンクにするボタンを置く（assets/js/share.js）
function withShare(html, slug) {
  const start = html.lastIndexOf('<section class="tool"'), end = html.indexOf('</section>', start);
  if (start < 0 || end < 0) throw new Error(`${slug}: <section class="tool"> がない`);
  return `${html.slice(0, end)}<p class="share"><button type="button" class="link" id="share">この入力のリンクをコピー</button></p>${html.slice(end)}`;
}

// 表の中の「1,200円」「約3.5万円」なども、数字と単位の間で折り返さない。
// 幅360pxの画面で横にはみ出しそうな表は、折り返すほうが読みやすいので、そのままにする。
const UNIT_CELL = /^\s*約?[−+＋]?[\d,.]+(?:万?円|万|時間|人|日|年|歳|%|kg|km|cm|m)?\s*$/;
const charWidth = (c) => (/[\d+−%a-z]/.test(c) ? 9 : /[,.\s]/.test(c) ? 4.5 : 14);
const wordWidth = (t) => [...t.trim()].reduce((a, c) => a + charWidth(c), 0);
const PHONE = 322, CELL_PADDING = 13;
const keepCells = (html) => html.replace(/<table[\s\S]*?<\/table>/g, (table) => {
  if (/colspan|rowspan/.test(table)) return table;
  const cols = [];
  for (const [, row] of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].forEach(([, cell], i) => {
      const nowrap = /nowrap/.test(cell);
      const w = Math.max(28, ...cell.split(/<[^>]+>/).map((t) => (nowrap || UNIT_CELL.test(t) ? wordWidth(t) : Math.max(0, ...(t.match(/[\d,.a-zA-Z]+/g) ?? []).map(wordWidth)))));
      cols[i] = Math.max(cols[i] ?? 0, w);
    });
  }
  if (cols.reduce((a, w) => a + w + CELL_PADDING, 0) > PHONE) return table;
  return table.replace(/(>)([^<>]+)(?=<)/g, (m, a, t) => (UNIT_CELL.test(t) && /\d\D+$/.test(t.trim()) ? `${a}<span class="nw">${t}</span>` : m));
});
// 「円」「人」「%」などの短い単位だけが次の行に落ちないように、数字の欄と単位をまとめる
const keepUnits = (html) => html.replace(/(<input type="number"[^>]*>)( ?[^\s<>（，]{1,6})(?=\s*<)/g, '<span class="nw">$1$2</span>');

// ツールページ
for (const t of tools) {
  const { body: source, scripts } = readPage(t.slug);
  const raw = keepCells(keepUnits(source));
  const body = noShare.includes(t.slug) ? raw : withShare(raw, t.slug);
  const cat = categories.find((c) => c.id === t.category);
  const picks = related[t.slug]?.map((slug) => tools.find((x) => x.slug === slug))
    ?? tools.filter((x) => x.slug !== t.slug && x.category === t.category).slice(0, 4);
  const relatedList = picks.map((x) => `<li class="card"><a href="${rel(`${x.slug}/`)}"><strong>${esc(x.title)}</strong><span>${esc(x.description)}</span></a></li>`).join('');
  write(t.slug, layout({
    path: `${t.slug}/`,
    title: t.h1,
    name: t.title,
    description: t.description,
    body: `<nav class="crumbs" aria-label="今いる場所"><a href="${rel('')}">トップ</a> › ${esc(cat.name)}</nav>
<h1>${esc(t.h1)}</h1>
<p class="lead">${esc(t.description)}</p>
${body}
<aside class="related"><h2>あわせて使うツール</h2><ul class="cards">${relatedList}</ul>${guideLinks(t.slug)}</aside>
<p class="small updated">最終更新: ${esc(t.updated)}</p>`,
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: t.title, url: abs(`${t.slug}/`),
        applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: 'ja',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' }, description: t.description },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'トップ', item: abs('') },
        { '@type': 'ListItem', position: 2, name: t.title, item: abs(`${t.slug}/`) } ] },
    ],
    scripts: `${scripts}\n<script type="module" src="${rel('assets/js/share.js')}"></script>
<script type="module" src="${rel('assets/js/peek.js')}"></script>
<script type="module" src="${rel('assets/js/paste.js')}"></script>
<script type="module" src="${rel('assets/js/scroll.js')}"></script>`,
    ogp: t.slug,
    tool: t.slug,
    share: !noShare.includes(t.slug),
  }));
}

// 場面から探す（まとめページ）
for (const g of guides) {
  const path = `guide/${g.slug}/`;
  const steps = g.steps.map((s, i) => `<h2>${i + 1}. ${esc(s.h)}</h2><p>${esc(s.p)}</p><ul class="cards">${s.use.map(([slug, why]) => {
    const t = tools.find((x) => x.slug === slug);
    if (!t) throw new Error(`guide ${g.slug}: ツール ${slug} がない`);
    return `<li class="card"><a href="${rel(`${slug}/`)}"><strong>${esc(t.title)}</strong><span>わかること：${esc(why)}</span></a></li>`;
  }).join('')}</ul>`).join('\n');
  // 学年から探す（数学・理科のまとめ）
  const grades = !g.grades ? '' : `<h2>学年から探す</h2>${g.grades.map(([nen, list]) => `<h3>${esc(nen)}</h3><ul class="jump">${list.map(([slug, label]) => {
    if (!tools.some((x) => x.slug === slug)) throw new Error(`guide ${g.slug}: ツール ${slug} がない`);
    return `<li><a href="${rel(`${slug}/`)}">${esc(label)}</a></li>`;
  }).join('')}</ul>`).join('')}<p class="small">学年の分け方は目安です。</p>`;
  // 自分はどれ？（当てはまる場面から、最初に開くページへ）
  const which = !g.which ? '' : `<h2 id="dore">自分はどれ？</h2><p>当てはまるものを選んでください。2つ以上あれば、下の説明も順に確かめてください。</p><div class="table-wrap text"><table><thead><tr><th>こんな人</th><th>最初に開くページ</th></tr></thead><tbody>${g.which.map(([who, list]) => `<tr><th>${esc(who)}</th><td>${list.map(([slug, label]) => {
    if (!tools.some((x) => x.slug === slug)) throw new Error(`guide ${g.slug}: ツール ${slug} がない`);
    return `<a href="${rel(`${slug}/`)}">${esc(label)}</a>`;
  }).join('<br>')}</td></tr>`).join('')}</tbody></table></div>`;
  // 一覧の表（休みの種類と日数・お金など）
  const table = !g.table ? '' : `<h2 id="${g.table.id ?? 'ichiran'}">${esc(g.table.h)}</h2><div class="table-wrap text"><table><thead><tr>${g.table.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${g.table.rows.map(([name, ...rest]) => {
    const list = rest.pop();
    const links = list.map(([slug, label]) => {
      if (!tools.some((x) => x.slug === slug)) throw new Error(`guide ${g.slug}: ツール ${slug} がない`);
      return `<br><a href="${rel(`${slug}/`)}">${esc(label)}</a>`;
    }).join('');
    return `<tr><th>${esc(name)}</th>${rest.map((x, i) => `<td>${esc(x)}${i === rest.length - 1 ? links : ''}</td>`).join('')}</tr>`;
  }).join('')}</tbody></table></div><p class="small">${esc(g.table.note)}</p>`;
  const sources = !g.sources ? '' : `<h2>出典</h2><p class="small">${esc(g.updated.slice(0, 4))}年${Number(g.updated.slice(5, 7))}月に確認。</p><ul class="small">${g.sources.map(([label, url]) => `<li><a href="${esc(url)}" rel="noopener">${esc(label)}</a></li>`).join('')}</ul>`;
  const others = guides.filter((x) => x !== g).map((x) => `<li><a href="${rel(`guide/${x.slug}/`)}">${esc(x.title)}</a></li>`).join('');
  write(path, layout({
    path, title: g.h1, name: g.title, description: g.description,
    body: `<nav class="crumbs" aria-label="今いる場所"><a href="${rel('')}">トップ</a> › 場面から探す</nav>
<h1>${esc(g.h1)}</h1>
<p class="lead">${esc(g.lead)}</p>
${grades}${which}${table}
${steps}
${sources}
<p class="small">${g.sources ? 'ここに挙げていない説明の出典は、それぞれのツールのページにあります。' : '制度の説明の出典は、それぞれのツールのページにあります。'}目安としてお使いいただき、手続きの前に公式の情報で確認してください。</p>
<aside class="related"><h2>ほかの場面</h2><ul class="jump">${others}</ul></aside>
<p class="small updated">最終更新: ${esc(g.updated)}</p>`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'トップ', item: abs('') },
      { '@type': 'ListItem', position: 2, name: g.title, item: abs(path) } ] }],
  }));
}

// 固定ページ
for (const [slug, title, description] of [
  ['about', 'このサイトについて', `${site.name}の運営方針と、計算の考え方について。`],
  ['privacy', 'プライバシーポリシー', `${site.name}のプライバシーポリシー（入力データの扱い、広告とCookieについて）。`],
]) {
  const { body, scripts } = readPage(slug);
  write(slug, layout({ path: `${slug}/`, title, description, body: `<h1>${esc(title)}</h1>${body}`, scripts }));
}

// 404
writeFileSync(join(out, '404.html'), layout({
  path: '404.html', title: 'ページが見つかりません', description: 'お探しのページは見つかりませんでした。',
  body: `<h1>ページが見つかりません</h1><p><a href="${rel('')}">トップページへ戻る</a></p>`,
}));

// sitemap / robots / ads.txt
const urls = ['', ...tools.map((t) => `${t.slug}/`), ...guides.map((g) => `guide/${g.slug}/`), 'about/', 'privacy/'];
const newest = [...tools, ...guides].map((x) => x.updated).sort().at(-1);
const lastmod = (u) => (u === '' ? newest : (tools.find((t) => `${t.slug}/` === u) ?? guides.find((g) => `guide/${g.slug}/` === u))?.updated);
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${abs(u)}</loc>${lastmod(u) ? `<lastmod>${lastmod(u)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${abs('sitemap.xml')}\n`);
if (site.adsenseClient) {
  writeFileSync(join(out, 'ads.txt'), `google.com, ${site.adsenseClient.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
}
writeFileSync(join(out, '.nojekyll'), '');
if (existsSync(join(root, 'CNAME'))) cpSync(join(root, 'CNAME'), join(out, 'CNAME'));

console.log(`built ${urls.length} pages → _site/`);
