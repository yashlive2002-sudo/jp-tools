// _site/ の書き出し結果を確かめる：必須のメタ情報、内部リンク切れ、ツール一覧とページの対応。
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, categories, tools, related } from '../site.config.mjs';
import { guides } from '../guides.config.mjs';
import { ogpImages, svgHash } from './ogp-svg.mjs';
import { due } from './yotei.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '_site');
const basePath = new URL(site.baseUrl.endsWith('/') ? site.baseUrl : site.baseUrl + '/').pathname;
const errors = [], warnings = [];

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const htmlFiles = walk(out).filter((f) => f.endsWith('.html'));
const titles = new Map(), descs = new Map();

for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  const rel = f.slice(out.length);
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1];
  const desc = /<meta name="description" content="([^"]*)"/.exec(html)?.[1];
  if (!title) errors.push(`${rel}: <title> がない`);
  // iPhone の数字だけのキーボードには「−」がないので、マイナスを入れる欄には inputmode を付けない
  for (const [tag] of html.matchAll(/<input[^>]*type="number"[^>]*>/g)) if (/min="-/.test(tag) && /inputmode=/.test(tag)) errors.push(`${rel}: マイナスを入れる欄に inputmode がある ${tag}`);
  if (!desc) errors.push(`${rel}: description がない`);
  if (!rel.endsWith('404.html')) {
    if (titles.has(title)) errors.push(`${rel}: title が ${titles.get(title)} と重複`);
    if (descs.has(desc)) errors.push(`${rel}: description が ${descs.get(desc)} と重複`);
    titles.set(title, rel); descs.set(desc, rel);
  }
  if (/<th[^>]*>\s*<\/th>/.test(html)) errors.push(`${rel}: 空の見出しセル <th></th> がある（左上の空きは <td></td> にする）`);
  { let p = 0; for (const [, n] of html.matchAll(/<h([1-6])[\s>]/g)) { if (+n > p + 1) { errors.push(`${rel}: 見出しが h${p} から h${n} に飛んでいる`); break; } p = +n; } }
  if (/<nav(?![^>]*aria-label)/.test(html)) errors.push(`${rel}: nav に aria-label がない（読み上げで区別できない）`);
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) errors.push(`${rel}: h1 は1つにする`);
  if (/\{\{|<!--gen:/.test(html)) errors.push(`${rel}: 置き換えられていないテンプレートが残っている`);
  for (const m of html.matchAll(/(?:href|src)="([^"#?]+)/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|data:)/.test(url)) continue;
    if (!url.startsWith(basePath)) { errors.push(`${rel}: サイト外を指す相対リンク ${url}`); continue; }
    const p = join(out, url.slice(basePath.length));
    const target = url.endsWith('/') ? join(p, 'index.html') : p;
    if (!existsSync(target)) errors.push(`${rel}: リンク切れ ${url}`);
  }
  const og = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
  if (!og) errors.push(`${rel}: og:image がない`);
  else if (!og.startsWith(site.baseUrl.replace(/\/$/, '') + '/') || !existsSync(join(out, og.slice(site.baseUrl.replace(/\/$/, '').length + 1)))) {
    errors.push(`${rel}: og:image の画像がない ${og}`);
  }
  for (const m of html.matchAll(/from '([^']+)'/g)) {
    const p = join(out, m[1].slice(basePath.length));
    if (!existsSync(p)) errors.push(`${rel}: import 先がない ${m[1]}`);
  }
}
for (const t of tools) {
  if (!existsSync(join(out, t.slug, 'index.html'))) errors.push(`ツール ${t.slug} のページがない`);
  if ([...t.description].length < 50 || [...t.description].length > 90) errors.push(`ツール ${t.slug}: description は50〜90字に（スマホの検索結果で後ろが切れないように）（今 ${t.description.length}字）`);
}
for (const [slug, list] of Object.entries(related)) {
  for (const x of [slug, ...list]) if (!tools.some((t) => t.slug === x)) errors.push(`related: ${slug} に存在しないツール ${x}`);
  if (list.includes(slug) || new Set(list).size !== list.length) errors.push(`related: ${slug} に自分自身か重複がある`);
}
for (const t of tools) if (!categories.some((c) => c.id === t.category)) errors.push(`ツール ${t.slug}: カテゴリ ${t.category} がない`);
const sitemap = readFileSync(join(out, 'sitemap.xml'), 'utf8');
for (const t of tools) if (!sitemap.includes(`/${t.slug}/`)) errors.push(`sitemap に ${t.slug} がない`);

for (const g of guides) {
  if (!sitemap.includes(`/guide/${g.slug}/`)) errors.push(`sitemap に guide/${g.slug} がない`);
  if (g.description.length < 50 || g.description.length > 140) errors.push(`guide ${g.slug}: description は50〜140字に（今 ${g.description.length}字）`);
}

// OGP画像が今のタイトル・カテゴリで作られたものか（古ければ node scripts/ogp.mjs で作り直す）
const manifestPath = join(root, 'assets', 'ogp', 'manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
for (const { name, svg } of ogpImages({ site, categories, tools })) {
  if (manifest[name] !== svgHash(svg)) warnings.push(`OGP画像 assets/ogp/${name}.png が古いか、ない → node scripts/ogp.mjs を実行してコミット`);
}
for (const y of due(new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10))) console.log(`⏰ ${y.from} から：${y.slugs.join('・')} — ${y.todo}`);
if (warnings.length) console.warn(warnings.map((w) => `⚠ ${w}`).join('\n'));

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${htmlFiles.length} pages OK`);
