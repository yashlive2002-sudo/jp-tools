// 出典などの外部リンクが、今も開けるかを確かめる（ときどき手で動かす。CI では動かさない）。
// 使い方: node scripts/build.mjs && node scripts/links.mjs [slug ...]
// 「なくなった」は差し替えが必要。「開けない」は、ここから見られない相手（ネットワークの制限や、機械からの閲覧を断るサイト）なので、人の目で確かめる。
import { readdirSync, readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile), root = new URL('../_site/', import.meta.url), only = process.argv.slice(2), links = new Map();
for (const f of readdirSync(root, { recursive: true }).filter((n) => /(^|\/)index\.html$/.test(n))) {
  const slug = f.replace(/\/?index\.html$/, '');
  if (only.length && !only.includes(slug)) continue;
  for (const [, u] of readFileSync(new URL(f, root), 'utf8').matchAll(/<a [^>]*href="(https?:\/\/[^"#]+)/g)) {
    const url = u.replace(/&amp;/g, '&');
    links.set(url, (links.get(url) ?? new Set()).add(slug || 'トップ'));
  }
}
const queue = [...links.keys()], gone = [], closed = [];
let ok = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let url; (url = queue.pop());) {
    const code = await run('curl', ['-sL', '-m', '40', '-o', '/dev/null', '-w', '%{http_code}', '--', url]).then((r) => r.stdout, () => '000');
    if (code === '200') ok += 1; else (['404', '410'].includes(code) ? gone : closed).push(`${code} ${url}（${[...links.get(url)].join('、')}）`);
  }
}));
console.log(`外部リンク${links.size}本：開けた ${ok}、なくなった ${gone.length}、開けない ${closed.length}`);
for (const l of gone.sort()) console.log(`なくなった ${l}`);
for (const l of closed.sort()) console.log(`開けない ${l}`);
process.exitCode = gone.length ? 1 : 0;
